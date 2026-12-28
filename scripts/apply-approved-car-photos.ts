import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import fs from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  backupIllustrativeImages,
  redactApiKeys,
  selectConsistentGalleryCandidates,
  trackUnsplashDownload,
  validateLicensedPhotoCandidate,
  validateSameVehicleGallery,
  WIKIMEDIA_USER_AGENT,
  type LicensedPhotoCandidate,
} from '../src/lib/licensed-car-photos';
import {
  buildRealCarImageAlt,
  formatBytes,
  processCarPhotoBuffer,
} from '../src/lib/car-photo-import';
import type { PhotoPrivacyWarning } from '../src/lib/car-photo-privacy';

interface CandidateManifest {
  cars: Array<{
    slug: string;
    brand: string;
    model: string;
    year: number;
    status: 'pending_review' | 'approved' | 'keep_illustrative';
    approvedCandidateIds: string[];
    candidates: LicensedPhotoCandidate[];
  }>;
}

interface StagedProcessedPhoto {
  carSlug: string;
  candidateId: string;
  stem: string;
  angle: LicensedPhotoCandidate['angle'];
  source: LicensedPhotoCandidate['source'];
  author: string;
  license: string;
  sourceUrl: string;
  attributionRequired: boolean;
  originalBytes: number;
  galleryBytes: number;
  thumbBytes: number;
  galleryWidth: number;
  galleryHeight: number;
  thumbWidth: number;
  thumbHeight: number;
  blurDataUrl: string;
  warnings: PhotoPrivacyWarning[];
  stagedGalleryPath: string;
  stagedThumbPath: string;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(url: string, attempts = 3): Promise<Buffer> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': WIKIMEDIA_USER_AGENT },
      });
      if (response.ok) {
        return Buffer.from(await response.arrayBuffer());
      }
      if (response.status === 429 || response.status >= 500) {
        await sleep(1200 * (i + 1));
        lastError = new Error(`HTTP ${response.status}`);
        continue;
      }
      throw new Error(`HTTP ${response.status}`);
    } catch (err) {
      lastError = err;
      await sleep(1000 * (i + 1));
    }
  }
  throw new Error(
    redactApiKeys(
      `Failed downloading photo after ${attempts} attempts: ${
        lastError instanceof Error ? lastError.message : String(lastError)
      }`
    )
  );
}

async function main() {
  const argv = process.argv.slice(2);
  const stageFiles = argv.includes('--stage-files');
  const apply = argv.includes('--apply') || argv.includes('--confirm');
  const allowMainDb = argv.includes('--allow-main-db');
  const dbUrlArg = argv
    .find((a) => a.startsWith('--database-url='))
    ?.slice('--database-url='.length);
  const manifestPath =
    argv.find((a) => a.startsWith('--manifest='))?.slice('--manifest='.length) ||
    path.join(process.cwd(), 'data', 'car-photo-candidates.json');

  const rawManifest = await fs.readFile(manifestPath, 'utf8');
  const manifest = JSON.parse(rawManifest) as CandidateManifest;

  const approvedEntries = manifest.cars.filter(
    (car) => car.status === 'approved' && car.approvedCandidateIds.length > 0
  );

  if (approvedEntries.length === 0) {
    console.log(
      'ℹ️ No cars are marked status="approved" with approvedCandidateIds in data/car-photo-candidates.json yet.'
    );
    return;
  }

  const publicCarsDir = path.join(process.cwd(), 'public', 'images', 'cars');
  const backupDir = path.join(process.cwd(), 'assets', 'illustrative-cars-backup');
  const stagedDir = path.join(process.cwd(), 'assets', 'approved-car-photos');
  const stagedManifestPath = path.join(
    process.cwd(),
    'data',
    'approved-processed-photos.json'
  );

  if (stageFiles || apply) {
    const backup = await backupIllustrativeImages(publicCarsDir, backupDir);
    console.log(
      `🛡️ Backed up illustrative assets to ${backupDir} (${backup.filesCopied} new file(s) copied across ${backup.carsBackedUp} car folder(s)).`
    );
  }

  // Stage-only mode: download, validate, process to WebP (q=81, 1600px + 800px thumb, zero EXIF),
  // run privacy/plate/watermark checks, and save staged output WITHOUT modifying public/ or main DB.
  if (stageFiles) {
    const stagedPhotos: StagedProcessedPhoto[] = [];
    const failedCars: Array<{ slug: string; error: string }> = [];

    for (const entry of approvedEntries) {
      const selectedRaw = entry.approvedCandidateIds
        .map((id) => entry.candidates.find((c) => c.id === id))
        .filter((c): c is LicensedPhotoCandidate => Boolean(c));

      const validCandidates: LicensedPhotoCandidate[] = [];
      for (const candidate of selectedRaw) {
        const check = validateLicensedPhotoCandidate(candidate);
        if (!check.valid) {
          console.warn(
            `⚠️ Skipping invalid candidate ${candidate.id} for ${entry.slug}: ${check.errors.join('; ')}`
          );
          continue;
        }
        validCandidates.push({
          ...candidate,
          license: check.normalizedLicense ?? candidate.license,
          attributionRequired:
            check.attributionRequired ?? candidate.attributionRequired,
        });
      }

      if (validCandidates.length === 0) continue;

      const consistent = selectConsistentGalleryCandidates(validCandidates, 3);
      const consistencyCheck = validateSameVehicleGallery(consistent);
      if (!consistencyCheck.valid) {
        failedCars.push({
          slug: entry.slug,
          error: consistencyCheck.reason ?? 'Gallery consistency failed',
        });
        continue;
      }

      const carStagedDir = path.join(stagedDir, entry.slug);
      await fs.mkdir(carStagedDir, { recursive: true });
      const stems = ['01-front', '02-side', '04-rear'] as const;

      for (let i = 0; i < consistent.length; i++) {
        const photo = consistent[i];
        const stem = stems[i] ?? `0${i + 1}-detail`;
        try {
          if (photo.source === 'UNSPLASH' && photo.unsplashDownloadLocation) {
            await trackUnsplashDownload(photo.unsplashDownloadLocation);
          }

          // Use previewUrl fallback only if full original exceeds timeout; prefer official downloadUrl
          const rawBuf = await fetchWithRetry(photo.downloadUrl, 3);
          const processed = await processCarPhotoBuffer(rawBuf, photo.angle);

          const galleryPath = path.join(carStagedDir, `${stem}.webp`);
          const thumbPath = path.join(carStagedDir, `${stem}-thumb.webp`);
          await fs.writeFile(galleryPath, processed.galleryBuffer);
          await fs.writeFile(thumbPath, processed.thumbBuffer);

          stagedPhotos.push({
            carSlug: entry.slug,
            candidateId: photo.id,
            stem,
            angle: photo.angle,
            source: photo.source,
            author: photo.author,
            license: photo.license,
            sourceUrl: photo.sourceUrl,
            attributionRequired: photo.attributionRequired,
            originalBytes: processed.originalBytes,
            galleryBytes: processed.galleryBytes,
            thumbBytes: processed.thumbBytes,
            galleryWidth: processed.galleryWidth,
            galleryHeight: processed.galleryHeight,
            thumbWidth: processed.thumbWidth,
            thumbHeight: processed.thumbHeight,
            blurDataUrl: processed.blurDataUrl,
            warnings: processed.warnings,
            stagedGalleryPath: galleryPath,
            stagedThumbPath: thumbPath,
          });

          const warnStr =
            processed.warnings.length > 0
              ? ` ⚠️ [${processed.warnings.map((w) => w.code).join(', ')}]`
              : '';
          console.log(
            `✅ [STAGED] ${entry.slug}/${stem}.webp: ${formatBytes(
              processed.originalBytes
            )} -> ${formatBytes(processed.galleryBytes)} (${processed.galleryWidth}×${
              processed.galleryHeight
            }) + thumb ${formatBytes(processed.thumbBytes)} (${photo.license})${warnStr}`
          );
        } catch (err) {
          const msg = redactApiKeys(
            err instanceof Error ? err.message : String(err)
          );
          failedCars.push({ slug: `${entry.slug}/${stem}`, error: msg });
          console.error(`❌ [FAILED] ${entry.slug}/${stem}: ${msg}`);
        }
        await sleep(300);
      }
    }

    await fs.writeFile(
      stagedManifestPath,
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          totalStagedPhotos: stagedPhotos.length,
          totalFailed: failedCars.length,
          failedCars,
          photos: stagedPhotos,
        },
        null,
        2
      )
    );

    const totalOrig = stagedPhotos.reduce((a, p) => a + p.originalBytes, 0);
    const totalGal = stagedPhotos.reduce((a, p) => a + p.galleryBytes, 0);
    const totalThumb = stagedPhotos.reduce((a, p) => a + p.thumbBytes, 0);
    console.log('');
    console.log(
      `📦 Staged ${stagedPhotos.length} processed WebP photo(s) (${failedCars.length} failed).`
    );
    console.log(
      `   Total size: ${formatBytes(totalOrig)} -> gallery ${formatBytes(
        totalGal
      )} + thumbs ${formatBytes(totalThumb)}`
    );
    console.log(
      `   Saved staged manifest to ${stagedManifestPath}. Database & public/images/cars/ remain untouched until --apply with STAGING_DATABASE_URL.`
    );
    return;
  }

  // Apply or dry-run DB sync
  const usingStaging = Boolean(dbUrlArg || process.env.STAGING_DATABASE_URL);
  const connectionString =
    dbUrlArg || process.env.STAGING_DATABASE_URL || process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('Missing database URL (STAGING_DATABASE_URL or DATABASE_URL).');
  }

  if (apply && !usingStaging && !allowMainDb) {
    throw new Error(
      'Refusing to write directly to main DATABASE_URL. Run on your Neon staging branch first via STAGING_DATABASE_URL="..." npm run photos:apply-approved -- --apply, or pass --allow-main-db after confirmation.'
    );
  }

  // Reuse already-staged processed WebPs if available
  let stagedByKey = new Map<string, StagedProcessedPhoto>();
  try {
    const rawStaged = await fs.readFile(stagedManifestPath, 'utf8');
    const parsed = JSON.parse(rawStaged) as { photos?: StagedProcessedPhoto[] };
    stagedByKey = new Map(
      (parsed.photos ?? []).map((p) => [`${p.carSlug}::${p.candidateId}`, p])
    );
  } catch {
    // No staged cache yet; will download live during --apply
  }

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    for (const entry of approvedEntries) {
      const selectedRaw = entry.approvedCandidateIds
        .map((id) => entry.candidates.find((c) => c.id === id))
        .filter((c): c is LicensedPhotoCandidate => Boolean(c));

      const validCandidates: LicensedPhotoCandidate[] = [];
      for (const candidate of selectedRaw) {
        const check = validateLicensedPhotoCandidate(candidate);
        if (!check.valid) continue;
        validCandidates.push({
          ...candidate,
          license: check.normalizedLicense ?? candidate.license,
          attributionRequired:
            check.attributionRequired ?? candidate.attributionRequired,
        });
      }

      if (validCandidates.length === 0) continue;

      const consistent = selectConsistentGalleryCandidates(validCandidates, 3);
      const consistencyCheck = validateSameVehicleGallery(consistent);
      if (!consistencyCheck.valid) {
        throw new Error(
          `Gallery consistency check failed for ${entry.slug}: ${consistencyCheck.reason}`
        );
      }

      if (!apply) {
        console.log(
          `[DRY-RUN] ${entry.slug}: would apply ${consistent.length} verified photo(s) from ${consistent[0].source} (author: ${consistent[0].author}, license: ${consistent[0].license})`
        );
        continue;
      }

      const dbCar = await prisma.car.findUnique({ where: { slug: entry.slug } });
      if (!dbCar) {
        console.warn(`⚠️ Car slug "${entry.slug}" not found in target DB; skipping.`);
        continue;
      }

      const targetDir = path.join(publicCarsDir, entry.slug);
      await fs.mkdir(targetDir, { recursive: true });

      const stems = ['01-front', '02-side', '04-rear'] as const;
      const rowsToUpsert: Array<{
        carId: string;
        url: string;
        publicId: null;
        altEn: string;
        altAr: string;
        angle: LicensedPhotoCandidate['angle'];
        sortOrder: number;
        isPrimary: boolean;
        isIllustrative: boolean;
        source: LicensedPhotoCandidate['source'];
        author: string;
        license: string;
        sourceUrl: string;
        attributionRequired: boolean;
        blurDataUrl: string;
      }> = [];

      for (let i = 0; i < consistent.length; i++) {
        const photo = consistent[i];
        const stem = stems[i] ?? `0${i + 1}-detail`;
        const staged = stagedByKey.get(`${entry.slug}::${photo.id}`);

        let blurDataUrl: string;
        const localStagedGallery = path.join(stagedDir, entry.slug, `${stem}.webp`);
        const localStagedThumb = path.join(stagedDir, entry.slug, `${stem}-thumb.webp`);
        const hasLocalStaged = await fs
          .access(localStagedGallery)
          .then(() => fs.access(localStagedThumb).then(() => true))
          .catch(() => false);

        if (staged && hasLocalStaged) {
          await fs.copyFile(
            localStagedGallery,
            path.join(targetDir, `${stem}.webp`)
          );
          await fs.copyFile(
            localStagedThumb,
            path.join(targetDir, `${stem}-thumb.webp`)
          );
          blurDataUrl = staged.blurDataUrl;
        } else if (staged) {
          await fs.copyFile(
            staged.stagedGalleryPath,
            path.join(targetDir, `${stem}.webp`)
          );
          await fs.copyFile(
            staged.stagedThumbPath,
            path.join(targetDir, `${stem}-thumb.webp`)
          );
          blurDataUrl = staged.blurDataUrl;
        } else {
          if (photo.source === 'UNSPLASH' && photo.unsplashDownloadLocation) {
            await trackUnsplashDownload(photo.unsplashDownloadLocation);
          }
          const rawBuf = await fetchWithRetry(photo.downloadUrl, 3);
          const processed = await processCarPhotoBuffer(rawBuf, photo.angle);
          await fs.writeFile(
            path.join(targetDir, `${stem}.webp`),
            processed.galleryBuffer
          );
          await fs.writeFile(
            path.join(targetDir, `${stem}-thumb.webp`),
            processed.thumbBuffer
          );
          blurDataUrl = processed.blurDataUrl;
        }

        const alts = buildRealCarImageAlt(dbCar, photo.angle);
        rowsToUpsert.push({
          carId: dbCar.id,
          url: `/images/cars/${entry.slug}/${stem}.webp`,
          publicId: null,
          altEn: alts.altEn,
          altAr: alts.altAr,
          angle: photo.angle,
          sortOrder: i,
          isPrimary: i === 0,
          isIllustrative: false,
          source: photo.source,
          author: photo.author,
          license: photo.license,
          sourceUrl: photo.sourceUrl,
          attributionRequired: photo.attributionRequired,
          blurDataUrl,
        });
      }

      await prisma.$transaction(async (tx) => {
        const urls = rowsToUpsert.map((r) => r.url);
        for (const row of rowsToUpsert) {
          await tx.carImage.upsert({
            where: { carId_url: { carId: row.carId, url: row.url } },
            update: row,
            create: row,
          });
        }
        await tx.carImage.deleteMany({
          where: {
            carId: dbCar.id,
            url: { notIn: urls },
          },
        });
      });

      console.log(`✅ [DB APPLIED] ${entry.slug} (${rowsToUpsert.length} photo(s))`);
    }
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(
    '❌ photos:apply-approved failed:',
    redactApiKeys(err instanceof Error ? err.message : String(err))
  );
  process.exit(1);
});
