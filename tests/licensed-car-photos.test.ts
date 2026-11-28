import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { CarImage } from '../src/core/domain';
import {
  collectPhotoCredits,
  getCarImageBadgeKind,
  getCarImageBadgeLabel,
} from '../src/lib/car-images';
import {
  backupIllustrativeImages,
  getOfficialApiAvailability,
  redactApiKeys,
  searchPexelsOfficial,
  searchPixabayOfficial,
  searchUnsplashOfficial,
  selectConsistentGalleryCandidates,
  trackUnsplashDownload,
  validateCommercialLicense,
  validateLicensedPhotoCandidate,
  validateSameVehicleGallery,
  type LicensedPhotoCandidate,
} from '../src/lib/licensed-car-photos';

function makeCandidate(
  overrides: Partial<LicensedPhotoCandidate> = {}
): LicensedPhotoCandidate {
  return {
    id: 'wikimedia-1001',
    carSlug: 'honda-crv-2024',
    source: 'WIKIMEDIA',
    matchType: 'exact_model',
    angle: 'FRONT',
    title: '2024 Honda CR-V Front.jpg',
    description: '2024 Honda CR-V exterior front three-quarter view',
    categories: ['Honda CR-V (sixth generation)'],
    author: 'Photographer A',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attributionRequired: true,
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:2024_Honda_CR-V_Front.jpg',
    downloadUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/2024_Honda_CR-V_Front.jpg',
    previewUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/2024_Honda_CR-V_Front.jpg/800px-2024_Honda_CR-V_Front.jpg',
    width: 1920,
    height: 1280,
    dateTaken: '2024-05-12',
    seriesKey: 'photographer_a::2024-05-12::honda cr-v (sixth generation)',
    reviewNotes: [],
    ...overrides,
  };
}

describe('Commercial license validation (Wikimedia Commons + official APIs)', () => {
  it('accepts CC0, Public Domain, CC BY, CC BY-SA, and official stock API licenses', () => {
    const cc0 = validateCommercialLicense('CC0 1.0', 'WIKIMEDIA');
    assert.equal(cc0.valid, true);
    assert.equal(cc0.normalizedLicense, 'CC0 1.0');
    assert.equal(cc0.attributionRequired, false);

    const pd = validateCommercialLicense('Public domain', 'WIKIMEDIA');
    assert.equal(pd.valid, true);
    assert.equal(pd.attributionRequired, false);

    const pdSelf = validateCommercialLicense('PD-self', 'WIKIMEDIA');
    assert.equal(pdSelf.valid, true);
    assert.equal(pdSelf.attributionRequired, false);

    const ccBy = validateCommercialLicense('CC BY 4.0', 'WIKIMEDIA');
    assert.equal(ccBy.valid, true);
    assert.equal(ccBy.normalizedLicense, 'CC BY 4.0');
    assert.equal(ccBy.attributionRequired, true);

    const ccBySa = validateCommercialLicense('CC-BY-SA-3.0', 'WIKIMEDIA');
    assert.equal(ccBySa.valid, true);
    assert.equal(ccBySa.normalizedLicense, 'CC BY-SA 3.0');
    assert.equal(ccBySa.attributionRequired, true);

    const pexels = validateCommercialLicense('Pexels License', 'PEXELS');
    assert.equal(pexels.valid, true);

    const unsplash = validateCommercialLicense('Unsplash License', 'UNSPLASH');
    assert.equal(unsplash.valid, true);
    assert.equal(unsplash.attributionRequired, true);

    const pixabay = validateCommercialLicense('Pixabay Content License', 'PIXABAY');
    assert.equal(pixabay.valid, true);
  });

  it('strictly rejects NC, ND, Fair Use, All Rights Reserved, GFDL-only, and unclear/missing licenses', () => {
    const forbidden = [
      'CC BY-NC 4.0',
      'CC BY-NC-SA 4.0',
      'CC BY-ND 4.0',
      'CC BY-NC-ND 3.0',
      'Attribution-NonCommercial 2.0',
      'Attribution-NoDerivs 3.0',
      'All rights reserved',
      'Fair use',
      'Editorial use only',
      'GFDL',
      'Unknown',
      '',
      null,
    ];

    for (const lic of forbidden) {
      const res = validateCommercialLicense(lic, 'WIKIMEDIA');
      assert.equal(
        res.valid,
        false,
        `License "${String(lic)}" must be rejected`
      );
    }
  });
});

describe('Strict candidate metadata & dimension requirements', () => {
  it('rejects candidates missing author, missing/invalid license, unapproved hosts, or small dimensions', () => {
    const missingAuthor = validateLicensedPhotoCandidate(
      makeCandidate({ author: '' })
    );
    assert.equal(missingAuthor.valid, false);
    assert.ok(missingAuthor.errors.some((e) => /Author/i.test(e)));

    const missingLicense = validateLicensedPhotoCandidate(
      makeCandidate({ license: '' })
    );
    assert.equal(missingLicense.valid, false);
    assert.ok(missingLicense.errors.some((e) => /license/i.test(e)));

    const ncLicense = validateLicensedPhotoCandidate(
      makeCandidate({ license: 'CC BY-NC 4.0' })
    );
    assert.equal(ncLicense.valid, false);

    const unapprovedHost = validateLicensedPhotoCandidate(
      makeCandidate({
        sourceUrl: 'https://random-search-scraper.example.com/car.jpg',
        downloadUrl: 'https://random-search-scraper.example.com/car.jpg',
      })
    );
    assert.equal(unapprovedHost.valid, false);

    const smallDims = validateLicensedPhotoCandidate(
      makeCandidate({ width: 1024, height: 680 })
    );
    assert.equal(smallDims.valid, false);
    assert.ok(smallDims.errors.some((e) => /1200×800/.test(e)));

    const valid = validateLicensedPhotoCandidate(makeCandidate());
    assert.equal(valid.valid, true);
  });
});

describe('Single-vehicle / same-series gallery consistency (never mix cars)', () => {
  it('rejects mixing different cars, photographers, or shoots in one gallery and falls back to 1 photo', () => {
    const photoA = makeCandidate({
      id: 'w-1',
      carSlug: 'honda-crv-2024',
      author: 'Photographer A',
      seriesKey: 'photographer_a::2024-05-12::honda cr-v',
    });
    const photoSameSeries = makeCandidate({
      id: 'w-2',
      carSlug: 'honda-crv-2024',
      angle: 'SIDE',
      author: 'Photographer A',
      seriesKey: 'photographer_a::2024-05-12::honda cr-v',
    });
    const photoDiffAuthor = makeCandidate({
      id: 'w-3',
      carSlug: 'honda-crv-2024',
      author: 'Photographer B',
      seriesKey: 'photographer_b::2024-06-01::honda cr-v',
    });
    const photoDiffCar = makeCandidate({
      id: 'w-4',
      carSlug: 'toyota-vios-2024',
      author: 'Photographer A',
      seriesKey: 'photographer_a::2024-05-12::honda cr-v',
    });

    assert.equal(validateSameVehicleGallery([photoA]).valid, true);
    assert.equal(validateSameVehicleGallery([photoA, photoSameSeries]).valid, true);
    assert.equal(validateSameVehicleGallery([photoA, photoDiffAuthor]).valid, false);
    assert.equal(validateSameVehicleGallery([photoA, photoDiffCar]).valid, false);

    // When candidates come from different shoots, selectConsistentGalleryCandidates keeps 1 photo only
    const chosenMixed = selectConsistentGalleryCandidates([photoA, photoDiffAuthor]);
    assert.equal(chosenMixed.length, 1);
    assert.equal(chosenMixed[0].id, 'w-1');

    // When candidates share the exact same photographer & series, both are kept
    const chosenSameSeries = selectConsistentGalleryCandidates([
      photoA,
      photoSameSeries,
      photoDiffAuthor,
    ]);
    assert.deepEqual(
      chosenSameSeries.map((c) => c.id),
      ['w-1', 'w-2']
    );
  });
});

describe('Representative badge rules and /photo-credits collection', () => {
  function makeImg(overrides: Partial<CarImage>): CarImage {
    return {
      id: 'img-1',
      carId: 'car-1',
      url: '/images/cars/honda-crv-2024/01-front.webp',
      publicId: null,
      altAr: null,
      altEn: null,
      angle: 'FRONT',
      isPrimary: true,
      isIllustrative: false,
      source: 'OWN',
      author: null,
      license: null,
      sourceUrl: null,
      attributionRequired: false,
      blurDataUrl: null,
      sortOrder: 0,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      ...overrides,
    };
  }

  it('hides disclosure badge ONLY for OWN fleet photos and labels external sources as Representative image', () => {
    assert.equal(getCarImageBadgeKind(makeImg({ source: 'OWN', isIllustrative: false })), null);
    assert.equal(getCarImageBadgeLabel(makeImg({ source: 'OWN', isIllustrative: false }), 'en'), null);

    for (const extSource of ['WIKIMEDIA', 'PEXELS', 'UNSPLASH', 'PIXABAY', 'LICENSED'] as const) {
      assert.equal(
        getCarImageBadgeKind(makeImg({ source: extSource, isIllustrative: false })),
        'representative'
      );
      assert.equal(
        getCarImageBadgeLabel(makeImg({ source: extSource, isIllustrative: false }), 'en'),
        'Representative image'
      );
      assert.equal(
        getCarImageBadgeLabel(makeImg({ source: extSource, isIllustrative: false }), 'ar'),
        'صورة تمثيلية'
      );
    }

    assert.equal(
      getCarImageBadgeLabel(makeImg({ source: 'OWN', isIllustrative: true }), 'en'),
      'Illustrative image'
    );
    assert.equal(
      getCarImageBadgeLabel(makeImg({ source: 'AI_GENERATED', isIllustrative: false }), 'ar'),
      'صورة توضيحية'
    );
  });

  it('collects approved third-party photo credits for /photo-credits and verifies page + Footer links exist', async () => {
    const credits = collectPhotoCredits([
      {
        slug: 'honda-crv-2024',
        brand: 'Honda',
        model: 'CR-V',
        year: 2024,
        images: [
          makeImg({
            id: 'wm-1',
            source: 'WIKIMEDIA',
            author: 'M 93',
            license: 'CC BY-SA 3.0 DE',
            sourceUrl: 'https://commons.wikimedia.org/wiki/File:Honda_CR-V.jpg',
            attributionRequired: true,
          }),
        ],
      },
      {
        slug: 'toyota-vios-2024',
        brand: 'Toyota',
        model: 'Vios',
        year: 2024,
        images: [
          makeImg({
            id: 'own-1',
            source: 'OWN',
            isIllustrative: false,
          }),
          makeImg({
            id: 'ill-1',
            source: 'WIKIMEDIA',
            isIllustrative: true,
          }),
        ],
      },
    ]);

    assert.equal(credits.length, 1);
    assert.equal(credits[0].carSlug, 'honda-crv-2024');
    assert.equal(credits[0].author, 'M 93');
    assert.equal(credits[0].license, 'CC BY-SA 3.0 DE');
    assert.equal(credits[0].attributionRequired, true);

    // Verify the /photo-credits route file and Footer link exist
    const creditsPageSrc = await fs.readFile(
      path.join(process.cwd(), 'src', 'app', '[lang]', 'photo-credits', 'page.tsx'),
      'utf8'
    );
    assert.match(creditsPageSrc, /collectPhotoCredits/);

    const footerSrc = await fs.readFile(
      path.join(process.cwd(), 'src', 'components', 'layout', 'Footer.tsx'),
      'utf8'
    );
    assert.match(footerSrc, /\/photo-credits/);
  });
});

describe('API key secrecy, Unsplash tracking, and illustrative rollback backup', () => {
  it('never leaks API keys in availability checks, redaction, or failed API calls', async () => {
    const fakeEnv = {
      PEXELS_API_KEY: 'pexels_secret_9876543210',
      UNSPLASH_ACCESS_KEY: 'unsplash_secret_abcdef1234',
      PIXABAY_API_KEY: 'pixabay_secret_zyxwvu5678',
    };

    const availability = getOfficialApiAvailability(fakeEnv);
    const serialized = JSON.stringify(availability);
    assert.equal(availability.pexels.available, true);
    assert.equal(availability.unsplash.available, true);
    assert.equal(availability.pixabay.available, true);
    assert.equal(serialized.includes(fakeEnv.PEXELS_API_KEY), false);
    assert.equal(serialized.includes(fakeEnv.UNSPLASH_ACCESS_KEY), false);
    assert.equal(serialized.includes(fakeEnv.PIXABAY_API_KEY), false);

    const rawLog = `Request failed: https://pixabay.com/api/?key=${fakeEnv.PIXABAY_API_KEY} Authorization: Client-ID ${fakeEnv.UNSPLASH_ACCESS_KEY} pexels=${fakeEnv.PEXELS_API_KEY}`;
    const safeLog = redactApiKeys(rawLog, fakeEnv);
    assert.equal(safeLog.includes(fakeEnv.PEXELS_API_KEY), false);
    assert.equal(safeLog.includes(fakeEnv.UNSPLASH_ACCESS_KEY), false);
    assert.equal(safeLog.includes(fakeEnv.PIXABAY_API_KEY), false);

    // Mock failing fetch to confirm adapters never leak secrets in thrown errors
    const failingFetch = (async () =>
      new Response('Unauthorized', { status: 401 })) as unknown as typeof fetch;

    for (const call of [
      () => searchPexelsOfficial('sedan', 'toyota-vios-2024', fakeEnv, failingFetch),
      () => searchUnsplashOfficial('sedan', 'toyota-vios-2024', fakeEnv, failingFetch),
      () => searchPixabayOfficial('sedan', 'toyota-vios-2024', fakeEnv, failingFetch),
    ]) {
      await assert.rejects(call, (err: unknown) => {
        const msg = err instanceof Error ? err.message : String(err);
        return (
          !msg.includes(fakeEnv.PEXELS_API_KEY) &&
          !msg.includes(fakeEnv.UNSPLASH_ACCESS_KEY) &&
          !msg.includes(fakeEnv.PIXABAY_API_KEY)
        );
      });
    }

    // Verify Unsplash download tracking sends GET to api.unsplash.com with Client-ID header
    let trackedUrl = '';
    let sentAuth = '';
    const okFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      trackedUrl = String(input);
      sentAuth = String((init?.headers as Record<string, string>)?.Authorization ?? '');
      return new Response('{}', { status: 200 });
    }) as unknown as typeof fetch;

    await trackUnsplashDownload(
      'https://api.unsplash.com/photos/abc123/download?ixid=test',
      fakeEnv,
      okFetch
    );
    assert.equal(trackedUrl, 'https://api.unsplash.com/photos/abc123/download?ixid=test');
    assert.equal(sentAuth, `Client-ID ${fakeEnv.UNSPLASH_ACCESS_KEY}`);
  });

  it('backs up existing illustrative car images non-destructively for rollback', async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'alrayees-backup-test-'));
    const srcDir = path.join(tmp, 'public-cars');
    const backupDir = path.join(tmp, 'backup-cars');
    try {
      await fs.mkdir(path.join(srcDir, 'honda-crv-2024'), { recursive: true });
      await fs.writeFile(
        path.join(srcDir, 'honda-crv-2024', '01-front.webp'),
        'ILLUSTRATION_V1'
      );

      const res1 = await backupIllustrativeImages(srcDir, backupDir);
      assert.equal(res1.filesCopied, 1);
      assert.equal(res1.carsBackedUp, 1);

      // Overwriting source later and running backup again must preserve original backup
      await fs.writeFile(
        path.join(srcDir, 'honda-crv-2024', '01-front.webp'),
        'REAL_PHOTO_V2'
      );
      const res2 = await backupIllustrativeImages(srcDir, backupDir);
      assert.equal(res2.filesCopied, 0);

      const preserved = await fs.readFile(
        path.join(backupDir, 'honda-crv-2024', '01-front.webp'),
        'utf8'
      );
      assert.equal(preserved, 'ILLUSTRATION_V1');
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  });
});
