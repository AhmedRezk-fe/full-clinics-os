// Payment gateway interface — provider-agnostic (Moyasar / Tap).
// NO real gateway keys anywhere in this slice. The stub provider returns a
// fake payment link; wiring Moyasar/Tap is a later slice (needs merchant
// account + keys in env, never in code). The backend — never the frontend —
// talks to the gateway.
export interface PaymentLinkResult {
  url: string;
  providerRef: string;
  provider: string;
}

export interface PaymentGateway {
  readonly provider: string;
  createPaymentLink(invoiceId: string, amountSar: number, token: string): Promise<PaymentLinkResult>;
}

/** Stub gateway: used until Moyasar/Tap credentials exist. */
export class StubPaymentGateway implements PaymentGateway {
  readonly provider = 'STUB';
  async createPaymentLink(invoiceId: string, amountSar: number, token: string): Promise<PaymentLinkResult> {
    return {
      url: `https://pay.clade.sa/p/${token}`,
      providerRef: `stub-${invoiceId}-${Date.now()}`,
      provider: 'STUB',
    };
  }
}

/** Pick the gateway from env. Only STUB exists in this slice; Moyasar/Tap
 *  throw until their providers are implemented — never silently fall back. */
export function gatewayFor(provider: string): PaymentGateway {
  if (provider === 'STUB') return new StubPaymentGateway();
  throw new Error(`payment provider ${provider} is not wired yet — use STUB`);
}
