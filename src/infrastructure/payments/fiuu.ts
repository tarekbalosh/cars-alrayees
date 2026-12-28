import crypto from 'crypto';
import type { Prisma } from '@prisma/client';
import type {
  BookingStatus,
  BookingWithRelations,
  PaymentStatus,
} from '@/core/domain';
import type {
  CreatePaymentOptions,
  PaymentService,
  WebhookProcessResult,
} from '@/core/services/PaymentService';
import prisma from '@/infrastructure/database/prisma';
import { SITE_URL } from '@/lib/constants';

export class PaymentGatewayNotConfiguredError extends Error {
  code = 'PAYMENT_GATEWAY_NOT_CONFIGURED' as const;
  status = 503;

  constructor(
    message = 'Online payment gateway is currently unavailable. Please contact support or try again later.'
  ) {
    super(message);
    this.name = 'PaymentGatewayNotConfiguredError';
  }
}

export interface FiuuConfig {
  merchantId?: string;
  verifyKey?: string;
  secretKey?: string;
  paymentUrl?: string;
}

type PrismaLike = typeof prisma;

const MD5_HEX_REGEX = /^[0-9a-f]{32}$/;
const POSITIVE_AMOUNT_REGEX = /^\d+(?:\.\d{1,2})?$/;

/**
 * Case-insensitive field lookup for webhook/return payloads.
 * Returns undefined if the key does not exist in the payload.
 */
function getPayloadField(
  payload: Record<string, string | undefined>,
  fieldName: string
): string | undefined {
  if (Object.prototype.hasOwnProperty.call(payload, fieldName)) {
    return payload[fieldName];
  }
  const target = fieldName.toLowerCase();
  for (const key of Object.keys(payload)) {
    if (key.toLowerCase() === target) {
      return payload[key];
    }
  }
  return undefined;
}

function toMinorUnits(value: string | number): number | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!POSITIVE_AMOUNT_REGEX.test(trimmed)) {
      return null;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return null;
    }
    return Math.round(parsed * 100);
  }
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.round(value * 100);
}

export class FiuuPaymentService implements PaymentService {
  private readonly config: FiuuConfig;
  private readonly db: PrismaLike;

  constructor(config: FiuuConfig = {}, db: PrismaLike = prisma) {
    this.config = config;
    this.db = db;
  }

  private getMerchantId(): string {
    return (this.config.merchantId ?? process.env.FIUU_MERCHANT_ID ?? '').trim();
  }

  private getVerifyKey(): string {
    return (this.config.verifyKey ?? process.env.FIUU_VERIFY_KEY ?? '').trim();
  }

  private getSecretKey(): string {
    return (this.config.secretKey ?? process.env.FIUU_SECRET_KEY ?? '').trim();
  }

  private getPaymentUrl(): string {
    return (
      this.config.paymentUrl ??
      process.env.FIUU_PAYMENT_URL ??
      'https://payment.merchant.razer.com/RMS/pay/'
    );
  }

  isConfigured(): boolean {
    return Boolean(
      this.getMerchantId() && this.getVerifyKey() && this.getSecretKey()
    );
  }

  private assertConfigured(): void {
    if (!this.isConfigured()) {
      console.error(
        '[FIUU CONFIG] Missing FIUU_MERCHANT_ID, FIUU_VERIFY_KEY, or FIUU_SECRET_KEY.'
      );
      throw new PaymentGatewayNotConfiguredError();
    }
  }

  private generateVCode(amount: string, orderId: string): string {
    // Official Fiuu Request vcode: MD5(amount + merchantID + orderid + verifyKey)
    const str = `${amount}${this.getMerchantId()}${orderId}${this.getVerifyKey()}`;
    return crypto.createHash('md5').update(str).digest('hex');
  }

  async createPayment(
    booking: BookingWithRelations,
    options: CreatePaymentOptions = {}
  ): Promise<{ paymentUrl: string; parameters: Record<string, string> }> {
    this.assertConfigured();

    const merchantId = this.getMerchantId();
    const amountStr = booking.totalAmount.toFixed(2);
    const orderId = booking.bookingNumber;

    const vcode = this.generateVCode(amountStr, orderId);

    // Ensure there is a Payment record in DB
    const existingPayment = await this.db.payment.findFirst({
      where: { bookingId: booking.id, providerOrderId: orderId },
    });

    if (!existingPayment) {
      await this.db.payment.create({
        data: {
          bookingId: booking.id,
          customerId: booking.customerId,
          amount: booking.totalAmount,
          currency: booking.currency,
          provider: 'FIUU',
          providerOrderId: orderId,
          status: 'PENDING',
        },
      });
    }

    const appBaseUrl = (
      process.env.NODE_ENV === 'production'
        ? SITE_URL
        : process.env.NEXT_PUBLIC_APP_URL?.trim() || SITE_URL
    ).replace(/\/+$/, '');

    const returnLocaleSuffix = options.locale === 'ar' ? '?lang=ar' : '';

    const parameters: Record<string, string> = {
      merchantID: merchantId,
      orderid: orderId,
      amount: amountStr,
      vcode,
      currency: booking.currency,
      bill_name: booking.customer.fullName || booking.customer.firstName,
      bill_email: booking.customer.email,
      bill_mobile: booking.customer.phone,
      returnurl: `${appBaseUrl}/api/payments/return${returnLocaleSuffix}`,
      callbackurl: `${appBaseUrl}/api/payments/webhook`,
    };

    const basePaymentUrl = this.getPaymentUrl().replace(/\/+$/, '');

    return {
      paymentUrl: `${basePaymentUrl}/${merchantId}/`,
      parameters,
    };
  }

  /**
   * Verifies Fiuu (Razer Merchant Services) callback/notification signature
   * using the official two-step MD5 formula and constant-time comparison:
   *   key0 = md5(tranID + orderid + status + domain + amount + currency)
   *   key1 = md5(paydate + domain + key0 + appcode + secretKey)
   *   verify timingSafeEqual(key1, skey.toLowerCase())
   */
  verifyWebhookSignature(payload: Record<string, string>): boolean {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const secretKey = this.getSecretKey();
    if (!secretKey) {
      console.error('[FIUU SECURITY] FIUU_SECRET_KEY is not configured; rejecting webhook.');
      return false;
    }

    const tranID = getPayloadField(payload, 'tranID');
    const orderid = getPayloadField(payload, 'orderid');
    const status = getPayloadField(payload, 'status');
    const domain = getPayloadField(payload, 'domain');
    const amount = getPayloadField(payload, 'amount');
    const currency = getPayloadField(payload, 'currency');
    const paydate = getPayloadField(payload, 'paydate');
    const appcode = getPayloadField(payload, 'appcode');
    const skey = getPayloadField(payload, 'skey');

    // All core fields must be present and non-empty; appcode must be present as a string
    // (Fiuu may send appcode="" on certain channels such as FPX or failed payments).
    if (
      !tranID?.trim() ||
      !orderid?.trim() ||
      !status?.trim() ||
      !domain?.trim() ||
      !amount?.trim() ||
      !currency?.trim() ||
      !paydate?.trim() ||
      typeof appcode !== 'string' ||
      !skey?.trim()
    ) {
      return false;
    }

    // If FIUU_MERCHANT_ID is configured, ensure the callback domain belongs to this merchant.
    const configuredMerchantId = this.getMerchantId();
    if (
      configuredMerchantId &&
      domain.trim().toLowerCase() !== configuredMerchantId.toLowerCase()
    ) {
      return false;
    }

    const normalizedSkey = skey.trim().toLowerCase();
    if (!MD5_HEX_REGEX.test(normalizedSkey)) {
      return false;
    }

    const key0 = crypto
      .createHash('md5')
      .update(`${tranID}${orderid}${status}${domain}${amount}${currency}`)
      .digest('hex');

    const key1 = crypto
      .createHash('md5')
      .update(`${paydate}${domain}${key0}${appcode}${secretKey}`)
      .digest('hex');

    const expectedBuf = Buffer.from(key1, 'utf8');
    const providedBuf = Buffer.from(normalizedSkey, 'utf8');

    if (expectedBuf.length !== providedBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  }

  async processWebhook(
    payload: Record<string, string>
  ): Promise<WebhookProcessResult> {
    const orderid = getPayloadField(payload, 'orderid')?.trim() ?? '';
    const tranID = getPayloadField(payload, 'tranID')?.trim() ?? '';
    const status = getPayloadField(payload, 'status')?.trim() ?? '';
    const amount = getPayloadField(payload, 'amount')?.trim() ?? '';
    const currency = getPayloadField(payload, 'currency')?.trim() ?? '';
    const errorDesc = getPayloadField(payload, 'error_desc')?.trim();

    // 1. Strict cryptographic signature verification BEFORE any DB lookup or state mutation.
    if (!this.verifyWebhookSignature(payload)) {
      console.warn('[FIUU SECURITY] Rejected webhook with invalid signature or missing fields', {
        orderid: orderid || null,
        tranID: tranID || null,
        status: status || null,
      });
      return {
        ok: false,
        statusCode: 401,
        body: 'INVALID_SIGNATURE',
        reason: 'INVALID_SIGNATURE',
      };
    }

    // 2. Look up stored payment + booking by orderid.
    const payment = await this.db.payment.findFirst({
      where: { providerOrderId: orderid },
      include: { booking: true },
    });

    if (!payment || !payment.booking || payment.booking.bookingNumber !== orderid) {
      console.warn('[FIUU SECURITY] Rejected verified webhook: orderid not found', {
        orderid,
        tranID,
        status,
      });
      return {
        ok: false,
        statusCode: 400,
        body: 'ORDER_NOT_FOUND',
        reason: 'ORDER_NOT_FOUND',
      };
    }

    // 3. Strictly verify amount & currency against stored booking and payment BEFORE mutating state.
    const incomingCents = toMinorUnits(amount);
    const paymentCents = toMinorUnits(Number(payment.amount));
    const bookingCents = toMinorUnits(Number(payment.booking.totalAmount));
    const normalizedCurrency = currency.toUpperCase();
    const expectedPaymentCurrency = payment.currency.trim().toUpperCase();
    const expectedBookingCurrency = payment.booking.currency.trim().toUpperCase();

    if (
      incomingCents === null ||
      paymentCents === null ||
      bookingCents === null ||
      incomingCents !== paymentCents ||
      incomingCents !== bookingCents ||
      normalizedCurrency !== expectedPaymentCurrency ||
      normalizedCurrency !== expectedBookingCurrency
    ) {
      console.warn('[FIUU SECURITY] Rejected webhook: amount or currency mismatch', {
        orderid,
        tranID,
        status,
        incomingAmount: amount,
        expectedAmount: Number(payment.booking.totalAmount).toFixed(2),
        incomingCurrency: normalizedCurrency,
        expectedCurrency: expectedBookingCurrency,
      });
      return {
        ok: false,
        statusCode: 400,
        body: 'AMOUNT_OR_CURRENCY_MISMATCH',
        reason: 'AMOUNT_OR_CURRENCY_MISMATCH',
      };
    }

    // 4. Idempotency check keyed by (paymentId, tranID, status) so duplicates have zero side effects,
    //    while legitimate status transitions (e.g. 22 Pending -> 00 Success) for the same tranID still apply.
    const eventType = `WEBHOOK:${status}`;
    const existingEvent = await this.db.paymentEvent.findFirst({
      where: {
        paymentId: payment.id,
        providerTransactionId: tranID,
        eventType,
        processed: true,
      },
    });

    if (existingEvent) {
      return {
        ok: true,
        statusCode: 200,
        body: 'CBTOKEN:MPSTATOK',
        duplicate: true,
      };
    }

    // 5. Map Fiuu status ("00" = Success, "11" = Failed, "22" = Pending)
    //    and prevent downgrading an already PAID payment / CONFIRMED booking.
    const isAlreadyPaid = payment.status === 'PAID';
    let nextPaymentStatus: PaymentStatus = payment.status as PaymentStatus;
    let nextBookingStatus: BookingStatus | undefined;

    if (status === '00') {
      nextPaymentStatus = 'PAID';
      nextBookingStatus = 'CONFIRMED';
    } else if (status === '22') {
      if (!isAlreadyPaid) {
        nextPaymentStatus = 'PROCESSING';
      }
    } else if (!isAlreadyPaid) {
      nextPaymentStatus = 'FAILED';
    }

    const sanitizedPayload: Prisma.InputJsonObject = {
      orderid,
      tranID,
      status,
      amount,
      currency: normalizedCurrency,
      paydate: getPayloadField(payload, 'paydate') ?? '',
      domain: getPayloadField(payload, 'domain') ?? '',
      appcode: getPayloadField(payload, 'appcode') ?? '',
      channel: getPayloadField(payload, 'channel') ?? '',
      error_desc: errorDesc ?? '',
    };

    await this.db.$transaction(async (tx) => {
      await tx.paymentEvent.create({
        data: {
          paymentId: payment.id,
          eventType,
          provider: 'FIUU',
          providerTransactionId: tranID,
          payload: sanitizedPayload,
          verified: true,
          processed: true,
        },
      });

      if (!isAlreadyPaid) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: nextPaymentStatus,
            providerTransactionId: tranID,
            paidAt: status === '00' ? new Date() : null,
            failureReason:
              status === '00'
                ? null
                : errorDesc || (status === '11' ? 'Payment Failed' : null),
          },
        });

        if (nextBookingStatus) {
          await tx.booking.update({
            where: { id: payment.bookingId },
            data: {
              status: nextBookingStatus,
              paidAt: status === '00' ? new Date() : null,
            },
          });
        }
      }
    });

    return {
      ok: true,
      statusCode: 200,
      body: 'CBTOKEN:MPSTATOK',
      duplicate: false,
    };
  }

  async handleWebhook(payload: Record<string, string>): Promise<string> {
    const result = await this.processWebhook(payload);
    return result.body;
  }
}

export const fiuuPaymentService = new FiuuPaymentService();
