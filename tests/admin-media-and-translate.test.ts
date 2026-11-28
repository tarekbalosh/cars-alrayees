import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { NextRequest } from 'next/server';
import {
  computeFocalCropBox,
  detectImageFormatByMagicBytes,
  ImageUploadValidationError,
  isThumbnailFileName,
  validateAndConvertCarImageToWebp,
} from '../src/lib/car-image-upload';
import {
  clearTranslationCache,
  isNonTranslatableText,
  translateAdminText,
  TranslationServiceError,
} from '../src/lib/translation-service';
import {
  applyAutoTranslationResult,
  applyUserEditToBilingualState,
  createInitialBilingualState,
} from '../src/lib/bilingual-state';
import {
  createRateLimiter,
  verifyAdminCsrf,
} from '../src/lib/admin-security';

describe('Automatic Car Image Upload Processing (Part 1)', () => {
  it('downscales large photos (> 1600px) to 1600×1067 WebP, strips EXIF/GPS, and builds 800px thumb', async () => {
    const largeJpegWithExif = await sharp({
      create: {
        width: 3200,
        height: 2400,
        channels: 3,
        background: { r: 30, g: 90, b: 140 },
      },
    })
      .withMetadata({
        orientation: 1,
        exif: {
          IFD0: { Make: 'TestCam', ImageDescription: 'GPS Sensitive Photo' },
        },
      })
      .jpeg({ quality: 92 })
      .toBuffer();

    const result = await validateAndConvertCarImageToWebp(
      largeJpegWithExif,
      'image/jpeg',
      { angle: 'FRONT', fileName: 'ford-ranger-original.jpg' }
    );

    assert.equal(result.format, 'webp');
    assert.equal(result.originalWidth, 3200);
    assert.equal(result.originalHeight, 2400);
    assert.equal(result.width, 1600);
    assert.equal(result.height, 1067);
    assert.equal(result.thumbWidth, 800);
    assert.equal(result.thumbHeight, 533);
    assert.equal(result.exifStripped, true);
    assert.ok(result.blurDataUrl.startsWith('data:image/webp;base64,'));

    // Verify EXIF was actually stripped from the output WebP buffer
    const outMeta = await sharp(result.buffer).metadata();
    assert.equal(outMeta.format, 'webp');
    assert.equal(outMeta.exif, undefined);
    assert.equal(result.warnings.length, 0);
  });

  it('accepts 800×533 image (e.g. 01-front-thumb.webp) without upscaling and emits low-quality + thumb warnings', async () => {
    const thumbWebp = await sharp({
      create: {
        width: 800,
        height: 533,
        channels: 3,
        background: { r: 120, g: 80, b: 40 },
      },
    })
      .webp({ quality: 80 })
      .toBuffer();

    const result = await validateAndConvertCarImageToWebp(
      thumbWebp,
      'image/webp',
      { angle: 'FRONT', fileName: '01-front-thumb.webp' }
    );

    // Must NOT upscale
    assert.equal(result.width, 800);
    assert.equal(result.height, 533);
    assert.equal(result.thumbWidth, 800);
    assert.equal(result.thumbHeight, 533);

    const warningCodes = result.warnings.map((w) => w.code);
    assert.ok(warningCodes.includes('LOW_QUALITY_DIMENSIONS'));
    assert.ok(warningCodes.includes('THUMBNAIL_SOURCE_FILE'));
  });

  it('rejects images smaller than absolute minimum (width < 800px)', async () => {
    const tooSmall = await sharp({
      create: {
        width: 799,
        height: 533,
        channels: 3,
        background: { r: 50, g: 50, b: 50 },
      },
    })
      .png()
      .toBuffer();

    await assert.rejects(
      () =>
        validateAndConvertCarImageToWebp(tooSmall, 'image/png', {
          fileName: 'tiny.png',
        }),
      (err: unknown) =>
        err instanceof ImageUploadValidationError &&
        err.code === 'DIMENSIONS_TOO_SMALL'
    );
  });

  it('rejects fake/disguised files via magic-byte verification even when MIME says image/jpeg', async () => {
    const fakeJpg = Buffer.from(
      '<html><body><script>alert(1)</script>not an image</body></html>',
      'utf8'
    );

    assert.equal(detectImageFormatByMagicBytes(fakeJpg), null);

    await assert.rejects(
      () =>
        validateAndConvertCarImageToWebp(fakeJpg, 'image/jpeg', {
          fileName: 'fake-car.jpg',
        }),
      (err: unknown) =>
        err instanceof ImageUploadValidationError &&
        err.code === 'INVALID_MAGIC_BYTES'
    );
  });

  it('detects HEIC/HEIF magic bytes and *-thumb filenames accurately', () => {
    const heicHeader = Buffer.concat([
      Buffer.from([0x00, 0x00, 0x00, 0x18]),
      Buffer.from('ftypheic', 'ascii'),
      Buffer.alloc(16),
    ]);
    assert.equal(detectImageFormatByMagicBytes(heicHeader), 'heif');
    assert.equal(isThumbnailFileName('01-front-thumb.webp'), true);
    assert.equal(isThumbnailFileName('car_thumb_01.jpg'), true);
    assert.equal(isThumbnailFileName('01-front.webp'), false);
  });

  it('computes calm 3:2 crop boxes respecting focal points without exceeding bounds', () => {
    // Wide 2400×1200 -> 3:2 crop is 1800×1200
    const leftCrop = computeFocalCropBox(2400, 1200, 3 / 2, 0.0, 0.5);
    assert.deepEqual(leftCrop, { left: 0, top: 0, width: 1800, height: 1200 });

    const centerCrop = computeFocalCropBox(2400, 1200, 3 / 2, 0.5, 0.5);
    assert.deepEqual(centerCrop, {
      left: 300,
      top: 0,
      width: 1800,
      height: 1200,
    });

    const rightCrop = computeFocalCropBox(2400, 1200, 3 / 2, 1.0, 0.5);
    assert.deepEqual(rightCrop, {
      left: 600,
      top: 0,
      width: 1800,
      height: 1200,
    });
  });

  it('emits non-blocking watermark warning when stock vendor appears in EXIF metadata', async () => {
    const watermarked = await sharp({
      create: {
        width: 1400,
        height: 933,
        channels: 3,
        background: { r: 20, g: 30, b: 40 },
      },
    })
      .withMetadata({
        exif: {
          IFD0: { Copyright: 'Shutterstock Stock Photo' },
        },
      })
      .jpeg({ quality: 85 })
      .toBuffer();

    const result = await validateAndConvertCarImageToWebp(
      watermarked,
      'image/jpeg',
      { angle: 'FRONT' }
    );

    assert.ok(
      result.warnings.some((w) => w.code === 'POSSIBLE_WATERMARK_METADATA')
    );
  });
});

describe('Admin Security Helpers (CSRF & Rate Limiter)', () => {
  it('blocks cross-site Origin / Sec-Fetch-Site and allows same-origin requests', () => {
    const badOriginReq = new NextRequest('http://localhost:3000/api/upload', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'https://evil.example.com',
      },
    });
    assert.equal(verifyAdminCsrf(badOriginReq).valid, false);

    const badFetchSiteReq = new NextRequest(
      'http://localhost:3000/api/admin/translate',
      {
        method: 'POST',
        headers: {
          host: 'localhost:3000',
          'sec-fetch-site': 'cross-site',
        },
      }
    );
    assert.equal(verifyAdminCsrf(badFetchSiteReq).valid, false);

    const validReq = new NextRequest('http://localhost:3000/api/upload', {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
        'sec-fetch-site': 'same-origin',
      },
    });
    assert.equal(verifyAdminCsrf(validReq).valid, true);
  });

  it('enforces sliding-window rate limits cleanly', () => {
    const limiter = createRateLimiter({ maxRequests: 2, windowMs: 60_000 });
    const t0 = 1_000_000;
    assert.equal(limiter.check('admin:1', t0).allowed, true);
    assert.equal(limiter.check('admin:1', t0 + 100).allowed, true);
    const blocked = limiter.check('admin:1', t0 + 200);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);
    // Different key is independent
    assert.equal(limiter.check('admin:2', t0 + 200).allowed, true);
    // Window expires
    assert.equal(limiter.check('admin:1', t0 + 61_000).allowed, true);
  });
});

describe('Server Translation Service & Caching (Part 2)', () => {
  it('translates via FREE provider without any API key, transliterates car brands/alt cleanly, and falls back to MyMemory', async () => {
    clearTranslationCache();

    // 1. Alt text with known car brand/model + angle resolves directly with proper phonetic Arabic
    const altRes = await translateAdminText(
      {
        text: 'Ford Ranger 2024 - Front',
        direction: 'en-to-ar',
        fieldType: 'alt',
      },
      { provider: 'free' }
    );
    assert.equal(altRes.translatedText, 'فورد رينجر 2024 - منظر أمامي');
    assert.equal(altRes.provider, 'free');

    // 2. Description protects brand names ("Ford Ranger") and falls back to MyMemory if Google Free fails
    let hitMyMemory = false;
    const fallbackFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('translate.googleapis.com')) {
        return new Response('rate limited', { status: 429 });
      }
      if (url.includes('api.mymemory.translated.net')) {
        hitMyMemory = true;
        // Echo back preserving token ZXQ0QX
        return new Response(
          JSON.stringify({
            responseStatus: 200,
            responseData: {
              translatedText: 'سيارة ZXQ0QX مريحة ومناسبة للطرق الطويلة',
            },
          }),
          { status: 200 }
        );
      }
      return new Response('unexpected', { status: 500 });
    };

    const descRes = await translateAdminText(
      {
        text: 'Comfortable Ford Ranger ideal for long trips',
        direction: 'en-to-ar',
        fieldType: 'description',
      },
      { provider: 'free', fetchImpl: fallbackFetch }
    );
    assert.equal(hitMyMemory, true);
    assert.equal(
      descRes.translatedText,
      'سيارة فورد رينجر مريحة ومناسبة للطرق الطويلة'
    );
  });

  it('translates via Claude API, caches repeated calls, and never leaks API keys', async () => {
    clearTranslationCache();
    let callCount = 0;
    const secretKey = 'sk-ant-test-super-secret-value';

    const mockFetch: typeof fetch = async (input, init) => {
      callCount++;
      assert.equal(String(input), 'https://api.anthropic.com/v1/messages');
      const headers = init?.headers as Record<string, string>;
      assert.equal(headers['x-api-key'], secretKey);
      return new Response(
        JSON.stringify({
          content: [{ type: 'text', text: 'فورد رينجر 2024 - منظر أمامي' }],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    };

    const first = await translateAdminText(
      {
        text: 'Ford Ranger 2024 - Front',
        direction: 'en-to-ar',
        fieldType: 'alt',
      },
      { provider: 'claude', apiKey: secretKey, fetchImpl: mockFetch }
    );
    assert.equal(first.translatedText, 'فورد رينجر 2024 - منظر أمامي');
    assert.equal(first.cached, false);
    assert.equal(callCount, 1);

    // Second identical call hits server cache (zero extra upstream calls)
    const second = await translateAdminText(
      {
        text: 'Ford Ranger 2024 - Front',
        direction: 'en-to-ar',
        fieldType: 'alt',
      },
      { provider: 'claude', apiKey: secretKey, fetchImpl: mockFetch }
    );
    assert.equal(second.translatedText, 'فورد رينجر 2024 - منظر أمامي');
    assert.equal(second.cached, true);
    assert.equal(callCount, 1);
  });

  it('supports Google and DeepL providers and handles failures without leaking keys', async () => {
    clearTranslationCache();
    const secretKey = 'deepl-secret-key:fx';

    const googleMock: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          data: { translations: [{ translatedText: 'دفع رباعي فاخرة' }] },
        }),
        { status: 200 }
      );

    const gRes = await translateAdminText(
      { text: 'Luxury SUV', direction: 'en-to-ar', fieldType: 'name' },
      { provider: 'google', apiKey: 'google-key', fetchImpl: googleMock }
    );
    assert.equal(gRes.translatedText, 'دفع رباعي فاخرة');

    const failMock: typeof fetch = async () =>
      new Response('upstream error', { status: 500 });

    await assert.rejects(
      () =>
        translateAdminText(
          { text: 'Sedan', direction: 'en-to-ar', fieldType: 'name' },
          {
            provider: 'deepl',
            apiKey: secretKey,
            fetchImpl: failMock,
            bypassCache: true,
          }
        ),
      (err: unknown) =>
        err instanceof TranslationServiceError &&
        err.code === 'UPSTREAM_FAILED' &&
        !err.message.includes(secretKey)
    );
  });

  it('returns NOT_CONFIGURED when API key is missing and skips non-translatable technical strings', async () => {
    clearTranslationCache();
    assert.equal(isNonTranslatableText('admin@example.com'), true);
    assert.equal(isNonTranslatableText('https://example.com'), true);
    assert.equal(isNonTranslatableText('2024'), true);
    assert.equal(isNonTranslatableText('Ford Ranger 2024'), false);

    // Pure numeric text does not even require an API key
    const numRes = await translateAdminText(
      { text: '2024', direction: 'en-to-ar', fieldType: 'name' },
      { provider: 'claude', apiKey: '' }
    );
    assert.equal(numRes.translatedText, '2024');

    await assert.rejects(
      () =>
        translateAdminText(
          { text: 'Compact Car', direction: 'en-to-ar', fieldType: 'name' },
          { provider: 'claude', apiKey: '' }
        ),
      (err: unknown) =>
        err instanceof TranslationServiceError && err.code === 'NOT_CONFIGURED'
    );
  });
});

describe('BilingualField State Machine (Loop Prevention & Manual Lock)', () => {
  it('never translates on mount, translates EN->AR without triggering AR->EN loop, and locks manual edits', () => {
    // 1. Existing record opened in edit form -> starts untouched (no mount translation)
    let state = createInitialBilingualState('Existing EN', 'نص عربي محفوظ');
    assert.equal(state.enStatus, 'untouched');
    assert.equal(state.arStatus, 'untouched');

    // 2. User edits EN -> schedules en-to-ar
    const edit1 = applyUserEditToBilingualState(
      state,
      'en',
      'Ford Ranger 2024'
    );
    assert.deepEqual(edit1.scheduleTranslation, {
      direction: 'en-to-ar',
      sourceText: 'Ford Ranger 2024',
    });
    state = edit1.state;

    // 3. Auto-translation fills AR -> sets arStatus = 'auto' (loop-free, does not schedule reverse)
    state = applyAutoTranslationResult(state, 'en-to-ar', 'فورد رينجر 2024');
    assert.equal(state.ar, 'فورد رينجر 2024');
    assert.equal(state.arStatus, 'auto');

    // 4. Clearing EN clears AR ONLY because AR is 'auto'
    const cleared = applyUserEditToBilingualState(state, 'en', '');
    assert.equal(cleared.state.ar, '');
    assert.equal(cleared.scheduleTranslation, null);

    // 5. User types EN again, auto-translates AR, then manually edits AR -> AR becomes 'manual'
    const edit2 = applyUserEditToBilingualState(
      cleared.state,
      'en',
      'Toyota Hilux'
    );
    state = applyAutoTranslationResult(
      edit2.state,
      'en-to-ar',
      'تويوتا هايلكس'
    );
    const manualArEdit = applyUserEditToBilingualState(
      state,
      'ar',
      'تويوتا هايلكس دبل كابينة'
    );
    state = manualArEdit.state;
    assert.equal(state.arStatus, 'manual');
    // Editing EN now must NOT overwrite manual AR
    const editEnAfterManualAr = applyUserEditToBilingualState(
      state,
      'en',
      'Toyota Hilux 2024'
    );
    assert.equal(editEnAfterManualAr.scheduleTranslation, null);

    // Clearing EN must NOT clear manual AR
    const clearEnAfterManualAr = applyUserEditToBilingualState(
      editEnAfterManualAr.state,
      'en',
      ''
    );
    assert.equal(clearEnAfterManualAr.state.ar, 'تويوتا هايلكس دبل كابينة');

    // Explicit force re-translate updates manual AR on user click
    const forced = applyAutoTranslationResult(
      editEnAfterManualAr.state,
      'en-to-ar',
      'تويوتا هايلكس 2024',
      true
    );
    assert.equal(forced.ar, 'تويوتا هايلكس 2024');
    assert.equal(forced.arStatus, 'auto');
  });

  it('supports AR->EN bidirectional translation symmetrically', () => {
    const initial = createInitialBilingualState('', '');
    const editAr = applyUserEditToBilingualState(
      initial,
      'ar',
      'دفع رباعي فاخرة'
    );
    assert.deepEqual(editAr.scheduleTranslation, {
      direction: 'ar-to-en',
      sourceText: 'دفع رباعي فاخرة',
    });
    const translated = applyAutoTranslationResult(
      editAr.state,
      'ar-to-en',
      'Luxury SUV'
    );
    assert.equal(translated.en, 'Luxury SUV');
    assert.equal(translated.enStatus, 'auto');
  });
});
