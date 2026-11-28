import test, { describe, mock } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { NextRequest } from 'next/server';
import {
  FiuuPaymentService,
  fiuuPaymentService,
} from '@/infrastructure/payments/fiuu';
import { POST as webhookPost } from '@/app/api/payments/webhook/route';
import { GET as returnGet } from '@/app/api/payments/return/route';

const TEST_MERCHANT_ID = 'alrayees_test';
const TEST_SECRET_KEY = 'super_secret_fiuu_key_12345';
const TEST_VERIFY_KEY = 'verify_key_67890';

function computeOfficialFiuuSkey(
  params: {
    tranID: string;
    orderid: string;
    status: string;
    domain: string;
    amount: string;
    currency: string;
    paydate: string;
    appcode: string;
  },
  secretKey: string = TEST_SECRET_KEY
): string {
  const key0 = crypto
    .createHash('md5')
    .update(
      `${params.tranID}${params.orderid}${params.status}${params.domain}${params.amount}${params.currency}`
    )
    .digest('hex');

  return crypto
    .createHash('md5')
    .update(
      `${params.paydate}${params.domain}${key0}${params.appcode}${secretKey}`
    )
    .digest('hex');
}

function buildSignedPayload(
  overrides: Partial<Record<string, string>> = {},
  secretKey: string = TEST_SECRET_KEY
): Record<string, string> {
  const base = {
    tranID: '99887766',
    orderid: 'BK-20261128-0001',
    status: '00',
    domain: TEST_MERCHANT_ID,
    amount: '700.00',
    currency: 'MYR',
    paydate: '2026-11-28 00:15:00',
    appcode: 'APP123',
    ...overrides,
  };

  const skey = computeOfficialFiuuSkey(
    {
      tranID: base.tranID,
      orderid: base.orderid,
      status: base.status,
      domain: base.domain,
      amount: base.amount,
      currency: base.currency,
      paydate: base.paydate,
      appcode: base.appcode,
    },
    secretKey
  );

  return { ...base, skey };
}

interface MockPaymentRow {
  id: string;
  bookingId: string;
  providerOrderId: string;
  amount: number;
  currency: string;
  status: string;
  providerTransactionId: string | null;
  paidAt: Date | null;
  failureReason: string | null;
  booking: {
    id: string;
    bookingNumber: string;
    totalAmount: number;
    currency: string;
    status: string;
    paidAt: Date | null;
  };
}

interface MockEventRow {
  id: string;
  paymentId: string;
  eventType: string;
  providerTransactionId: string | null;
  verified: boolean;
  processed: boolean;
}

function createInMemoryDb(initialPayment?: Partial<MockPaymentRow>) {
  const payment: MockPaymentRow | null = initialPayment === null
    ? null
    : {
        id: 'pay_1',
        bookingId: 'bk_1',
        providerOrderId: 'BK-20261128-0001',
        amount: 700,
        currency: 'MYR',
        status: 'PENDING',
        providerTransactionId: null,
        paidAt: null,
        failureReason: null,
        booking: {
          id: 'bk_1',
          bookingNumber: 'BK-20261128-0001',
          totalAmount: 700,
          currency: 'MYR',
          status: 'PENDING_PAYMENT',
          paidAt: null,
        },
        ...initialPayment,
      };

  const events: MockEventRow[] = [];
  const counters = {
    paymentUpdates: 0,
    bookingUpdates: 0,
    eventsCreated: 0,
    transactions: 0,
  };

  const txClient = {
    paymentEvent: {
      create: async ({ data }: { data: Omit<MockEventRow, 'id'> }) => {
        counters.eventsCreated += 1;
        const row: MockEventRow = { id: `evt_${events.length + 1}`, ...data };
        events.push(row);
        return row;
      },
    },
    payment: {
      update: async ({ data }: { where: { id: string }; data: Partial<MockPaymentRow> }) => {
        counters.paymentUpdates += 1;
        if (payment) {
          Object.assign(payment, data);
        }
        return payment;
      },
    },
    booking: {
      update: async ({ data }: { where: { id: string }; data: Partial<MockPaymentRow['booking']> }) => {
        counters.bookingUpdates += 1;
        if (payment) {
          Object.assign(payment.booking, data);
        }
        return payment?.booking;
      },
    },
  };

  const db = {
    payment: {
      findFirst: async ({ where }: { where: { providerOrderId?: string } }) => {
        if (!payment) return null;
        if (where.providerOrderId && payment.providerOrderId !== where.providerOrderId) {
          return null;
        }
        return payment;
      },
    },
    paymentEvent: {
      findFirst: async ({
        where,
      }: {
        where: {
          paymentId: string;
          providerTransactionId: string;
          eventType: string;
          processed: boolean;
        };
      }) => {
        return (
          events.find(
            (e) =>
              e.paymentId === where.paymentId &&
              e.providerTransactionId === where.providerTransactionId &&
              e.eventType === where.eventType &&
              e.processed === where.processed
          ) ?? null
        );
      },
    },
    $transaction: async <T>(fn: (tx: typeof txClient) => Promise<T>): Promise<T> => {
      counters.transactions += 1;
      return fn(txClient);
    },
  };

  return { db, payment, events, counters };
}

function createService(db: ReturnType<typeof createInMemoryDb>['db'], secretKey = TEST_SECRET_KEY) {
  return new FiuuPaymentService(
    {
      merchantId: TEST_MERCHANT_ID,
      verifyKey: TEST_VERIFY_KEY,
      secretKey,
    },
    db as unknown as ConstructorParameters<typeof FiuuPaymentService>[1]
  );
}

describe('FiuuPaymentService.verifyWebhookSignature', () => {
  test('accepts a valid official Fiuu signature (including uppercase skey and empty appcode)', () => {
    const { db } = createInMemoryDb();
    const service = createService(db);

    const validPayload = buildSignedPayload();
    assert.equal(service.verifyWebhookSignature(validPayload), true);

    // Uppercase skey hex should still be accepted
    assert.equal(
      service.verifyWebhookSignature({
        ...validPayload,
        skey: validPayload.skey.toUpperCase(),
      }),
      true
    );

    // Empty appcode string (e.g. FPX / failed payments) with valid skey is accepted
    const emptyAppcodePayload = buildSignedPayload({ appcode: '', status: '11' });
    assert.equal(service.verifyWebhookSignature(emptyAppcodePayload), true);
  });

  test('rejects wrong signature, tampered fields, wrong merchant domain, or missing secret key', () => {
    const { db } = createInMemoryDb();
    const service = createService(db);
    const valid = buildSignedPayload();

    // Tampered skey (1 character flipped)
    const flippedLast = valid.skey.endsWith('0') ? '1' : '0';
    assert.equal(
      service.verifyWebhookSignature({
        ...valid,
        skey: valid.skey.slice(0, 31) + flippedLast,
      }),
      false
    );

    // Tampered amount after signing
    assert.equal(
      service.verifyWebhookSignature({ ...valid, amount: '1.00' }),
      false
    );

    // Wrong secret key used to sign
    const wrongKeyPayload = buildSignedPayload({}, 'different_secret_key');
    assert.equal(service.verifyWebhookSignature(wrongKeyPayload), false);

    // Wrong merchant domain even if signed with same secret
    const wrongDomain = buildSignedPayload({ domain: 'other_merchant' });
    assert.equal(service.verifyWebhookSignature(wrongDomain), false);

    // Non-hex / invalid length skey
    assert.equal(
      service.verifyWebhookSignature({ ...valid, skey: 'not-a-valid-md5-hash' }),
      false
    );

    // Unconfigured secret key must ALWAYS reject
    const noSecretService = createService(db, '');
    assert.equal(noSecretService.verifyWebhookSignature(valid), false);
  });

  test('rejects payload when any required field is missing', () => {
    const { db } = createInMemoryDb();
    const service = createService(db);
    const valid = buildSignedPayload();

    const requiredFields = [
      'tranID',
      'orderid',
      'status',
      'domain',
      'amount',
      'currency',
      'paydate',
      'appcode',
      'skey',
    ];

    for (const field of requiredFields) {
      const partial = { ...valid };
      delete partial[field];
      assert.equal(
        service.verifyWebhookSignature(partial),
        false,
        `Should reject payload missing "${field}"`
      );
    }
  });
});

describe('FiuuPaymentService.processWebhook security & idempotency', () => {
  test('accepts valid signed webhook and confirms payment + booking', async () => {
    const { db, payment, events, counters } = createInMemoryDb();
    const service = createService(db);

    const payload = buildSignedPayload();
    const result = await service.processWebhook(payload);

    assert.equal(result.ok, true);
    assert.equal(result.statusCode, 200);
    assert.equal(result.body, 'CBTOKEN:MPSTATOK');
    assert.equal(result.duplicate, false);
    assert.equal(payment?.status, 'PAID');
    assert.equal(payment?.booking.status, 'CONFIRMED');
    assert.equal(events.length, 1);
    assert.equal(events[0].eventType, 'WEBHOOK:00');
    assert.equal(counters.paymentUpdates, 1);
    assert.equal(counters.bookingUpdates, 1);
  });

  test('rejects invalid signature with 401 and makes zero DB changes (and never logs secret)', async () => {
    const { db, payment, counters } = createInMemoryDb();
    const service = createService(db);
    const loggedMessages: string[] = [];
    const warnSpy = mock.method(console, 'warn', (...args: unknown[]) => {
      loggedMessages.push(args.map((a) => JSON.stringify(a)).join(' '));
    });

    try {
      const badPayload = {
        ...buildSignedPayload(),
        skey: '00000000000000000000000000000000',
      };
      const result = await service.processWebhook(badPayload);

      assert.equal(result.ok, false);
      assert.equal(result.statusCode, 401);
      assert.equal(result.body, 'INVALID_SIGNATURE');
      assert.equal(payment?.status, 'PENDING');
      assert.equal(payment?.booking.status, 'PENDING_PAYMENT');
      assert.equal(counters.transactions, 0);
      assert.equal(counters.paymentUpdates, 0);
      assert.equal(counters.bookingUpdates, 0);

      // Ensure suspicious attempt was logged without exposing secret key
      assert.ok(loggedMessages.length > 0);
      for (const msg of loggedMessages) {
        assert.equal(msg.includes(TEST_SECRET_KEY), false);
        assert.equal(msg.includes(TEST_VERIFY_KEY), false);
      }
    } finally {
      warnSpy.mock.restore();
    }
  });

  test('rejects mismatched amount or currency with 400 and makes zero DB changes', async () => {
    const { db, payment, counters } = createInMemoryDb();
    const service = createService(db);

    // Valid signature, but tampered/mismatched amount (699.00 vs stored 700.00)
    const wrongAmount = buildSignedPayload({ amount: '699.00' });
    const amountRes = await service.processWebhook(wrongAmount);
    assert.equal(amountRes.ok, false);
    assert.equal(amountRes.statusCode, 400);
    assert.equal(amountRes.reason, 'AMOUNT_OR_CURRENCY_MISMATCH');

    // Valid signature, but mismatched currency (USD vs stored MYR)
    const wrongCurrency = buildSignedPayload({ currency: 'USD' });
    const currencyRes = await service.processWebhook(wrongCurrency);
    assert.equal(currencyRes.ok, false);
    assert.equal(currencyRes.statusCode, 400);
    assert.equal(currencyRes.reason, 'AMOUNT_OR_CURRENCY_MISMATCH');

    // Valid signature, but unknown orderid
    const unknownOrder = buildSignedPayload({ orderid: 'BK-UNKNOWN-9999' });
    const orderRes = await service.processWebhook(unknownOrder);
    assert.equal(orderRes.ok, false);
    assert.equal(orderRes.statusCode, 400);
    assert.equal(orderRes.reason, 'ORDER_NOT_FOUND');

    // Stored booking and payment must remain completely untouched
    assert.equal(payment?.status, 'PENDING');
    assert.equal(payment?.booking.status, 'PENDING_PAYMENT');
    assert.equal(counters.transactions, 0);
    assert.equal(counters.paymentUpdates, 0);
    assert.equal(counters.bookingUpdates, 0);
  });

  test('is idempotent per (tranID + status): duplicate webhook has zero second effect, status transition still works', async () => {
    const { db, payment, counters } = createInMemoryDb();
    const service = createService(db);

    // 1) Pending (22) notification first
    const pendingPayload = buildSignedPayload({ status: '22', appcode: '' });
    const res1 = await service.processWebhook(pendingPayload);
    assert.equal(res1.ok, true);
    assert.equal(res1.duplicate, false);
    assert.equal(payment?.status, 'PROCESSING');
    assert.equal(payment?.booking.status, 'PENDING_PAYMENT');
    assert.equal(counters.paymentUpdates, 1);

    // 2) Duplicate Pending (22) for same tranID -> idempotent no-op
    const res1Dup = await service.processWebhook(pendingPayload);
    assert.equal(res1Dup.ok, true);
    assert.equal(res1Dup.duplicate, true);
    assert.equal(counters.paymentUpdates, 1);
    assert.equal(counters.eventsCreated, 1);

    // 3) Success (00) for same tranID -> transitions cleanly to PAID / CONFIRMED
    const successPayload = buildSignedPayload({ status: '00' });
    const res2 = await service.processWebhook(successPayload);
    assert.equal(res2.ok, true);
    assert.equal(res2.duplicate, false);
    assert.equal(payment?.status, 'PAID');
    assert.equal(payment?.booking.status, 'CONFIRMED');
    assert.equal(counters.paymentUpdates, 2);
    assert.equal(counters.bookingUpdates, 1);

    // 4) Duplicate Success (00) for same tranID -> idempotent no-op (no double confirmation)
    const res2Dup = await service.processWebhook(successPayload);
    assert.equal(res2Dup.ok, true);
    assert.equal(res2Dup.statusCode, 200);
    assert.equal(res2Dup.body, 'CBTOKEN:MPSTATOK');
    assert.equal(res2Dup.duplicate, true);
    assert.equal(counters.paymentUpdates, 2);
    assert.equal(counters.bookingUpdates, 1);
    assert.equal(counters.eventsCreated, 2);

    // 5) Late out-of-order Failed (11) after PAID must NEVER downgrade PAID / CONFIRMED
    const lateFailed = buildSignedPayload({ status: '11', appcode: '' });
    const res3 = await service.processWebhook(lateFailed);
    assert.equal(res3.ok, true);
    assert.equal(payment?.status, 'PAID');
    assert.equal(payment?.booking.status, 'CONFIRMED');
    assert.equal(counters.paymentUpdates, 2);
    assert.equal(counters.bookingUpdates, 1);
  });
});

describe('HTTP routes: /api/payments/webhook and /api/payments/return', () => {
  test('POST /api/payments/webhook returns HTTP 401 when signature verification fails', async () => {
    const processSpy = mock.method(fiuuPaymentService, 'processWebhook', async () => ({
      ok: false,
      statusCode: 401 as const,
      body: 'INVALID_SIGNATURE',
      reason: 'INVALID_SIGNATURE',
    }));

    try {
      const form = new URLSearchParams({
        orderid: 'BK-20261128-0001',
        tranID: '99887766',
        status: '00',
        skey: 'invalid',
      });
      const req = new NextRequest('http://localhost:3000/api/payments/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });

      const res = await webhookPost(req);
      assert.equal(res.status, 401);
      assert.equal(await res.text(), 'INVALID_SIGNATURE');
    } finally {
      processSpy.mock.restore();
    }
  });

  test('GET /api/payments/return never spoofs success without valid signature and performs redirect only', async () => {
    const verifySpy = mock.method(fiuuPaymentService, 'verifyWebhookSignature', () => false);
    try {
      const req = new NextRequest(
        'http://localhost:3000/api/payments/return?orderid=BK-20261128-0001&status=00'
      );
      const res = await returnGet(req);
      assert.equal(res.status, 307);
      const location = res.headers.get('location') ?? '';
      assert.ok(
        location.includes('/en/payment/pending?orderid=BK-20261128-0001'),
        `Expected redirect to pending, got: ${location}`
      );
    } finally {
      verifySpy.mock.restore();
    }
  });
});
