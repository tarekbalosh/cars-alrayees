import fs from 'node:fs/promises';
import path from 'node:path';
import type { CarImageAngle, CarImageSource } from '@/core/domain';
import {
  IMPORT_MAX_ASPECT_RATIO,
  IMPORT_MIN_ASPECT_RATIO,
  IMPORT_MIN_HEIGHT,
  IMPORT_MIN_WIDTH,
} from './car-photo-import';

export type OfficialExternalPhotoSource =
  | 'WIKIMEDIA'
  | 'PEXELS'
  | 'UNSPLASH'
  | 'PIXABAY';

export const WIKIMEDIA_USER_AGENT =
  'AlRayeesAutocareCatalog/1.0 (https://www.alrayeesautocare.com; info@alrayeesautocare.com)';

export interface LicenseValidationResult {
  valid: boolean;
  normalizedLicense: string | null;
  attributionRequired: boolean;
  reason?: string;
}

export interface LicensedPhotoCandidate {
  id: string;
  carSlug: string;
  source: OfficialExternalPhotoSource;
  matchType: 'exact_model' | 'representative_body';
  angle: CarImageAngle;
  title: string;
  description: string;
  categories: string[];
  author: string;
  license: string;
  licenseUrl: string | null;
  attributionRequired: boolean;
  sourceUrl: string;
  downloadUrl: string;
  previewUrl: string;
  width: number;
  height: number;
  dateTaken?: string | null;
  /**
   * Series key identifying photos from the same photographer & vehicle shoot/category.
   * Only photos sharing the exact same carSlug + author + seriesKey may appear together in one gallery.
   */
  seriesKey: string;
  /** Official Unsplash download_location endpoint required by Unsplash API guidelines */
  unsplashDownloadLocation?: string | null;
  reviewNotes: string[];
}

export interface CandidateValidationResult {
  valid: boolean;
  errors: string[];
  normalizedLicense?: string;
  attributionRequired?: boolean;
}

export interface GalleryConsistencyResult {
  valid: boolean;
  reason?: string;
}

export interface OfficialApiAvailability {
  wikimedia: { available: true; requiresKey: false };
  pexels: { available: boolean; envVar: 'PEXELS_API_KEY' };
  unsplash: { available: boolean; envVar: 'UNSPLASH_ACCESS_KEY' };
  pixabay: { available: boolean; envVar: 'PIXABAY_API_KEY' };
}

const ALLOWED_SOURCE_HOSTS: Record<OfficialExternalPhotoSource, readonly string[]> = {
  WIKIMEDIA: ['commons.wikimedia.org', 'upload.wikimedia.org'],
  PEXELS: ['www.pexels.com', 'pexels.com', 'images.pexels.com'],
  UNSPLASH: ['unsplash.com', 'www.unsplash.com', 'images.unsplash.com', 'api.unsplash.com'],
  PIXABAY: ['pixabay.com', 'www.pixabay.com', 'cdn.pixabay.com'],
};

const FORBIDDEN_LICENSE_PATTERNS: readonly RegExp[] = [
  /\bnc\b/i,
  /non[- ]?commercial/i,
  /\bnd\b/i,
  /no[- ]?deriv/i,
  /all\s+rights\s+reserved/i,
  /fair\s*use/i,
  /editorial\s*(use\s*)?only/i,
  /copyrighted/i,
  /\bproprietary\b/i,
];

/**
 * Validates that a license strictly allows commercial use and derivatives:
 * - Wikimedia Commons: ONLY CC0, Public Domain (PD), CC BY, and CC BY-SA.
 * - Pexels / Unsplash / Pixabay: ONLY their respective official commercial licenses.
 * - Strictly rejects any NC (NonCommercial), ND (NoDerivs), Fair Use, All Rights Reserved,
 *   GFDL-only, or unclear/missing license string.
 */
export function validateCommercialLicense(
  rawLicense: string | null | undefined,
  source: OfficialExternalPhotoSource | CarImageSource = 'WIKIMEDIA'
): LicenseValidationResult {
  if (!rawLicense || typeof rawLicense !== 'string') {
    return {
      valid: false,
      normalizedLicense: null,
      attributionRequired: true,
      reason: 'Missing license information.',
    };
  }

  const trimmed = rawLicense.replace(/\s+/g, ' ').trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedLicense: null,
      attributionRequired: true,
      reason: 'Empty license string.',
    };
  }

  for (const pattern of FORBIDDEN_LICENSE_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        valid: false,
        normalizedLicense: null,
        attributionRequired: true,
        reason: `Forbidden or non-commercial/no-derivatives license "${trimmed}".`,
      };
    }
  }

  // CC0 (Zero / Public Domain Dedication)
  if (/^cc[\s-]?0(\b|\s|$)/i.test(trimmed) || /\bcc0\s*1\.0\b/i.test(trimmed)) {
    return {
      valid: true,
      normalizedLicense: 'CC0 1.0',
      attributionRequired: false,
    };
  }

  // Public Domain
  if (
    /^public\s+domain\b/i.test(trimmed) ||
    /^pd(?:-[a-z0-9-]+)?$/i.test(trimmed)
  ) {
    return {
      valid: true,
      normalizedLicense: 'Public Domain',
      attributionRequired: false,
    };
  }

  // CC BY-SA (must NOT contain NC or ND — already rejected above)
  const ccBySaMatch = trimmed.match(/\bcc[\s-]*by[\s-]*sa(?:[\s-]+(\d\.\d))?\b/i);
  if (ccBySaMatch) {
    const version = ccBySaMatch[1] ?? '';
    return {
      valid: true,
      normalizedLicense: version ? `CC BY-SA ${version}` : 'CC BY-SA',
      attributionRequired: true,
    };
  }

  // CC BY (must NOT contain NC, ND, or SA)
  const ccByMatch = trimmed.match(/\bcc[\s-]*by(?:[\s-]+(\d\.\d))?\b/i);
  if (ccByMatch) {
    const version = ccByMatch[1] ?? '';
    return {
      valid: true,
      normalizedLicense: version ? `CC BY ${version}` : 'CC BY',
      attributionRequired: true,
    };
  }

  // Official stock API platform licenses (accepted ONLY when paired with that official source)
  if (source === 'PEXELS' && /^pexels(\s+license)?$/i.test(trimmed)) {
    return {
      valid: true,
      normalizedLicense: 'Pexels License',
      attributionRequired: false,
    };
  }

  if (source === 'UNSPLASH' && /^unsplash(\s+license)?$/i.test(trimmed)) {
    return {
      valid: true,
      normalizedLicense: 'Unsplash License',
      attributionRequired: true,
    };
  }

  if (
    source === 'PIXABAY' &&
    /^pixabay(\s+content)?(\s+license)?$/i.test(trimmed)
  ) {
    return {
      valid: true,
      normalizedLicense: 'Pixabay Content License',
      attributionRequired: false,
    };
  }

  return {
    valid: false,
    normalizedLicense: null,
    attributionRequired: true,
    reason: `Unclear or unsupported license "${trimmed}" for source ${source}. Only CC0, Public Domain, CC BY, CC BY-SA (or official Pexels/Unsplash/Pixabay API licenses) are permitted.`,
  };
}

function isAllowedHostForSource(
  urlString: string,
  source: OfficialExternalPhotoSource
): boolean {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_SOURCE_HOSTS[source].includes(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

/**
 * Validates that a candidate photo meets every legal, attribution, and technical rule:
 * - Official allowed source & host
 * - Non-empty author
 * - Approved commercial license (no NC/ND/unclear)
 * - Valid HTTPS source URL & download URL
 * - Minimum dimensions 1200×800 and landscape aspect ratio 1.25–2.05
 */
export function validateLicensedPhotoCandidate(
  candidate: Partial<LicensedPhotoCandidate>
): CandidateValidationResult {
  const errors: string[] = [];

  const source = candidate.source;
  if (
    !source ||
    !['WIKIMEDIA', 'PEXELS', 'UNSPLASH', 'PIXABAY'].includes(source)
  ) {
    errors.push('Source must be one of WIKIMEDIA, PEXELS, UNSPLASH, or PIXABAY.');
  }

  const author = candidate.author?.trim() ?? '';
  if (author.length < 2) {
    errors.push('Author/photographer attribution metadata is required.');
  }

  const licenseCheck = validateCommercialLicense(candidate.license, source ?? 'WIKIMEDIA');
  if (!licenseCheck.valid) {
    errors.push(licenseCheck.reason ?? 'Invalid or non-commercial license.');
  }

  if (!candidate.sourceUrl || !source || !isAllowedHostForSource(candidate.sourceUrl, source)) {
    errors.push('Valid official HTTPS sourceUrl is required.');
  }

  if (!candidate.downloadUrl || !source || !isAllowedHostForSource(candidate.downloadUrl, source)) {
    errors.push('Valid official HTTPS downloadUrl is required.');
  }

  const width = candidate.width ?? 0;
  const height = candidate.height ?? 0;
  if (width < IMPORT_MIN_WIDTH || height < IMPORT_MIN_HEIGHT) {
    errors.push(
      `Dimensions (${width}×${height}) are below minimum ${IMPORT_MIN_WIDTH}×${IMPORT_MIN_HEIGHT}.`
    );
  } else {
    const ratio = width / height;
    if (ratio < IMPORT_MIN_ASPECT_RATIO || ratio > IMPORT_MAX_ASPECT_RATIO) {
      errors.push(
        `Aspect ratio (${ratio.toFixed(2)}:1) is outside landscape range (${IMPORT_MIN_ASPECT_RATIO}:1–${IMPORT_MAX_ASPECT_RATIO}:1).`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    normalizedLicense: licenseCheck.normalizedLicense ?? undefined,
    attributionRequired: licenseCheck.attributionRequired,
  };
}

/**
 * Enforces vehicle consistency inside a single car's gallery:
 * - Never mixes photos belonging to different cars (`carSlug`).
 * - Allows >1 photo in a gallery ONLY when all photos come from the same source,
 *   same photographer (`author`), and same vehicle shoot/series (`seriesKey`).
 */
export function validateSameVehicleGallery(
  photos: readonly Pick<
    LicensedPhotoCandidate,
    'carSlug' | 'source' | 'author' | 'seriesKey'
  >[]
): GalleryConsistencyResult {
  if (photos.length <= 1) {
    return { valid: true };
  }

  const first = photos[0];
  const baseAuthor = first.author.trim().toLowerCase();
  const baseSeries = first.seriesKey.trim().toLowerCase();

  if (!baseSeries) {
    return {
      valid: false,
      reason: 'Multiple photos require a verified shared seriesKey; otherwise use 1 photo only.',
    };
  }

  for (let i = 1; i < photos.length; i++) {
    const p = photos[i];
    if (p.carSlug !== first.carSlug) {
      return {
        valid: false,
        reason: `Cannot mix photos from different cars ("${first.carSlug}" vs "${p.carSlug}").`,
      };
    }
    if (p.source !== first.source) {
      return {
        valid: false,
        reason: `Cannot mix photos from different sources ("${first.source}" vs "${p.source}") in one gallery.`,
      };
    }
    if (p.author.trim().toLowerCase() !== baseAuthor) {
      return {
        valid: false,
        reason: `Cannot mix photos from different photographers ("${first.author}" vs "${p.author}") in one gallery — keep 1 verified photo instead.`,
      };
    }
    if (p.seriesKey.trim().toLowerCase() !== baseSeries) {
      return {
        valid: false,
        reason: `Cannot mix photos from different vehicle shoots/series ("${first.seriesKey}" vs "${p.seriesKey}") — keep 1 verified photo instead.`,
      };
    }
  }

  return { valid: true };
}

/**
 * Given a prioritized list of validated candidates for one car, returns either:
 * - Multiple photos ONLY if they belong to the exact same photographer & vehicle seriesKey, OR
 * - A single best verified photo (never mixing different vehicles).
 */
export function selectConsistentGalleryCandidates(
  candidates: readonly LicensedPhotoCandidate[],
  maxPhotos = 3
): LicensedPhotoCandidate[] {
  if (candidates.length === 0) return [];
  const lead = candidates[0];
  const sameSeries = candidates.filter(
    (c) =>
      c.carSlug === lead.carSlug &&
      c.source === lead.source &&
      c.author.trim().toLowerCase() === lead.author.trim().toLowerCase() &&
      c.seriesKey.trim().toLowerCase() === lead.seriesKey.trim().toLowerCase() &&
      c.seriesKey.trim().length > 0
  );

  if (sameSeries.length > 1) {
    return sameSeries.slice(0, maxPhotos);
  }
  return [lead];
}

/**
 * Checks which official external photo APIs are available without ever exposing key values.
 */
export function getOfficialApiAvailability(
  env: Record<string, string | undefined> = process.env
): OfficialApiAvailability {
  return {
    wikimedia: { available: true, requiresKey: false },
    pexels: {
      available: Boolean(env.PEXELS_API_KEY?.trim()),
      envVar: 'PEXELS_API_KEY',
    },
    unsplash: {
      available: Boolean(env.UNSPLASH_ACCESS_KEY?.trim()),
      envVar: 'UNSPLASH_ACCESS_KEY',
    },
    pixabay: {
      available: Boolean(env.PIXABAY_API_KEY?.trim()),
      envVar: 'PIXABAY_API_KEY',
    },
  };
}

/**
 * Redacts all official API keys from any log message, URL, or error text so
 * secret keys are NEVER printed to console or written to files.
 */
export function redactApiKeys(
  input: string,
  env: Record<string, string | undefined> = process.env
): string {
  let output = input;
  const secretKeys = [
    env.PEXELS_API_KEY,
    env.PIXABAY_API_KEY,
    env.UNSPLASH_ACCESS_KEY,
    env.CLOUDINARY_API_SECRET,
    env.DATABASE_URL,
    env.STAGING_DATABASE_URL,
  ].filter((v): v is string => Boolean(v && v.trim().length >= 6));

  for (const secret of secretKeys) {
    output = output.split(secret).join('[REDACTED]');
  }

  // Also scrub common query-string & header token shapes
  output = output
    .replace(/([?&](?:key|api_key|client_id|access_key)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(Authorization:\s*(?:Client-ID|Bearer)\s+)[^\s,]+/gi, '$1[REDACTED]');

  return output;
}

export function stripHtml(raw: string | undefined | null): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildWikimediaSeriesKey(
  author: string,
  dateTaken: string | null | undefined,
  categories: readonly string[]
): string {
  const cleanAuthor = author.trim().toLowerCase().replace(/\s+/g, '_');
  const day = (dateTaken ?? '').match(/\d{4}[-:]\d{2}[-:]\d{2}/)?.[0]?.replace(/:/g, '-') ?? 'nodate';
  const vehicleCat =
    categories
      .map((c) => c.replace(/^Category:/i, '').trim().toLowerCase())
      .find((c) => !/^(cc-|pd-|self-published|files |images |photos |wikipedia|wikimedia|taken )/.test(c)) ??
    'uncategorized';
  return `${cleanAuthor}::${day}::${vehicleCat}`;
}

const EXCLUDED_CONTENT_PATTERN =
  /\b(logo|emblem|badge|wordmark|brochure|diagram|blueprint|interior|dashboard|cockpit|steering|engine\s*bay|crash|accident|wreck|damaged|police|patrol|ambulance|fire\s*truck|taxi|grab|cab|toy|diecast|scale\s*model|hot\s*wheels|miniature|lego|render|cgi|drawing|sketch|illustration|poster|advertisement|selfie|portrait|driver\s*posing)\b/i;

const REVIEW_FLAG_PATTERNS: readonly { pattern: RegExp; note: string }[] = [
  {
    pattern: /\b(motor\s*show|auto\s*show|autosalon|exhibition|expo|salon|booth)\b/i,
    note: 'Motor show / exhibition setting — check manually for people/crowd faces in background.',
  },
  {
    pattern: /\b(rear|back|tail)\b/i,
    note: 'Rear angle — verify rear license plate is absent or blurred before publishing.',
  },
  {
    pattern: /\b(parking|street|road|highway|traffic|parked)\b/i,
    note: 'Street/parking shot — verify license plates and bystander faces before publishing.',
  },
];

interface WikimediaPageResult {
  pageid: number;
  title: string;
  imageinfo?: Array<{
    url?: string;
    descriptionurl?: string;
    thumburl?: string;
    width?: number;
    height?: number;
    mime?: string;
    extmetadata?: Record<string, { value?: string }>;
  }>;
  categories?: Array<{ title: string }>;
}

export interface WikimediaSearchParams {
  carSlug: string;
  brand: string;
  model: string;
  year: number;
  searchQueries: string[];
  /** Optional alternate official chassis/model codes accepted in description/categories (e.g. "w206", "g20") */
  modelAliases?: string[];
  matchType?: 'exact_model' | 'representative_body';
  limitPerQuery?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Queries the official Wikimedia Commons MediaWiki Action API (`commons.wikimedia.org/w/api.php`)
 * with proper User-Agent header, inspecting `extmetadata` (LicenseShortName, Artist,
 * ImageDescription, Categories, DateTimeOriginal) and filtering strictly by:
 * - Allowed commercial licenses (CC0, PD, CC BY, CC BY-SA — ZERO NC/ND)
 * - Minimum resolution >= 1200×800 and landscape aspect ratio
 * - Verified brand/model presence in title + description + categories
 * - Exclusion of logos, diagrams, interiors, crashes, police/taxi, toy/scale models
 */
export async function searchWikimediaCommonsForCar(
  params: WikimediaSearchParams
): Promise<LicensedPhotoCandidate[]> {
  const fetchFn = params.fetchImpl ?? fetch;
  const limit = params.limitPerQuery ?? 12;
  const matchType = params.matchType ?? 'exact_model';
  const seenPageIds = new Set<number>();
  const results: LicensedPhotoCandidate[] = [];

  const brandLower = params.brand.toLowerCase().replace(/-benz$/i, '');
  const modelTokens = params.model
    .toLowerCase()
    .split(/[\s-]+/)
    .filter((t) => t.length >= 2 || /^\d$/.test(t));

  for (const query of params.searchQueries) {
    const apiUrl = new URL('https://commons.wikimedia.org/w/api.php');
    apiUrl.searchParams.set('action', 'query');
    apiUrl.searchParams.set('format', 'json');
    apiUrl.searchParams.set('generator', 'search');
    apiUrl.searchParams.set('gsrnamespace', '6'); // File: namespace
    apiUrl.searchParams.set('gsrlimit', String(limit));
    apiUrl.searchParams.set('gsrsearch', `filetype:bitmap ${query}`);
    apiUrl.searchParams.set('prop', 'imageinfo|categories');
    apiUrl.searchParams.set('cllimit', '20');
    apiUrl.searchParams.set('iiprop', 'url|size|mime|extmetadata');
    apiUrl.searchParams.set('iiurlwidth', '800');

    const res = await fetchFn(apiUrl.toString(), {
      headers: {
        'User-Agent': WIKIMEDIA_USER_AGENT,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      throw new Error(
        `Wikimedia Commons API returned HTTP ${res.status} for query "${query}".`
      );
    }

    const payload = (await res.json()) as {
      query?: { pages?: Record<string, WikimediaPageResult> };
    };
    const pages = Object.values(payload.query?.pages ?? {});

    for (const page of pages) {
      if (seenPageIds.has(page.pageid)) continue;
      seenPageIds.add(page.pageid);

      const info = page.imageinfo?.[0];
      if (!info?.url || !info.descriptionurl) continue;
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(info.mime ?? '')) {
        continue;
      }

      const width = info.width ?? 0;
      const height = info.height ?? 0;
      if (width < IMPORT_MIN_WIDTH || height < IMPORT_MIN_HEIGHT) continue;

      const ratio = width / height;
      if (ratio < IMPORT_MIN_ASPECT_RATIO || ratio > IMPORT_MAX_ASPECT_RATIO) {
        continue;
      }

      const meta = info.extmetadata ?? {};
      const licenseShort = stripHtml(meta.LicenseShortName?.value);
      const licenseCheck = validateCommercialLicense(licenseShort, 'WIKIMEDIA');
      if (!licenseCheck.valid || !licenseCheck.normalizedLicense) continue;

      const author = stripHtml(meta.Artist?.value) || stripHtml(meta.Credit?.value);
      if (!author || author.length < 2) continue;

      const description =
        stripHtml(meta.ImageDescription?.value) ||
        stripHtml(meta.ObjectName?.value) ||
        page.title.replace(/^File:/i, '');
      const categories = (page.categories ?? [])
        .map((c) => c.title.replace(/^Category:/i, '').trim())
        .filter(Boolean);

      const combinedText = `${page.title} ${description} ${categories.join(' ')}`;

      // Exclude non-vehicle / logos / interiors / crashes / taxis / scale models
      if (EXCLUDED_CONTENT_PATTERN.test(combinedText)) continue;

      // Evidence check: do not rely on filename alone; require brand + model (or verified chassis alias) in description/categories
      if (matchType === 'exact_model') {
        const evidenceText = `${description} ${categories.join(' ')}`.toLowerCase();
        const hasBrand = evidenceText.includes(brandLower);
        const hasExactModel = modelTokens.every((tok) => evidenceText.includes(tok));
        const hasAlias = (params.modelAliases ?? []).some((alias) =>
          evidenceText.includes(alias.toLowerCase())
        );
        if (!hasBrand || (!hasExactModel && !hasAlias)) continue;
      }

      const dateTaken = stripHtml(meta.DateTimeOriginal?.value) || null;
      const reviewNotes: string[] = [];
      for (const flag of REVIEW_FLAG_PATTERNS) {
        if (flag.pattern.test(combinedText)) {
          reviewNotes.push(flag.note);
        }
      }
      if (reviewNotes.length === 0) {
        reviewNotes.push(
          'Verify manually before approval: confirm exact model/trim, no readable license plate, no identifiable faces, no watermark.'
        );
      }

      const angle: CarImageAngle = /\b(rear|back)\b/i.test(combinedText)
        ? 'REAR'
        : /\b(side|profile)\b/i.test(combinedText)
          ? 'SIDE'
          : 'FRONT';

      const candidate: LicensedPhotoCandidate = {
        id: `wikimedia-${page.pageid}`,
        carSlug: params.carSlug,
        source: 'WIKIMEDIA',
        matchType,
        angle,
        title: page.title.replace(/^File:/i, ''),
        description: description.slice(0, 260),
        categories: categories.slice(0, 8),
        author: author.slice(0, 140),
        license: licenseCheck.normalizedLicense,
        licenseUrl: stripHtml(meta.LicenseUrl?.value) || null,
        attributionRequired: licenseCheck.attributionRequired,
        sourceUrl: info.descriptionurl,
        downloadUrl: info.url,
        previewUrl: info.thumburl ?? info.url,
        width,
        height,
        dateTaken,
        seriesKey: buildWikimediaSeriesKey(author, dateTaken, categories),
        reviewNotes,
      };

      const validation = validateLicensedPhotoCandidate(candidate);
      if (validation.valid) {
        results.push(candidate);
      }
    }
  }

  // Prefer crisp front/3-4 exterior shots with higher resolution and newer date
  return results.sort((a, b) => {
    const aFront = a.angle === 'FRONT' ? 1 : 0;
    const bFront = b.angle === 'FRONT' ? 1 : 0;
    if (aFront !== bFront) return bFront - aFront;
    const aNearYear =
      a.title.includes(String(params.year)) ||
      a.description.includes(String(params.year)) ||
      a.title.includes(String(params.year - 1))
        ? 1
        : 0;
    const bNearYear =
      b.title.includes(String(params.year)) ||
      b.description.includes(String(params.year)) ||
      b.title.includes(String(params.year - 1))
        ? 1
        : 0;
    if (aNearYear !== bNearYear) return bNearYear - aNearYear;
    return b.width * b.height - a.width * a.height;
  });
}

/**
 * Official Unsplash API download-tracking ping required by Unsplash API Guidelines
 * whenever an approved Unsplash photo is selected/downloaded for display.
 */
export async function trackUnsplashDownload(
  downloadLocationUrl: string,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const accessKey = env.UNSPLASH_ACCESS_KEY?.trim();
  if (!accessKey) {
    throw new Error('UNSPLASH_ACCESS_KEY environment variable is required to track Unsplash downloads.');
  }
  const parsed = new URL(downloadLocationUrl);
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'api.unsplash.com') {
    throw new Error('Invalid Unsplash download_location endpoint.');
  }

  const res = await fetchImpl(downloadLocationUrl, {
    headers: {
      Authorization: `Client-ID ${accessKey}`,
      'Accept-Version': 'v1',
    },
  });

  if (!res.ok) {
    throw new Error(
      redactApiKeys(
        `Unsplash download tracking failed with HTTP ${res.status}.`,
        env
      )
    );
  }
}

/**
 * Official Pexels API search adapter (reads PEXELS_API_KEY strictly from env).
 */
export async function searchPexelsOfficial(
  query: string,
  carSlug: string,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<LicensedPhotoCandidate[]> {
  const apiKey = env.PEXELS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('PEXELS_API_KEY is not configured in environment variables.');
  }

  const url = new URL('https://api.pexels.com/v1/search');
  url.searchParams.set('query', query);
  url.searchParams.set('orientation', 'landscape');
  url.searchParams.set('per_page', '10');

  const res = await fetchImpl(url.toString(), {
    headers: { Authorization: apiKey },
  });
  if (!res.ok) {
    throw new Error(redactApiKeys(`Pexels API returned HTTP ${res.status}.`, env));
  }

  const data = (await res.json()) as {
    photos?: Array<{
      id: number;
      width: number;
      height: number;
      url: string;
      photographer: string;
      alt?: string;
      src?: { original?: string; large2x?: string; medium?: string };
    }>;
  };

  return (data.photos ?? [])
    .map((p): LicensedPhotoCandidate => ({
      id: `pexels-${p.id}`,
      carSlug,
      source: 'PEXELS',
      matchType: 'representative_body',
      angle: 'FRONT',
      title: p.alt || `Pexels Photo ${p.id}`,
      description: p.alt || `Pexels Photo ${p.id}`,
      categories: ['pexels'],
      author: p.photographer,
      license: 'Pexels License',
      licenseUrl: 'https://www.pexels.com/license/',
      attributionRequired: false,
      sourceUrl: p.url,
      downloadUrl: p.src?.large2x || p.src?.original || '',
      previewUrl: p.src?.medium || p.src?.large2x || '',
      width: p.width,
      height: p.height,
      seriesKey: `pexels::${p.photographer.toLowerCase()}::${p.id}`,
      reviewNotes: ['Verify exact vehicle model, plates, and faces before approval.'],
    }))
    .filter((c) => validateLicensedPhotoCandidate(c).valid);
}

/**
 * Official Unsplash API search adapter (reads UNSPLASH_ACCESS_KEY strictly from env).
 */
export async function searchUnsplashOfficial(
  query: string,
  carSlug: string,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<LicensedPhotoCandidate[]> {
  const accessKey = env.UNSPLASH_ACCESS_KEY?.trim();
  if (!accessKey) {
    throw new Error('UNSPLASH_ACCESS_KEY is not configured in environment variables.');
  }

  const url = new URL('https://api.unsplash.com/search/photos');
  url.searchParams.set('query', query);
  url.searchParams.set('orientation', 'landscape');
  url.searchParams.set('per_page', '10');

  const res = await fetchImpl(url.toString(), {
    headers: {
      Authorization: `Client-ID ${accessKey}`,
      'Accept-Version': 'v1',
    },
  });
  if (!res.ok) {
    throw new Error(redactApiKeys(`Unsplash API returned HTTP ${res.status}.`, env));
  }

  const data = (await res.json()) as {
    results?: Array<{
      id: string;
      width: number;
      height: number;
      description?: string | null;
      alt_description?: string | null;
      user?: { name?: string };
      urls?: { full?: string; regular?: string; small?: string };
      links?: { html?: string; download_location?: string };
    }>;
  };

  return (data.results ?? [])
    .map((p): LicensedPhotoCandidate => {
      const baseHtml = p.links?.html ?? `https://unsplash.com/photos/${p.id}`;
      const utmUrl = `${baseHtml}${baseHtml.includes('?') ? '&' : '?'}utm_source=alrayees_autocare&utm_medium=referral`;
      const desc = p.alt_description || p.description || `Unsplash Photo ${p.id}`;
      const author = p.user?.name ?? '';
      return {
        id: `unsplash-${p.id}`,
        carSlug,
        source: 'UNSPLASH',
        matchType: 'representative_body',
        angle: 'FRONT',
        title: desc,
        description: desc,
        categories: ['unsplash'],
        author,
        license: 'Unsplash License',
        licenseUrl: 'https://unsplash.com/license',
        attributionRequired: true,
        sourceUrl: utmUrl,
        downloadUrl: p.urls?.full || p.urls?.regular || '',
        previewUrl: p.urls?.small || p.urls?.regular || '',
        width: p.width,
        height: p.height,
        seriesKey: `unsplash::${author.toLowerCase()}::${p.id}`,
        unsplashDownloadLocation: p.links?.download_location ?? null,
        reviewNotes: [
          'Unsplash requires mandatory download_location tracking on download and visible photographer + Unsplash attribution.',
        ],
      };
    })
    .filter((c) => validateLicensedPhotoCandidate(c).valid);
}

/**
 * Official Pixabay API search adapter (reads PIXABAY_API_KEY strictly from env).
 */
export async function searchPixabayOfficial(
  query: string,
  carSlug: string,
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<LicensedPhotoCandidate[]> {
  const apiKey = env.PIXABAY_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('PIXABAY_API_KEY is not configured in environment variables.');
  }

  const url = new URL('https://pixabay.com/api/');
  url.searchParams.set('key', apiKey);
  url.searchParams.set('q', query);
  url.searchParams.set('image_type', 'photo');
  url.searchParams.set('orientation', 'horizontal');
  url.searchParams.set('safesearch', 'true');
  url.searchParams.set('per_page', '10');

  const res = await fetchImpl(url.toString());
  if (!res.ok) {
    throw new Error(redactApiKeys(`Pixabay API returned HTTP ${res.status}.`, env));
  }

  const data = (await res.json()) as {
    hits?: Array<{
      id: number;
      pageURL: string;
      tags: string;
      user: string;
      imageWidth: number;
      imageHeight: number;
      largeImageURL: string;
      webformatURL: string;
    }>;
  };

  return (data.hits ?? [])
    .map((p): LicensedPhotoCandidate => ({
      id: `pixabay-${p.id}`,
      carSlug,
      source: 'PIXABAY',
      matchType: 'representative_body',
      angle: 'FRONT',
      title: p.tags || `Pixabay Photo ${p.id}`,
      description: p.tags || `Pixabay Photo ${p.id}`,
      categories: p.tags.split(',').map((t) => t.trim()).filter(Boolean),
      author: p.user,
      license: 'Pixabay Content License',
      licenseUrl: 'https://pixabay.com/service/license-summary/',
      attributionRequired: false,
      sourceUrl: p.pageURL,
      downloadUrl: p.largeImageURL,
      previewUrl: p.webformatURL,
      width: p.imageWidth,
      height: p.imageHeight,
      seriesKey: `pixabay::${p.user.toLowerCase()}::${p.id}`,
      reviewNotes: ['Pixabay requires 24h caching of search responses; verify plates, faces, and brand logos.'],
    }))
    .filter((c) => validateLicensedPhotoCandidate(c).valid);
}

/**
 * Safely copies existing illustrative car images from `public/images/cars/` into a
 * dedicated rollback backup folder (`assets/illustrative-cars-backup/`) without deleting them.
 */
export async function backupIllustrativeImages(
  sourcePublicCarsDir: string,
  backupDir: string
): Promise<{ filesCopied: number; carsBackedUp: number }> {
  await fs.mkdir(backupDir, { recursive: true });
  const entries = await fs.readdir(sourcePublicCarsDir, { withFileTypes: true });
  let filesCopied = 0;
  let carsBackedUp = 0;

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const srcCarDir = path.join(sourcePublicCarsDir, entry.name);
    const dstCarDir = path.join(backupDir, entry.name);
    const files = await fs.readdir(srcCarDir, { withFileTypes: true });
    let carFiles = 0;

    await fs.mkdir(dstCarDir, { recursive: true });
    for (const file of files) {
      if (!file.isFile()) continue;
      const srcPath = path.join(srcCarDir, file.name);
      const dstPath = path.join(dstCarDir, file.name);
      // Do not overwrite an existing backup copy so the original illustrations remain preserved
      try {
        await fs.access(dstPath);
      } catch {
        await fs.copyFile(srcPath, dstPath);
        filesCopied++;
        carFiles++;
      }
    }
    if (carFiles > 0) carsBackedUp++;
  }

  return { filesCopied, carsBackedUp };
}
