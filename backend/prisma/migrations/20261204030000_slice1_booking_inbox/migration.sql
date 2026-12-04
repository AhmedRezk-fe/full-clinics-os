-- Slice 1: Booking + Inbox.
-- NOT verified by running `prisma migrate dev` in the sandbox:
-- `prisma generate` cannot download engines here (TLS ECONNRESET).
-- Run `npx prisma generate && npx prisma migrate dev` on a normal machine.
-- Hand-written from schema.prisma; enums + tables + indexes match it.
CREATE TYPE "AppointmentStatus" AS ENUM ('PENDING','DOCTOR_ACCEPTED','DOCTOR_REJECTED','CANCELLED','RESCHEDULED','CHECKED_IN','NO_SHOW','COMPLETED');
CREATE TYPE "CancelledBy" AS ENUM ('PATIENT','DOCTOR','CLINIC','SYSTEM');
CREATE TYPE "Channel" AS ENUM ('WHATSAPP','WEBSITE','INSTAGRAM','MESSENGER','TELEGRAM');
CREATE TYPE "AiMode" AS ENUM ('AI_ACTIVE','AI_SUGGEST_ONLY','HUMAN_TAKEOVER','AI_PAUSED');
CREATE TYPE "MessageSender" AS ENUM ('PATIENT','AI','STAFF','SYSTEM');
CREATE TYPE "MessageStatus" AS ENUM ('SENT','DELIVERED','READ','FAILED');
CREATE TYPE "WaitlistStatus" AS ENUM ('WAITING','OFFERED','BOOKED','EXPIRED');
CREATE TABLE "Doctor" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "name" TEXT NOT NULL, "specialty" TEXT NOT NULL, "phone" TEXT, "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Doctor_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Service" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "doctorId" TEXT, "name" TEXT NOT NULL, "durationMin" INTEGER NOT NULL DEFAULT 30, "priceSar" INTEGER NOT NULL DEFAULT 0, "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Service_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Patient" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "name" TEXT NOT NULL, "phone" TEXT NOT NULL, "locale" TEXT NOT NULL DEFAULT 'ar-SA', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Patient_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Appointment" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "doctorId" TEXT NOT NULL, "serviceId" TEXT NOT NULL, "patientId" TEXT NOT NULL, "startsAt" TIMESTAMP(3) NOT NULL, "endsAt" TIMESTAMP(3) NOT NULL, "status" "AppointmentStatus" NOT NULL DEFAULT 'PENDING', "sourceChannel" "Channel" NOT NULL DEFAULT 'WEBSITE', "cancelledBy" "CancelledBy", "cancelReason" TEXT, "refundPolicy" TEXT, "notes" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Appointment_pkey" PRIMARY KEY ("id"));
CREATE TABLE "AppointmentHistory" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "appointmentId" TEXT NOT NULL, "fromStatus" "AppointmentStatus", "toStatus" "AppointmentStatus" NOT NULL, "actor" TEXT NOT NULL, "reason" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "AppointmentHistory_pkey" PRIMARY KEY ("id"));
CREATE TABLE "WaitlistEntry" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "patientId" TEXT NOT NULL, "doctorId" TEXT, "serviceId" TEXT, "preferredDate" TIMESTAMP(3), "status" "WaitlistStatus" NOT NULL DEFAULT 'WAITING', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "WaitlistEntry_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Conversation" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "branchId" TEXT NOT NULL, "patientId" TEXT, "channel" "Channel" NOT NULL DEFAULT 'WHATSAPP', "aiMode" "AiMode" NOT NULL DEFAULT 'AI_ACTIVE', "assignedToUserId" TEXT, "status" TEXT NOT NULL DEFAULT 'OPEN', "lastMessageAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id"));
CREATE TABLE "Message" ("id" TEXT NOT NULL, "tenantId" TEXT NOT NULL, "conversationId" TEXT NOT NULL, "sender" "MessageSender" NOT NULL, "senderName" TEXT, "body" TEXT NOT NULL, "cardType" TEXT, "cardData" JSONB, "status" "MessageStatus" NOT NULL DEFAULT 'SENT', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "Message_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "Patient_tenantId_phone_key" ON "Patient"("tenantId", "phone");
CREATE INDEX "Doctor_tenantId_branchId_idx" ON "Doctor"("tenantId", "branchId");
CREATE INDEX "Service_tenantId_branchId_idx" ON "Service"("tenantId", "branchId");
CREATE INDEX "Patient_tenantId_branchId_idx" ON "Patient"("tenantId", "branchId");
CREATE INDEX "Appointment_tenantId_branchId_idx" ON "Appointment"("tenantId", "branchId");
CREATE INDEX "Appointment_tenantId_doctorId_startsAt_idx" ON "Appointment"("tenantId", "doctorId", "startsAt");
CREATE INDEX "AppointmentHistory_tenantId_appointmentId_idx" ON "AppointmentHistory"("tenantId", "appointmentId");
CREATE INDEX "WaitlistEntry_tenantId_branchId_status_idx" ON "WaitlistEntry"("tenantId", "branchId", "status");
CREATE INDEX "Conversation_tenantId_branchId_status_idx" ON "Conversation"("tenantId", "branchId", "status");
CREATE INDEX "Message_tenantId_conversationId_idx" ON "Message"("tenantId", "conversationId");
ALTER TABLE "Doctor" ADD CONSTRAINT "Doctor_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Doctor" ADD CONSTRAINT "Doctor_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Service" ADD CONSTRAINT "Service_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Service" ADD CONSTRAINT "Service_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Service" ADD CONSTRAINT "Service_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Patient" ADD CONSTRAINT "Patient_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Patient" ADD CONSTRAINT "Patient_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AppointmentHistory" ADD CONSTRAINT "AppointmentHistory_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WaitlistEntry" ADD CONSTRAINT "WaitlistEntry_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WaitlistEntry" ADD CONSTRAINT "WaitlistEntry_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WaitlistEntry" ADD CONSTRAINT "WaitlistEntry_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WaitlistEntry" ADD CONSTRAINT "WaitlistEntry_doctorId_fkey" FOREIGN KEY ("doctorId") REFERENCES "Doctor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WaitlistEntry" ADD CONSTRAINT "WaitlistEntry_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
