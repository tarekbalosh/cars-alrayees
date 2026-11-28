import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { SEED_ALL_CARS, type SeedCarRecord } from '../prisma/data/cars';
import {
  getOfficialApiAvailability,
  redactApiKeys,
  searchWikimediaCommonsForCar,
  type LicensedPhotoCandidate,
} from '../src/lib/licensed-car-photos';

interface CarCandidateManifestEntry {
  slug: string;
  brand: string;
  model: string;
  year: number;
  bodyStyle: string;
  isDemo: boolean;
  status: 'pending_review' | 'approved' | 'keep_illustrative';
  approvedCandidateIds: string[];
  candidates: LicensedPhotoCandidate[];
}

function buildSearchConfigForCar(car: SeedCarRecord): {
  queries: string[];
  modelAliases?: string[];
} {
  const brandModel = `${car.brand} ${car.model}`;
  const queries: string[] = [];
  let modelAliases: string[] | undefined;

  // Specific model queries tuned for Wikimedia Commons naming conventions
  if (car.slug === 'mercedes-c-class-2024') {
    queries.push('Mercedes-Benz W206', 'Mercedes-Benz C 200 W206', 'Mercedes-Benz C 300 W206');
    modelAliases = ['w206', 'c-class', 'c-klasse', 'c 200', 'c 300'];
  } else if (car.slug === 'bmw-3-series-2024') {
    queries.push('BMW G20', 'BMW 320i G20', 'BMW 330i G20');
    modelAliases = ['g20', '3 series', '3er', '320i', '330i', '330e'];
  } else if (car.slug === 'mazda-mx5-2024') {
    queries.push('Mazda MX-5 ND front', 'Mazda Roadster ND');
    modelAliases = ['mx-5', 'roadster'];
  } else if (car.slug === 'mazda-3-2024') {
    queries.push('Mazda3 BP sedan front', 'Mazda3 BP hatchback');
    modelAliases = ['mazda3', 'mazda 3'];
  } else if (car.slug === 'mazda-cx5-2024') {
    queries.push('Mazda CX-5 KF front', 'Mazda CX-5 2022 2023');
  } else if (car.slug === 'honda-crv-2024') {
    queries.push('Honda CR-V sixth generation', 'Honda CR-V 2023 2024');
  } else if (car.slug === 'honda-hrv-2024') {
    queries.push('Honda HR-V third generation', 'Honda HR-V 2022 2023');
  } else if (car.slug === 'honda-civic-2024') {
    queries.push('Honda Civic eleventh generation', 'Honda Civic FE 2022 2023');
  } else if (car.slug === 'honda-city-2024') {
    queries.push('Honda City GN', 'Honda City 2021', 'Honda City 2023', 'Honda City');
    modelAliases = ['city'];
  } else if (car.slug === 'toyota-camry-2024') {
    queries.push('Toyota Camry XV70', 'Toyota Camry 2022 2023 2024');
  } else if (car.slug === 'toyota-vios-2024') {
    queries.push('Toyota Vios AC100', 'Toyota Yaris Ativ AC100', 'Toyota Vios XP150');
    modelAliases = ['vios', 'yaris ativ'];
  } else if (car.slug === 'toyota-corolla-cross-2024') {
    queries.push('Toyota Corolla Cross XG10', 'Toyota Corolla Cross 2022 2023');
  } else if (car.slug === 'toyota-fortuner-2024') {
    queries.push('Toyota Fortuner AN160', 'Toyota Fortuner 2021 2022 2023');
  } else if (car.slug === 'toyota-hilux-2024') {
    queries.push('Toyota Hilux AN120', 'Toyota Hilux Revo 2021 2022 2023');
  } else if (car.slug === 'toyota-alphard-2024') {
    queries.push('Toyota Alphard AH40', 'Toyota Alphard AH30');
  } else if (car.slug === 'toyota-vellfire-2024') {
    queries.push('Toyota Vellfire AH40', 'Toyota Vellfire AH30');
  } else if (car.slug === 'toyota-innova-2024') {
    queries.push('Toyota Innova Zenix', 'Toyota Innova AN140');
  } else if (car.slug === 'toyota-veloz-2024') {
    queries.push('Toyota Veloz W100', 'Toyota Veloz 2022 2023');
  } else if (car.slug === 'perodua-myvi-2024') {
    queries.push('Perodua Myvi M800', 'Perodua Myvi third generation');
  } else if (car.slug === 'perodua-axia-2024') {
    queries.push('Perodua Axia D74A', 'Perodua Axia second generation', 'Perodua Axia');
  } else if (car.slug === 'perodua-bezza-2024') {
    queries.push('Perodua Bezza 2020', 'Perodua Bezza');
  } else if (car.slug === 'perodua-ativa-2024') {
    queries.push('Perodua Ativa', 'Perodua Ativa Malaysia');
    modelAliases = ['ativa'];
  } else if (car.slug === 'perodua-alza-2024') {
    queries.push('Perodua Alza W150', 'Perodua Alza second generation');
  } else if (car.slug === 'proton-saga-2024') {
    queries.push('Proton Saga 2022', 'Proton Saga 2019', 'Proton Saga third generation');
  } else if (car.slug === 'proton-persona-2024') {
    queries.push('Proton Persona BH', 'Proton Persona 2022', 'Proton Persona');
  } else if (car.slug === 'proton-x50-2024') {
    queries.push('Proton X50');
  } else if (car.slug === 'proton-x70-2024') {
    queries.push('Proton X70');
  } else if (car.slug === 'proton-exora-2024') {
    queries.push('Proton Exora');
  } else if (car.slug === 'nissan-almera-2024') {
    queries.push('Nissan Almera N18', 'Nissan Versa N18');
    modelAliases = ['almera', 'versa'];
  } else if (car.slug === 'mitsubishi-xpander-2024') {
    queries.push('Mitsubishi Xpander 2022', 'Mitsubishi Xpander');
  } else if (car.slug === 'ford-ranger-2024') {
    queries.push('Ford Ranger P703', 'Ford Ranger T6.2 2023');
  } else if (car.slug === 'isuzu-d-max-2024') {
    queries.push('Isuzu D-Max RG01', 'Isuzu D-Max third generation');
  } else {
    queries.push(`${brandModel} ${car.year}`, brandModel);
  }

  return { queries, modelAliases };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const apiStatus = getOfficialApiAvailability();
  console.log('=== OFFICIAL MEDIA API AVAILABILITY ===');
  console.log('Wikimedia Commons API : Available (official Action API, no key required)');
  console.log(
    `Pexels API            : ${apiStatus.pexels.available ? 'Configured via PEXELS_API_KEY' : 'Not configured (PEXELS_API_KEY missing in env)'}`
  );
  console.log(
    `Unsplash API          : ${apiStatus.unsplash.available ? 'Configured via UNSPLASH_ACCESS_KEY' : 'Not configured (UNSPLASH_ACCESS_KEY missing in env)'}`
  );
  console.log(
    `Pixabay API           : ${apiStatus.pixabay.available ? 'Configured via PIXABAY_API_KEY' : 'Not configured (PIXABAY_API_KEY missing in env)'}`
  );
  console.log('');

  const slugArg = process.argv.find((a) => a.startsWith('--slug='));
  const slugFilter = slugArg?.slice('--slug='.length).trim();

  const targetCars = slugFilter
    ? SEED_ALL_CARS.filter((c) => c.slug === slugFilter)
    : [...SEED_ALL_CARS];

  const entries: CarCandidateManifestEntry[] = [];

  for (const car of targetCars) {
    const { queries, modelAliases } = buildSearchConfigForCar(car);
    try {
      const candidates = await searchWikimediaCommonsForCar({
        carSlug: car.slug,
        brand: car.brand,
        model: car.model,
        year: car.year,
        searchQueries: queries,
        modelAliases,
        limitPerQuery: 10,
      });

      const topCandidates = candidates.slice(0, 3);
      entries.push({
        slug: car.slug,
        brand: car.brand,
        model: car.model,
        year: car.year,
        bodyStyle: car.bodyStyle,
        isDemo: car.isDemo,
        status: topCandidates.length > 0 ? 'pending_review' : 'keep_illustrative',
        approvedCandidateIds: [],
        candidates: topCandidates,
      });

      console.log(
        `[${topCandidates.length > 0 ? 'FOUND' : 'NONE '}] ${car.slug.padEnd(28)} -> ${topCandidates.length} verified candidate(s)`
      );
    } catch (error) {
      const safeMsg = redactApiKeys(
        error instanceof Error ? error.message : String(error)
      );
      console.error(`[ERROR] ${car.slug}: ${safeMsg}`);
      entries.push({
        slug: car.slug,
        brand: car.brand,
        model: car.model,
        year: car.year,
        bodyStyle: car.bodyStyle,
        isDemo: car.isDemo,
        status: 'keep_illustrative',
        approvedCandidateIds: [],
        candidates: [],
      });
    }

    // Respect Wikimedia Commons API etiquette with gentle sequential throttling
    await sleep(250);
  }

  const outDir = path.join(process.cwd(), 'data');
  await fs.mkdir(outDir, { recursive: true });
  const manifestPath = path.join(outDir, 'car-photo-candidates.json');
  await fs.writeFile(
    manifestPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        note: 'Manual review required before approval. Set status="approved" and list approvedCandidateIds, then run npm run photos:apply-approved on your Neon staging branch first.',
        apiAvailability: apiStatus,
        cars: entries,
      },
      null,
      2
    )
  );

  const foundCount = entries.filter((e) => e.candidates.length > 0).length;
  const noneCount = entries.length - foundCount;
  console.log('');
  console.log(
    `✅ Saved candidate manifest to ${manifestPath} (${foundCount} cars with candidates, ${noneCount} cars without exact Commons matches).`
  );
}

main().catch((err) => {
  console.error(
    '❌ photos:search failed:',
    redactApiKeys(err instanceof Error ? err.message : String(err))
  );
  process.exit(1);
});
