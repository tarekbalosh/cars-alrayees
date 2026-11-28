import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import en from '../src/i18n/dictionaries/en.json';
import ar from '../src/i18n/dictionaries/ar.json';
import { proxy } from '../src/proxy';

function collectLeafEntries(
  obj: Record<string, unknown>,
  prefix = ''
): Array<[string, string]> {
  const entries: Array<[string, string]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      entries.push(
        ...collectLeafEntries(value as Record<string, unknown>, fullKey)
      );
    } else if (typeof value === 'string') {
      entries.push([fullKey, value]);
    }
  }
  return entries;
}

describe('Admin bilingual dictionaries (EN & AR)', () => {
  it('has identical keys and non-empty Arabic translations for every admin key', () => {
    const enEntries = collectLeafEntries(en.admin);
    const arEntries = collectLeafEntries(ar.admin);

    const enMap = new Map(enEntries);
    const arMap = new Map(arEntries);

    assert.deepEqual(
      [...enMap.keys()].sort(),
      [...arMap.keys()].sort(),
      'Admin dictionary keys in en.json and ar.json must match exactly'
    );

    const arabicCharPattern = /[\u0600-\u06FF]/;
    const numericOnlyPattern = /^\d+$/;
    for (const [key, arValue] of arMap.entries()) {
      assert.ok(arValue.trim().length > 0, `ar.admin.${key} must not be empty`);
      if (!numericOnlyPattern.test(arValue.trim())) {
        assert.match(
          arValue,
          arabicCharPattern,
          `ar.admin.${key} should contain Arabic text, got: ${arValue}`
        );
      }
    }
  });
});

describe('Admin route protection in proxy.ts', () => {
  it('redirects unauthenticated /ar/admin to /ar/admin/login preserving Arabic locale', async () => {
    const req = new NextRequest('http://localhost:3000/ar/admin', {
      headers: { 'accept-language': 'en-US,en;q=0.9' },
    });
    const res = await proxy(req);
    assert.equal(res.status, 307);
    assert.equal(
      res.headers.get('location'),
      'http://localhost:3000/ar/admin/login'
    );
  });

  it('redirects unauthenticated /en/admin/cars to /en/admin/login with callbackUrl', async () => {
    const req = new NextRequest('http://localhost:3000/en/admin/cars', {
      headers: { 'accept-language': 'ar-SA,ar;q=0.9' },
    });
    const res = await proxy(req);
    assert.equal(res.status, 307);
    assert.equal(
      res.headers.get('location'),
      'http://localhost:3000/en/admin/login?callbackUrl=%2Fen%2Fadmin%2Fcars'
    );
  });

  it('redirects unauthenticated /ar/admin/bookings to /ar/admin/login with callbackUrl', async () => {
    const req = new NextRequest('http://localhost:3000/ar/admin/bookings');
    const res = await proxy(req);
    assert.equal(res.status, 307);
    assert.equal(
      res.headers.get('location'),
      'http://localhost:3000/ar/admin/login?callbackUrl=%2Far%2Fadmin%2Fbookings'
    );
  });

  it('allows unauthenticated access to /ar/admin/login and /en/admin/login', async () => {
    const arRes = await proxy(
      new NextRequest('http://localhost:3000/ar/admin/login')
    );
    const enRes = await proxy(
      new NextRequest('http://localhost:3000/en/admin/login')
    );
    assert.equal(arRes.status, 200);
    assert.equal(enRes.status, 200);
  });
});
