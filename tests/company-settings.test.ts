import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import type { CompanySettings, CompanySettingsAuditLog } from '@prisma/client';
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsHref,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppUrl,
  bumpPolicyVersion,
  getActiveSocialLinks,
  getLocalizedAddress,
  getLocalizedBusinessHours,
  isValidE164Phone,
  normalizePhoneToE164,
  validateCompanySettingsInput,
  validatePlatformUrl,
} from '../src/lib/company-settings-validation';
import {
  COMPANY_SETTINGS_ROW_ID,
  getFallbackCompanySettings,
  queryCompanySettingsDirect,
  resolveLegalCompanyFromSettings,
  saveCompanySettings,
  type CompanySettingsDbClient,
} from '../src/lib/company-settings';
import {
  assertOrWarnLegalConfig,
  getUnresolvedLegalTodos,
  POLICY_VERSION,
} from '../src/config/legal';
import { resolveCanonicalSiteUrl } from '../src/lib/constants';
import { verifyAdminCsrf } from '../src/lib/admin-security';
import {
  GET as getCompanySettingsApi,
  PUT as putCompanySettingsApi,
} from '../src/app/api/admin/settings/company/route';

function createMockCompanyDb(initialRow?: Partial<CompanySettings> | null) {
  let row: CompanySettings | null = initialRow
    ? ({
        id: COMPANY_SETTINGS_ROW_ID,
        brandNameEn: 'Al Rayees Motors',
        brandNameAr: 'الريس موتورز',
        legalName: null,
        ssmNumber: null,
        shortDescriptionEn: 'Car rental hub',
        shortDescriptionAr: 'مركز سيارات',
        whatsappNumber: '+601168206810',
        workshopWhatsappNumber: '+601168206810',
        phoneNumber: '+601168206810',
        email: 'info@alrayeesmotors.com',
        dpoEmail: null,
        addressEn: '123 Business Avenue, KLCC, 50450 Kuala Lumpur, Malaysia',
        addressAr: '123 شارع الأعمال، KLCC، 50450 كوالالمبور، ماليزيا',
        city: 'Kuala Lumpur',
        state: null,
        country: 'Malaysia',
        googleMapsUrl: null,
        latitude: null,
        longitude: null,
        businessHoursEn: 'Monday - Friday: 9:00 AM - 6:00 PM',
        businessHoursAr: 'الاثنين - الجمعة: 9:00 صباحاً - 6:00 مساءً',
        facebookUrl: null,
        instagramUrl: null,
        twitterUrl: null,
        tiktokUrl: null,
        youtubeUrl: null,
        logoUrl: '/images/brand/al-rayees-logo-nav.webp',
        logoDarkUrl: '/images/brand/al-rayees-logo-on-dark.webp',
        faviconUrl: '/favicon.ico',
        policyVersion: POLICY_VERSION,
        createdAt: new Date('2026-11-28T00:00:00Z'),
        updatedAt: new Date('2026-11-28T00:00:00Z'),
        updatedBy: 'system-seed',
        ...initialRow,
      } as CompanySettings)
    : null;

  const logs: CompanySettingsAuditLog[] = [];
  let logSeq = 0;

  const upsertImpl = async ({
    create,
    update,
  }: {
    where: { id: string };
    create: Record<string, unknown>;
    update: Record<string, unknown>;
  }) => {
    const now = new Date();
    if (!row) {
      row = {
        id: COMPANY_SETTINGS_ROW_ID,
        brandNameEn: '',
        brandNameAr: '',
        legalName: null,
        ssmNumber: null,
        shortDescriptionEn: null,
        shortDescriptionAr: null,
        whatsappNumber: null,
        workshopWhatsappNumber: null,
        phoneNumber: null,
        email: null,
        dpoEmail: null,
        addressEn: null,
        addressAr: null,
        city: null,
        state: null,
        country: null,
        googleMapsUrl: null,
        latitude: null,
        longitude: null,
        businessHoursEn: null,
        businessHoursAr: null,
        facebookUrl: null,
        instagramUrl: null,
        twitterUrl: null,
        tiktokUrl: null,
        youtubeUrl: null,
        logoUrl: null,
        logoDarkUrl: null,
        faviconUrl: null,
        policyVersion: POLICY_VERSION,
        createdAt: now,
        updatedAt: now,
        updatedBy: null,
        ...create,
      } as CompanySettings;
    } else {
      row = {
        ...row,
        ...update,
        updatedAt: now,
      } as CompanySettings;
    }
    return { ...row };
  };

  const createManyImpl = async ({
    data,
  }: {
    data: Array<{
      settingsId: string;
      changedBy: string;
      field: string;
      oldValue: string | null;
      newValue: string | null;
      isLegalChange: boolean;
      policyVersionAfter: string | null;
    }>;
  }) => {
    const baseTime = Date.now();
    for (const item of data) {
      logSeq += 1;
      logs.push({
        id: `log_${logSeq}`,
        settingsId: item.settingsId,
        changedBy: item.changedBy,
        field: item.field,
        oldValue: item.oldValue,
        newValue: item.newValue,
        isLegalChange: item.isLegalChange,
        policyVersionAfter: item.policyVersionAfter,
        createdAt: new Date(baseTime + logSeq),
      });
    }
    return { count: data.length };
  };

  const db = {
    companySettings: {
      async findUnique({ where }: { where: { id: string } }) {
        if (!row || row.id !== where.id) return null;
        return { ...row };
      },
      upsert: upsertImpl,
    },
    companySettingsAuditLog: {
      createMany: createManyImpl,
      async findMany({ take = 20 }: { take?: number }) {
        return [...logs]
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .slice(0, take);
      },
    },
    async $transaction<T>(
      fn: (tx: {
        companySettings: { upsert: typeof upsertImpl };
        companySettingsAuditLog: { createMany: typeof createManyImpl };
      }) => Promise<T>
    ): Promise<T> {
      return fn({
        companySettings: { upsert: upsertImpl },
        companySettingsAuditLog: { createMany: createManyImpl },
      });
    },
    getRow: () => (row ? { ...row } : null),
    getLogs: () => [...logs],
  };

  return db as unknown as CompanySettingsDbClient & {
    getRow: () => CompanySettings | null;
    getLogs: () => CompanySettingsAuditLog[];
  };
}

describe('Company Settings — Phone, URL, Coordinate & XSS validation', () => {
  it('cleans and normalizes E.164 phone/WhatsApp numbers and rejects invalid ones', () => {
    assert.equal(normalizePhoneToE164(' +60 11-6820 (6810) '), '+601168206810');
    assert.equal(normalizePhoneToE164('0060 11 6820 6810'), '+601168206810');
    assert.equal(normalizePhoneToE164('011-6820 6810', '+60'), '+601168206810');
    assert.equal(isValidE164Phone('+601168206810'), true);
    assert.equal(isValidE164Phone('+6012'), false);
    assert.equal(isValidE164Phone('601168206810'), false);

    const invalid = validateCompanySettingsInput({
      brandNameEn: 'Al Rayees Motors',
      brandNameAr: 'الريس موتورز',
      whatsappNumber: '+6012',
      phoneNumber: 'not-a-phone',
    });
    assert.equal(invalid.valid, false);
    assert.equal(invalid.fieldErrors.whatsappNumber, 'INVALID_PHONE');
    assert.equal(invalid.fieldErrors.phoneNumber, 'INVALID_PHONE');
  });

  it('enforces HTTPS-only URLs and strict platform domain allowlists', () => {
    assert.equal(
      validatePlatformUrl('https://instagram.com/alrayeesmotors', 'instagram').valid,
      true
    );
    assert.equal(
      validatePlatformUrl('https://www.facebook.com/alrayees', 'facebook').valid,
      true
    );
    assert.equal(
      validatePlatformUrl('https://x.com/alrayees', 'twitter').valid,
      true
    );
    assert.equal(
      validatePlatformUrl('https://www.google.com/maps/place/KLCC', 'googleMaps').valid,
      true
    );

    // Reject http:// (non-HTTPS)
    const httpUrl = validatePlatformUrl('http://instagram.com/alrayees', 'instagram');
    assert.equal(httpUrl.valid, false);
    if (!httpUrl.valid) assert.equal(httpUrl.errorCode, 'INVALID_HTTPS_URL');

    // Reject wrong domain for Instagram
    const wrongDomain = validatePlatformUrl('https://evil.example/alrayees', 'instagram');
    assert.equal(wrongDomain.valid, false);
    if (!wrongDomain.valid) assert.equal(wrongDomain.errorCode, 'INVALID_PLATFORM_DOMAIN');

    // Reject google.com URL that is not /maps
    const nonMapsGoogle = validatePlatformUrl('https://www.google.com/search?q=cars', 'googleMaps');
    assert.equal(nonMapsGoogle.valid, false);
    if (!nonMapsGoogle.valid) assert.equal(nonMapsGoogle.errorCode, 'INVALID_PLATFORM_DOMAIN');
  });

  it('rejects HTML/script/XSS payloads and enforces max field lengths & coordinate bounds', () => {
    const xssRes = validateCompanySettingsInput({
      brandNameEn: '<script>alert(1)</script>Motors',
      brandNameAr: 'الريس <img src=x onerror=alert(1)>',
      addressEn: 'javascript:alert(1)',
      email: 'bad-email',
      latitude: 120,
      longitude: -200,
    });

    assert.equal(xssRes.valid, false);
    assert.equal(xssRes.fieldErrors.brandNameEn, 'HTML_NOT_ALLOWED');
    assert.equal(xssRes.fieldErrors.brandNameAr, 'HTML_NOT_ALLOWED');
    assert.equal(xssRes.fieldErrors.addressEn, 'HTML_NOT_ALLOWED');
    assert.equal(xssRes.fieldErrors.email, 'INVALID_EMAIL');
    assert.equal(xssRes.fieldErrors.latitude, 'INVALID_COORDINATE');
    assert.equal(xssRes.fieldErrors.longitude, 'INVALID_COORDINATE');

    // Incomplete coordinates (lat without lng)
    const halfCoords = validateCompanySettingsInput({
      brandNameEn: 'Al Rayees Motors',
      brandNameAr: 'الريس موتورز',
      latitude: '3.1579',
      longitude: '',
    });
    assert.equal(halfCoords.valid, false);
    assert.equal(halfCoords.fieldErrors.longitude, 'INCOMPLETE_COORDINATES');

    // Max length enforcement
    const tooLong = validateCompanySettingsInput({
      brandNameEn: 'A'.repeat(100),
      brandNameAr: 'الريس موتورز',
    });
    assert.equal(tooLong.valid, false);
    assert.equal(tooLong.fieldErrors.brandNameEn, 'TOO_LONG');
  });
});

describe('Company Settings — Save, Cache Invalidation, Audit Log & Legal Policy Version', () => {
  it('saves valid updates, records field-level audit logs, bumps policyVersion on legal change, and invalidates cache', async () => {
    const db = createMockCompanyDb({});
    let cacheInvalidations = 0;

    const result = await saveCompanySettings(
      {
        brandNameEn: 'Al Rayees Motors',
        brandNameAr: 'الريس موتورز',
        whatsappNumber: '+60 12-345 6789',
        phoneNumber: '+601168206810',
        email: 'support@alrayeesmotors.com',
        legalName: 'Al Rayees Motors Sdn. Bhd.',
        ssmNumber: '202401012345 (1551234-A)',
        addressEn: '88 Jalan Ampang, 50450 Kuala Lumpur, Malaysia',
        addressAr: '88 جالان أمبانغ، 50450 كوالالمبور، ماليزيا',
        instagramUrl: 'https://instagram.com/alrayeesmotors',
      },
      'admin',
      {
        db,
        invalidateCache: () => {
          cacheInvalidations += 1;
        },
        now: new Date('2026-11-29T10:00:00Z'),
      }
    );

    assert.equal(result.ok, true);
    assert.equal(cacheInvalidations, 1);

    if (result.ok) {
      assert.equal(result.settings.whatsappNumber, '+60123456789');
      assert.equal(result.settings.email, 'support@alrayeesmotors.com');
      assert.equal(result.legalChanged, true);
      assert.equal(result.policyVersion, bumpPolicyVersion(POLICY_VERSION, new Date('2026-11-29T10:00:00Z')));
      assert.ok(result.changedFields.includes('whatsappNumber'));
      assert.ok(result.changedFields.includes('legalName'));
      assert.ok(result.changedFields.includes('ssmNumber'));

      const legalLogs = result.auditLogs.filter((l) => l.isLegalChange);
      assert.ok(legalLogs.length >= 2);
      const waLog = result.auditLogs.find((l) => l.field === 'whatsappNumber');
      assert.equal(waLog?.oldValue, '+601168206810');
      assert.equal(waLog?.newValue, '+60123456789');
      assert.equal(waLog?.changedBy, 'admin');
    }
  });

  it('seeds from static defaults when table is empty and falls back gracefully on DB failure', async () => {
    const emptyDb = createMockCompanyDb(null);
    const seeded = await queryCompanySettingsDirect(emptyDb);
    assert.equal(seeded.brandNameEn, 'AL RAYEES SDN. BHD.');
    assert.equal(seeded.brandNameAr, 'AL RAYEES SDN. BHD.');
    assert.equal(seeded.legalName, 'AL RAYEES SDN. BHD.');
    assert.equal(seeded.ssmNumber, '202401023963 (1569812-A)');
    assert.equal(seeded.email, 'info@alrayeesmy.com');
    // Placeholder '#' social links are NEVER seeded as fake values
    assert.equal(seeded.facebookUrl, null);
    assert.equal(seeded.instagramUrl, null);
    assert.equal(seeded.twitterUrl, null);
    assert.ok(emptyDb.getRow() !== null);

    // Legacy untouched `system-seed` row upgrades automatically to AL RAYEES SDN. BHD. + SSM
    const legacySeedDb = createMockCompanyDb({});
    const upgraded = await queryCompanySettingsDirect(legacySeedDb);
    assert.equal(upgraded.brandNameEn, 'AL RAYEES SDN. BHD.');
    assert.equal(upgraded.brandNameAr, 'AL RAYEES SDN. BHD.');
    assert.equal(upgraded.legalName, 'AL RAYEES SDN. BHD.');
    assert.equal(upgraded.ssmNumber, '202401023963 (1569812-A)');
    assert.equal(upgraded.email, 'info@alrayeesmy.com');
    assert.equal(
      upgraded.addressEn,
      '373, Jln Ampang, Desa Pahlawan, 55000 Kuala Lumpur, Wilayah Persekutuan Kuala Lumpur'
    );
    assert.equal(
      upgraded.addressAr,
      '373, Jln Ampang, Desa Pahlawan, 55000 Kuala Lumpur, Wilayah Persekutuan Kuala Lumpur'
    );
    assert.ok(
      upgraded.googleMapsUrl?.includes('373%2C+Jln+Ampang%2C+Desa+Pahlawan'),
      'googleMapsUrl should point to 373, Jln Ampang, Desa Pahlawan'
    );

    // Simulate DB connection outage
    const brokenDb = {
      companySettings: {
        async findUnique() {
          throw new Error('P1001: Can not reach database server');
        },
        async upsert() {
          throw new Error('P1001: Can not reach database server');
        },
      },
    } as unknown as Pick<CompanySettingsDbClient, 'companySettings'>;

    const fallback = await queryCompanySettingsDirect(brokenDb);
    assert.equal(fallback.brandNameEn, getFallbackCompanySettings().brandNameEn);
    assert.equal(fallback.phoneNumber, getFallbackCompanySettings().phoneNumber);
  });

  it('reads DB legal settings in getUnresolvedLegalTodos and STRICT_LEGAL_CONFIG', () => {
    const fallback = getFallbackCompanySettings();
    // All mandatory legal fields (legalName, ssmNumber, addressEn, addressAr) are populated from verified company records
    const todosBefore = getUnresolvedLegalTodos(fallback);
    assert.equal(todosBefore.length, 0);

    assert.equal(validateCompanySettingsInput(fallback).valid, true);

    const missingFields = getUnresolvedLegalTodos({
      ...fallback,
      legalName: '[TODO: Missing]',
      ssmNumber: '[TODO: Missing]',
      addressEn: '[TODO: Missing]',
      addressAr: '[TODO: Missing]',
    });
    assert.equal(missingFields.length, 4);
    assert.ok(missingFields.some((t) => t.field === 'company.legalName'));
    assert.ok(missingFields.some((t) => t.field === 'company.ssmNumber'));
    assert.ok(missingFields.some((t) => t.field === 'company.addressEn'));
    assert.ok(missingFields.some((t) => t.field === 'company.addressAr'));

    const legalView = resolveLegalCompanyFromSettings(fallback);
    assert.equal(legalView.legalName, 'AL RAYEES SDN. BHD.');
    assert.equal(legalView.websiteUrl, 'https://www.alrayeesautocare.com');
    assert.equal(
      resolveCanonicalSiteUrl('http://localhost:3000', 'http://127.0.0.1:3000'),
      'https://www.alrayeesautocare.com'
    );
    assert.equal(
      resolveCanonicalSiteUrl('https://www.alrayeesautocare.com/'),
      'https://www.alrayeesautocare.com'
    );
    assert.equal(
      legalView.addressEn,
      '373, Jln Ampang, Desa Pahlawan, 55000 Kuala Lumpur, Wilayah Persekutuan Kuala Lumpur'
    );
    assert.ok(
      legalView.googleMapsHref?.startsWith('https://www.google.com/maps/'),
      'Legal company view should resolve a valid Google Maps link'
    );
    assert.equal(assertOrWarnLegalConfig(legalView).length, 0);
  });
});

describe('Company Settings — Empty field hiding & API security (401 / CSRF)', () => {
  it('hides empty social links, empty phones/emails, and builds valid links only for populated values', () => {
    const emptySettings = {
      facebookUrl: null,
      instagramUrl: 'https://instagram.com/alrayeesmotors',
      twitterUrl: null,
      tiktokUrl: null,
      youtubeUrl: null,
      googleMapsUrl: null,
      latitude: null,
      longitude: null,
      addressEn: null,
      addressAr: null,
      city: null,
      state: null,
      country: null,
      businessHoursEn: null,
      businessHoursAr: null,
    };

    const socials = getActiveSocialLinks(emptySettings);
    assert.equal(socials.length, 1);
    assert.equal(socials[0]?.platform, 'instagram');

    assert.equal(buildWhatsAppUrl(null), null);
    assert.equal(buildWhatsAppUrl('+601168206810'), 'https://wa.me/601168206810');
    assert.equal(buildTelHref(''), null);
    assert.equal(buildTelHref('+601168206810'), 'tel:+601168206810');
    assert.equal(buildMailtoHref(null), null);
    assert.equal(buildMailtoHref('info@alrayeesmotors.com'), 'mailto:info@alrayeesmotors.com');
    assert.equal(buildGoogleMapsHref(emptySettings), null);
    assert.equal(buildGoogleMapsEmbedUrl(emptySettings), null);
    assert.equal(getLocalizedAddress(emptySettings, 'en'), null);
    assert.deepEqual(getLocalizedBusinessHours(emptySettings, 'ar'), []);

    assert.equal(
      buildGoogleMapsHref({ googleMapsUrl: null, latitude: 3.1579, longitude: 101.7116 }),
      'https://www.google.com/maps?q=3.1579,101.7116'
    );
  });

  it('rejects unauthenticated GET and PUT /api/admin/settings/company with 401 and no-store', async () => {
    const getRes = await getCompanySettingsApi();
    assert.equal(getRes.status, 401);
    assert.match(getRes.headers.get('cache-control') ?? '', /no-store/i);

    const putReq = new NextRequest('http://localhost:3000/api/admin/settings/company', {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify({
        brandNameEn: 'Hacked',
        brandNameAr: 'مخترق',
      }),
    });
    const putRes = await putCompanySettingsApi(putReq);
    assert.equal(putRes.status, 401);
    assert.match(putRes.headers.get('cache-control') ?? '', /no-store/i);

    const badOriginReq = new NextRequest('http://localhost:3000/api/admin/settings/company', {
      method: 'PUT',
      headers: {
        host: 'localhost:3000',
        origin: 'https://attacker.example',
        'sec-fetch-site': 'cross-site',
      },
    });
    assert.equal(verifyAdminCsrf(badOriginReq).valid, false);
  });
});
