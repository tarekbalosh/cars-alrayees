import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getFallbackCompanySettings,
  resolveLegalCompanyFromSettings,
} from '../src/lib/company-settings';
import { getPrivacySections } from '../src/lib/privacy-policy';
import { legalConfig, POLICY_VERSION } from '../src/config/legal';

describe('Privacy Policy Checklist Compliance (PDPA 2010 + 2024 Amendment)', () => {
  const company = resolveLegalCompanyFromSettings(getFallbackCompanySettings());
  const arSections = getPrivacySections('ar', company);
  const enSections = getPrivacySections('en', company);

  it('renders all 10 numbered sections with matching IDs in Arabic and English', () => {
    const expectedIds = [
      'pdpa-commitment',
      'data-collected',
      'purpose',
      'third-parties',
      'payment-security',
      'retention',
      'your-rights',
      'data-breach',
      'cookies',
      'dpo-contact',
    ];
    assert.deepEqual(
      arSections.map((s) => s.id),
      expectedIds
    );
    assert.deepEqual(
      enSections.map((s) => s.id),
      expectedIds
    );
  });

  it('Section 01 & 10: verifies SSM registration, PDPA 2024 Amendment, s.14 Data Controller status, and DPO thresholds', () => {
    const ar01 = arSections[0].paragraphs?.join(' ') ?? '';
    const en01 = enSections[0].paragraphs?.join(' ') ?? '';
    assert.ok(
      ar01.includes('Al Rayees SDN BHD (SSM Reg. No. 202401023963 (1569812-A))')
    );
    assert.ok(
      en01.includes('Al Rayees SDN BHD (SSM Reg. No. 202401023963 (1569812-A))')
    );
    assert.match(ar01, /2024/);
    assert.match(en01, /Act A1727/);
    assert.match(en01, /Section 14/);

    const ar10 = arSections[9].paragraphs?.join(' ') ?? '';
    const en10 = enSections[9].paragraphs?.join(' ') ?? '';
    assert.match(ar10, /20,000/);
    assert.match(ar10, /10,000/);
    assert.match(ar10, /مسؤول التواصل لشؤون الخصوصية/);
    assert.match(ar10, /info@alrayeesautocare\.com/);
    assert.match(en10, /20,000/);
    assert.match(en10, /10,000/);
    assert.match(en10, /Privacy & Data Protection Contact/);
    assert.match(en10, /info@alrayeesautocare\.com/);
  });

  it('Section 02: explicitly states no online upload of NRIC/passport or driving license', () => {
    const ar02 = arSections[1].bullets?.join(' ') ?? '';
    const en02 = enSections[1].bullets?.join(' ') ?? '';
    assert.match(ar02, /عدم رفع الهوية أو رخصة القيادة عبر الموقع/);
    assert.match(en02, /No Online ID or Driving License Uploads/);
    assert.match(en02, /does NOT request, collect, or store uploaded scans/i);
  });

  it('Section 03: includes buying and selling / trading motor vehicles and JPJ ownership transfer', () => {
    const ar03 = arSections[2].bullets?.join(' ') ?? '';
    const en03 = enSections[2].bullets?.join(' ') ?? '';
    assert.match(ar03, /بيع وشراء وتجارة السيارات/);
    assert.match(ar03, /JPJ/);
    assert.match(en03, /buying, selling, trade-in/i);
    assert.match(en03, /Tukar Hak Milik/i);
  });

  it('Section 04 & 09: lists actual providers (Fiuu, Vercel, Neon, Google Analytics/Maps, WhatsApp) without Cloudinary personal data claims, and documents Google Analytics cookies', () => {
    const ar04 = [
      ...(arSections[3].paragraphs ?? []),
      ...(arSections[3].bullets ?? []),
      arSections[3].note ?? '',
    ].join(' ');
    const en04 = [
      ...(enSections[3].paragraphs ?? []),
      ...(enSections[3].bullets ?? []),
      enSections[3].note ?? '',
    ].join(' ');

    assert.ok(!ar04.includes('Cloudinary'), 'Cloudinary must not be listed as a personal data recipient');
    assert.ok(!en04.includes('Cloudinary'), 'Cloudinary must not be listed as a personal data recipient');
    assert.match(en04, /Fiuu/);
    assert.match(en04, /Vercel/);
    assert.match(en04, /Neon/);
    assert.match(en04, /Google Analytics/);
    assert.match(en04, /WhatsApp/);

    const arCookies = arSections[8].bullets?.join(' ') ?? '';
    const enCookies = enSections[8].bullets?.join(' ') ?? '';
    assert.match(arCookies, /Google Analytics/);
    assert.match(arCookies, /_ga/);
    assert.match(enCookies, /Google Analytics/);
    assert.match(enCookies, /tools\.google\.com\/dlpage\/gaoptout/);
  });

  it('Section 05: accurately scopes Fiuu hosted payment boundary and Neon TLS + at-rest database safeguards', () => {
    const ar05 = arSections[4].paragraphs?.join(' ') ?? '';
    const en05 = enSections[4].paragraphs?.join(' ') ?? '';
    assert.match(ar05, /Fiuu/);
    assert.match(ar05, /Neon/);
    assert.match(ar05, /لا نطبّق تشفيراً مخصصاً إضافياً على مستوى الحقول/);
    assert.match(en05, /independently manages payment credential security/);
    assert.match(en05, /do not claim custom client-side or application-level field encryption/);
  });

  it('Section 06, 07, 08: includes tiered retention, Data Portability (s.43A), and 72h / 7d Data Breach Notification (s.12B)', () => {
    assert.equal(POLICY_VERSION, '2026-12-11-v2');
    assert.equal(legalConfig.terms.dataRetentionYears, 7);
    assert.equal(legalConfig.terms.breachLogRetentionYears, 2);
    assert.equal(legalConfig.terms.inquiryRetentionMonths, 12);

    const enRetention = enSections[5].bullets?.join(' ') ?? '';
    assert.match(enRetention, /7 Years/);
    assert.match(enRetention, /2 Years/);
    assert.match(enRetention, /12 Months/);

    const arRights = arSections[6].bullets?.join(' ') ?? '';
    const enRights = enSections[6].bullets?.join(' ') ?? '';
    assert.match(arRights, /حق نقل البيانات/);
    assert.match(enRights, /Right to Data Portability \(Section 43A\)/);

    const arBreach = arSections[7].bullets?.join(' ') ?? '';
    const enBreach = enSections[7].bullets?.join(' ') ?? '';
    assert.match(arBreach, /72 ساعة/);
    assert.match(arBreach, /7 أيام/);
    assert.match(enBreach, /72 hours/);
    assert.match(enBreach, /7 days/);
  });
});
