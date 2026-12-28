import type { BookingWithRelations } from '@/core/domain';

export interface WebhookProcessResult {
  ok: boolean;
  statusCode: 200 | 400 | 401;
  body: string;
  reason?: string;
  duplicate?: boolean;
}

export interface CreatePaymentOptions {
  locale?: 'en' | 'ar';
}

export interface PaymentService {
  /**
   * Returns true if the payment gateway credentials are configured on the server.
   */
  isConfigured(): boolean;

  /**
   * Initializes a payment session and returns the payment URL or credentials
   * needed for the client to proceed with payment.
   */
  createPayment(
    booking: BookingWithRelations,
    options?: CreatePaymentOptions
  ): Promise<{ paymentUrl: string; parameters: Record<string, string> }>;

  /**
   * Verifies the authenticity of a webhook/callback from the payment gateway.
   */
  verifyWebhookSignature(payload: Record<string, string>): boolean;

  /**
   * Processes a webhook payload with structured HTTP status and idempotency info.
   */
  processWebhook(payload: Record<string, string>): Promise<WebhookProcessResult>;

  /**
   * Processes a webhook payload, updates the payment/booking status, and returns
   * the response string that should be sent back to the payment gateway (e.g. 'CBTOKEN:MPSTATOK').
   */
  handleWebhook(payload: Record<string, string>): Promise<string>;
}
