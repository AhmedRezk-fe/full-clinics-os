import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BookingService } from '../booking/booking.service';

// AI wiring contract (locked, Full-Test Protocol):
//   Frontend → Backend POST /api/v1/ai/chat (JWT, TenantGuard)
//   Backend  → AI Service (Internal API + X-AI-Service-Token, constant-time
//            compare on the AI side) — the AI service is never exposed to
//            the internet and the frontend never calls it directly.
//   AI       → Backend returns a STRUCTURED intent (book / other + confidence).
//   Backend  → executes the intent (booking) itself, with tenant check +
//            audit (AppointmentHistory), and returns the result to the user.
// No diagnosis, no direct AI→DB writes, no AI→frontend channel.
export interface AiHttpClient {
  chat(payload: Record<string, unknown>): Promise<Record<string, unknown>>;
}

export class FetchAiHttpClient implements AiHttpClient {
  async chat(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
    const base = process.env.AI_SERVICE_URL ?? 'http://localhost:8001';
    const token = process.env.AI_SERVICE_TOKEN ?? '';
    const res = await fetch(`${base}/internal/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-AI-Service-Token': token },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new BadRequestException(`AI service returned ${res.status}`);
    return (await res.json()) as Record<string, unknown>;
  }
}

@Injectable()
export class AiService {
  // Swappable in tests (a fake client); production uses fetch to the AI service.
  httpClient: AiHttpClient = new FetchAiHttpClient();

  constructor(
    private prisma: PrismaService,
    private bookings: BookingService,
  ) {}

  async chat(tenantId: string, input: { message: string; patientId?: string; branchId?: string; channel?: string }) {
    if (!input.message?.trim()) throw new BadRequestException('message is required');
    const doctors = await this.prisma.doctor.findMany({ where: { tenantId, active: true }, select: { name: true } });
    const services = await this.prisma.service.findMany({ where: { tenantId, active: true }, select: { name: true } });
    const intent = await this.httpClient.chat({
      message: input.message,
      doctors: doctors.map((d: { name: string }) => d.name),
      services: services.map((s: { name: string }) => s.name),
    });
    // Execute a booking intent only when it is complete AND the caller
    // supplied the patient + branch (tenant-scoped by the guard + lookups).
    if (intent.intent === 'book' && intent.doctor && intent.service && intent.date && intent.time && input.patientId && input.branchId) {
      const doctor = await this.prisma.doctor.findFirst({ where: { tenantId, name: intent.doctor as string } });
      const service = await this.prisma.service.findFirst({ where: { tenantId, name: intent.service as string } });
      const patient = await this.prisma.patient.findFirst({ where: { id: input.patientId, tenantId, branchId: input.branchId } });
      if (!doctor || !service || !patient) {
        return { intent, executed: false, reason: 'doctor/service/patient not found in this tenant' };
      }
      const startsAt = new Date(`${intent.date}T${intent.time}:00`);
      const appointment = await this.bookings.create(tenantId, {
        branchId: input.branchId, doctorId: doctor.id, serviceId: service.id,
        patientId: patient.id, startsAt: startsAt.toISOString(), sourceChannel: input.channel ?? 'WEBSITE',
      });
      return { intent, executed: true, appointment };
    }
    return { intent, executed: false, reason: intent.intent === 'book' ? 'incomplete booking intent (need doctor/service/date/time/patient/branch)' : 'no action for this intent' };
  }
}
