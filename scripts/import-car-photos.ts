import 'dotenv/config';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import cloudinary from '../src/lib/cloudinary';
import { parseCarImageSource } from '../src/lib/car-images';
import type { CarImageSource } from '../src/core/domain';
import {
  formatImportReport,
  runCarPhotoImport,
  type CloudinaryPhotoUploader,
  type ImportDbUpsertImageInput,
  type PhotoImportDbClient,
} from '../src/lib/car-photo-import';

interface CliArgs {
  apply: boolean;
  source: CarImageSource;
  license: string | null;
  storage: 'local' | 'cloudinary' | 'auto';
  slugFilter?: string;
  incomingDir: string;
  databaseUrl?: string;
  allowMainDb: boolean;
}

function parseCliArgs(argv: string[]): CliArgs {
  let apply = false;
  let source: CarImageSource = 'OWN';
  let license: string | null = null;
  let storage: 'local' | 'cloudinary' | 'auto' = 'auto';
  let slugFilter: string | undefined;
  let incomingDir = path.join(process.cwd(), 'incoming-car-photos');
  let databaseUrl: string | undefined;
  let allowMainDb = false;

  for (const arg of argv) {
    if (arg === '--apply' || arg === '--confirm') {
      apply = true;
    } else if (arg === '--allow-main-db') {
      allowMainDb = true;
    } else if (arg === '--no-cloudinary') {
      storage = 'local';
    } else if (arg === '--cloudinary') {
      storage = 'cloudinary';
    } else if (arg.startsWith('--source=')) {
      const parsed = parseCarImageSource(arg.slice('--source='.length));
      if (!parsed) {
        throw new Error(
          `Invalid --source value "${arg}". Allowed: own, licensed, ai-generated.`
        );
      }
      source = parsed;
    } else if (arg.startsWith('--license=')) {
      license = arg.slice('--license='.length).trim() || null;
    } else if (arg.startsWith('--storage=')) {
      const val = arg.slice('--storage='.length).trim().toLowerCase();
      if (val !== 'local' && val !== 'cloudinary' && val !== 'auto') {
        throw new Error(
          `Invalid --storage value "${val}". Allowed: local, cloudinary, auto.`
        );
      }
      storage = val;
    } else if (arg.startsWith('--slug=')) {
      slugFilter = arg.slice('--slug='.length).trim() || undefined;
    } else if (arg.startsWith('--incoming=')) {
      incomingDir = path.resolve(arg.slice('--incoming='.length).trim());
    } else if (arg.startsWith('--database-url=')) {
      databaseUrl = arg.slice('--database-url='.length).trim() || undefined;
    } else if (arg === '--help' || arg === '-h') {
      console.log(`Usage: npm run photos:import -- [options]

Options:
  --apply, --confirm            Execute changes (default is dry-run report only)
  --source=own|licensed|ai-generated
                                Image provenance stored in car_images.source (default: own)
  --license="<text>"            Optional license attribution/reference
  --storage=local|cloudinary|auto
                                Where to host gallery URLs (always writes local WebP + thumb; default: auto)
  --no-cloudinary               Shorthand for --storage=local
  --slug=<car-slug>             Restrict scan/import to a single vehicle slug
  --incoming=<path>             Custom incoming photos directory (default: ./incoming-car-photos)
  --database-url=<url>          Explicit PostgreSQL connection URL (or set STAGING_DATABASE_URL)
  --allow-main-db               Required confirmation flag when applying directly to DATABASE_URL
`);
      process.exit(0);
    } else {
      throw new Error(`Unknown CLI argument: ${arg}. Run with --help for options.`);
    }
  }

  return {
    apply,
    source,
    license,
    storage,
    slugFilter,
    incomingDir,
    databaseUrl,
    allowMainDb,
  };
}

function hasCloudinaryCredentials(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function createCloudinaryUploader(): CloudinaryPhotoUploader | null {
  if (!hasCloudinaryCredentials()) return null;

  return {
    async uploadCarPhoto({ slug, stem, buffer }) {
      const result = await new Promise<{ secure_url: string; public_id: string }>(
        (resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: `cars/${slug}`,
              public_id: stem,
              format: 'webp',
              resource_type: 'image',
              overwrite: true,
              invalidate: true,
            },
            (error, uploadResult) => {
              if (error || !uploadResult) {
                reject(error ?? new Error('Cloudinary upload failed'));
              } else {
                resolve({
                  secure_url: uploadResult.secure_url,
                  public_id: uploadResult.public_id,
                });
              }
            }
          );
          stream.end(buffer);
        }
      );

      return {
        url: result.secure_url,
        publicId: result.public_id,
      };
    },
  };
}

function createPrismaPhotoImportDb(prisma: PrismaClient): PhotoImportDbClient {
  return {
    async listCars() {
      const cars = await prisma.car.findMany({
        select: {
          id: true,
          slug: true,
          brand: true,
          model: true,
          year: true,
          images: {
            select: {
              id: true,
              url: true,
              isIllustrative: true,
            },
          },
        },
        orderBy: { slug: 'asc' },
      });
      return cars;
    },

    async syncCarRealImages(
      carId: string,
      images: readonly ImportDbUpsertImageInput[]
    ) {
      return prisma.$transaction(async (tx) => {
        for (const img of images) {
          await tx.carImage.upsert({
            where: {
              carId_url: {
                carId: img.carId,
                url: img.url,
              },
            },
            update: {
              publicId: img.publicId,
              altEn: img.altEn,
              altAr: img.altAr,
              angle: img.angle,
              sortOrder: img.sortOrder,
              isPrimary: img.isPrimary,
              isIllustrative: img.isIllustrative,
              source: img.source,
              license: img.license,
              blurDataUrl: img.blurDataUrl,
            },
            create: {
              carId: img.carId,
              url: img.url,
              publicId: img.publicId,
              altEn: img.altEn,
              altAr: img.altAr,
              angle: img.angle,
              sortOrder: img.sortOrder,
              isPrimary: img.isPrimary,
              isIllustrative: img.isIllustrative,
              source: img.source,
              license: img.license,
              blurDataUrl: img.blurDataUrl,
            },
          });
        }

        const importedUrls = images.map((img) => img.url);
        const removed = await tx.carImage.deleteMany({
          where: {
            carId,
            isIllustrative: true,
            url: { notIn: importedUrls },
          },
        });

        return {
          upsertedCount: images.length,
          removedIllustrativeCount: removed.count,
        };
      });
    },
  };
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));

  const usingExplicitStaging = Boolean(
    args.databaseUrl || process.env.STAGING_DATABASE_URL
  );
  const connectionString =
    args.databaseUrl ||
    process.env.STAGING_DATABASE_URL ||
    process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      'Missing database URL. Provide STAGING_DATABASE_URL, --database-url=..., or DATABASE_URL.'
    );
  }

  let dbHost = 'unknown';
  try {
    dbHost = new URL(connectionString).hostname;
  } catch {
    // ignore URL parse error
  }

  if (args.apply && !usingExplicitStaging && !args.allowMainDb) {
    throw new Error(
      `Refusing to apply changes directly to main DATABASE_URL (${dbHost}) without explicit confirmation.\n` +
        `1. Run on your Neon staging branch first using STAGING_DATABASE_URL="..." npm run photos:import -- --apply\n` +
        `2. Once verified, pass --allow-main-db to apply to the main database.`
    );
  }

  console.log(
    `🔌 Target DB: ${dbHost} (${usingExplicitStaging ? 'staging/explicit' : 'DATABASE_URL'})`
  );

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const db = createPrismaPhotoImportDb(prisma);
    const cloudinaryUploader =
      args.storage === 'local' ? null : createCloudinaryUploader();

    const report = await runCarPhotoImport({
      incomingDir: args.incomingDir,
      publicCarsDir: path.join(process.cwd(), 'public', 'images', 'cars'),
      db,
      apply: args.apply,
      source: args.source,
      license: args.license,
      storage: args.storage,
      slugFilter: args.slugFilter,
      cloudinaryUploader,
    });

    console.log(formatImportReport(report));
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(
    '❌ photos:import failed:',
    error instanceof Error ? error.message : error
  );
  process.exit(1);
});
