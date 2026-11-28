import { TRANSLATION_CONFIG } from '@/config/media';

export type TranslationProvider =
  (typeof TRANSLATION_CONFIG.SUPPORTED_PROVIDERS)[number];
export type TranslationDirection = 'en-to-ar' | 'ar-to-en';
export type TranslationFieldType = 'name' | 'description' | 'alt' | 'feature';

export type TranslationErrorCode =
  | 'INVALID_INPUT'
  | 'TEXT_TOO_LONG'
  | 'NOT_CONFIGURED'
  | 'UNSUPPORTED_PROVIDER'
  | 'TIMEOUT'
  | 'UPSTREAM_FAILED';

export class TranslationServiceError extends Error {
  code: TranslationErrorCode;
  status: number;

  constructor(code: TranslationErrorCode, message: string, status = 502) {
    super(message);
    this.name = 'TranslationServiceError';
    this.code = code;
    this.status = status;
  }
}

export interface TranslateTextRequest {
  text: string;
  direction: TranslationDirection;
  fieldType: TranslationFieldType;
}

export interface TranslateTextResult {
  translatedText: string;
  cached: boolean;
  provider: TranslationProvider;
}

interface CacheEntry {
  value: string;
  expiresAt: number;
}

const translationCache = new Map<string, CacheEntry>();

export function clearTranslationCache() {
  translationCache.clear();
}

function getCachedTranslation(key: string, now = Date.now()): string | null {
  const entry = translationCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= now) {
    translationCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCachedTranslation(key: string, value: string, now = Date.now()) {
  if (translationCache.size >= TRANSLATION_CONFIG.CACHE_MAX_ENTRIES) {
    for (const [k, entry] of translationCache.entries()) {
      if (entry.expiresAt <= now) {
        translationCache.delete(k);
      }
    }
    if (translationCache.size >= TRANSLATION_CONFIG.CACHE_MAX_ENTRIES) {
      const oldestKey = translationCache.keys().next().value;
      if (oldestKey) translationCache.delete(oldestKey);
    }
  }
  translationCache.set(key, {
    value,
    expiresAt: now + TRANSLATION_CONFIG.CACHE_TTL_MS,
  });
}

export function resolveTranslationProvider(
  rawProvider?: string | null
): TranslationProvider {
  const normalized = (rawProvider || TRANSLATION_CONFIG.DEFAULT_PROVIDER)
    .trim()
    .toLowerCase();

  if (
    normalized === 'free' ||
    normalized === 'mymemory' ||
    normalized === 'google-free'
  ) {
    return 'free';
  }
  if (normalized === 'claude' || normalized === 'anthropic') {
    return 'claude';
  }
  if (normalized === 'google' || normalized === 'google-cloud') {
    return 'google';
  }
  if (normalized === 'deepl') {
    return 'deepl';
  }

  throw new TranslationServiceError(
    'UNSUPPORTED_PROVIDER',
    'Unsupported translation provider configured.',
    500
  );
}

/**
 * Checks if a value is purely non-human technical text (numbers, emails, URLs, phones)
 * so we avoid unnecessary translation API calls and never translate codes/PII.
 */
export function isNonTranslatableText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (/^[\d\s.,:/+\-_%()#@]+$/.test(trimmed)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return true;
  if (/^https?:\/\/\S+$/i.test(trimmed)) return true;
  return false;
}

/**
 * Phonetic transliteration glossary for automotive brands, models, and photo angles.
 * Sorted longest-first during replacement so multi-word models ("Ford Ranger", "Range Rover")
 * match before individual words and are never literally mistranslated.
 */
const AUTOMOTIVE_PHONETIC_PAIRS: ReadonlyArray<readonly [string, string]> = [
  // Multi-word brands & models (longest first)
  ['Mercedes-Benz', 'مرسيدس بنز'],
  ['Range Rover', 'رينج روفر'],
  ['Land Rover', 'لاند روفر'],
  ['Land Cruiser', 'لاند كروزر'],
  ['Ford Ranger', 'فورد رينجر'],
  ['Ford Mustang', 'فورد موستانج'],
  ['Toyota Camry', 'تويوتا كامري'],
  ['Toyota Corolla', 'تويوتا كورولا'],
  ['Toyota Vios', 'تويوتا فيوس'],
  ['Toyota Hilux', 'تويوتا هايلكس'],
  ['Toyota Vellfire', 'تويوتا فيلفاير'],
  ['Toyota Alphard', 'تويوتا ألفارد'],
  ['Toyota Fortuner', 'تويوتا فورتشنر'],
  ['Toyota Innova', 'تويوتا إنوفا'],
  ['Toyota Avanza', 'تويوتا أفانزا'],
  ['Toyota Yaris', 'تويوتا يارس'],
  ['Toyota Rush', 'تويوتا راش'],
  ['Toyota Veloz', 'تويوتا فيلوز'],
  ['Toyota Harrier', 'تويوتا هارير'],
  ['Toyota RAV4', 'تويوتا راف 4'],
  ['Honda Civic', 'هوندا سيفيك'],
  ['Honda Accord', 'هوندا أكورد'],
  ['Honda City', 'هوندا سيتي'],
  ['Honda CR-V', 'هوندا CR-V'],
  ['Honda HR-V', 'هوندا HR-V'],
  ['Honda BR-V', 'هوندا BR-V'],
  ['Honda WR-V', 'هوندا WR-V'],
  ['Honda Jazz', 'هوندا جاز'],
  ['Honda Odyssey', 'هوندا أوديسي'],
  ['Perodua Myvi', 'بيرودوا مايفي'],
  ['Perodua Axia', 'بيرودوا أكسيا'],
  ['Perodua Bezza', 'بيرودوا بيزا'],
  ['Perodua Alza', 'بيرودوا ألزا'],
  ['Perodua Ativa', 'بيرودوا أتيفا'],
  ['Perodua Aruz', 'بيرودوا أروز'],
  ['Proton Saga', 'بروتون ساجا'],
  ['Proton Persona', 'بروتون بيرسونا'],
  ['Proton Iriz', 'بروتون إيريز'],
  ['Proton Exora', 'بروتون إكسورا'],
  ['Proton X50', 'بروتون X50'],
  ['Proton X70', 'بروتون X70'],
  ['Proton X90', 'بروتون X90'],
  ['Proton S70', 'بروتون S70'],
  ['Mazda MX-5', 'مازدا MX-5'],
  ['Mazda CX-5', 'مازدا CX-5'],
  ['Mazda CX-30', 'مازدا CX-30'],
  ['Mazda CX-8', 'مازدا CX-8'],
  ['Mazda 3', 'مازدا 3'],
  ['Nissan Almera', 'نيسان ألميرا'],
  ['Nissan X-Trail', 'نيسان إكس تريل'],
  ['Nissan Navara', 'نيسان نافارا'],
  ['Nissan Serena', 'نيسان سيرينا'],
  ['Hyundai Elantra', 'هيونداي إلنترا'],
  ['Hyundai Tucson', 'هيونداي توسان'],
  ['Hyundai Santa Fe', 'هيونداي سانتافي'],
  ['Hyundai Staria', 'هيونداي ستاريا'],
  ['Hyundai Sonata', 'هيونداي سوناتا'],
  ['Kia Carnival', 'كيا كرنفال'],
  ['Kia Sportage', 'كيا سبورتاج'],
  ['Kia Cerato', 'كيا سيراتو'],
  ['Mitsubishi Xpander', 'ميتسوبيشي إكسباندر'],
  ['Mitsubishi Triton', 'ميتسوبيشي تريتون'],
  ['Isuzu D-Max', 'إيسوزو دي ماكس'],
  ['Volkswagen Golf', 'فولكس فاجن جولف'],
  ['Volkswagen Passat', 'فولكس فاجن باسات'],
  ['Volkswagen Tiguan', 'فولكس فاجن تيجوان'],
  ['BMW X5', 'بي إم دبليو X5'],
  ['BMW X3', 'بي إم دبليو X3'],
  ['Porsche Cayenne', 'بورشه كايين'],
  ['Porsche 911', 'بورشه 911'],
  // Individual brand names
  ['Ford', 'فورد'],
  ['Toyota', 'تويوتا'],
  ['Honda', 'هوندا'],
  ['Perodua', 'بيرودوا'],
  ['Proton', 'بروتون'],
  ['Mazda', 'مازدا'],
  ['Nissan', 'نيسان'],
  ['Hyundai', 'هيونداي'],
  ['Kia', 'كيا'],
  ['Mercedes', 'مرسيدس'],
  ['BMW', 'بي إم دبليو'],
  ['Audi', 'أودي'],
  ['Lexus', 'لكزس'],
  ['Mitsubishi', 'ميتسوبيشي'],
  ['Subaru', 'سوبارو'],
  ['Suzuki', 'سوزوكي'],
  ['Isuzu', 'إيسوزو'],
  ['Volkswagen', 'فولكس فاجن'],
  ['Porsche', 'بورشه'],
  ['Volvo', 'فولفو'],
  ['Tesla', 'تسلا'],
  ['BYD', 'بي واي دي'],
  ['Chery', 'شيري'],
  ['Ranger', 'رينجر'],
  ['Hilux', 'هايلكس'],
  ['Mustang', 'موستانج'],
];

const ALT_ANGLE_PHRASES: ReadonlyArray<readonly [string, string]> = [
  ['Front View', 'منظر أمامي'],
  ['Side Profile', 'منظر جانبي'],
  ['Side View', 'منظر جانبي'],
  ['Rear View', 'منظر خلفي'],
  ['Interior View', 'المقصورة الداخلية'],
  ['Interior', 'المقصورة الداخلية'],
  ['Detail View', 'تفاصيل إضافية'],
  ['Detail', 'تفاصيل إضافية'],
  ['Front', 'منظر أمامي'],
  ['Side', 'منظر جانبي'],
  ['Rear', 'منظر خلفي'],
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Protects known car brands/models before calling a free machine translation API,
 * replacing them with neutral tokens that survive translation intact, then restores
 * their proper phonetic equivalents in the target language.
 */
function protectAutomotiveTerms(
  text: string,
  direction: TranslationDirection,
  includeAngles: boolean
): {
  protectedText: string;
  replacements: Array<{ token: string; target: string }>;
} {
  const pairs = includeAngles
    ? [...AUTOMOTIVE_PHONETIC_PAIRS, ...ALT_ANGLE_PHRASES]
    : [...AUTOMOTIVE_PHONETIC_PAIRS];

  // Sort longest source phrase first to prevent partial matches
  const sorted = pairs.sort((a, b) => {
    const aSrc = direction === 'en-to-ar' ? a[0] : a[1];
    const bSrc = direction === 'en-to-ar' ? b[0] : b[1];
    return bSrc.length - aSrc.length;
  });

  let working = text;
  const replacements: Array<{ token: string; target: string }> = [];

  for (const [enTerm, arTerm] of sorted) {
    const src = direction === 'en-to-ar' ? enTerm : arTerm;
    const dst = direction === 'en-to-ar' ? arTerm : enTerm;

    const pattern =
      direction === 'en-to-ar'
        ? new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(src)}(?![A-Za-z0-9])`, 'gi')
        : new RegExp(escapeRegExp(src), 'g');

    if (pattern.test(working)) {
      const token = `ZXQ${replacements.length}QX`;
      working = working.replace(pattern, token);
      replacements.push({ token, target: dst });
    }
  }

  return { protectedText: working, replacements };
}

function restoreAutomotiveTerms(
  translated: string,
  replacements: Array<{ token: string; target: string }>
): string {
  let out = translated;
  for (const { token, target } of replacements) {
    const loosePattern = new RegExp(token.replace(/(\d+)/, '\\s*$1\\s*'), 'gi');
    out = out.replace(loosePattern, target);
  }
  return out.replace(/\s{2,}/g, ' ').trim();
}

function isOnlyTokensAndPunctuation(text: string): boolean {
  const stripped = text.replace(/ZXQ\d+QX/gi, '');
  return /^[\d\s.,:/+\-_%()#@–—|]+$/.test(stripped);
}

function buildClaudeSystemPrompt(
  direction: TranslationDirection,
  fieldType: TranslationFieldType
): string {
  const isEnToAr = direction === 'en-to-ar';

  const fieldRule =
    fieldType === 'alt'
      ? isEnToAr
        ? 'Field type: vehicle photo alt text. Produce clean, natural Arabic alt text with NO mixed English brand/angle words left over (example: "Ford Ranger 2024 - Front" -> "فورد رينجر 2024 - منظر أمامي").'
        : 'Field type: vehicle photo alt text. Produce concise, natural English alt text (example: "فورد رينجر 2024 - منظر أمامي" -> "Ford Ranger 2024 - Front View").'
      : fieldType === 'description'
        ? isEnToAr
          ? 'Field type: car rental vehicle description. Use polite, clear, natural marketing Arabic. Do NOT exaggerate and do NOT add any facts, specifications, or promises not present in the source text.'
          : 'Field type: car rental vehicle description. Use polite, clear, natural marketing English. Do NOT exaggerate and do NOT add any facts, specifications, or promises not present in the source text.'
        : fieldType === 'feature'
          ? 'Field type: short vehicle feature label. Keep it concise and idiomatic for automotive listings.'
          : 'Field type: vehicle or category name. Keep it concise and idiomatic for an automotive rental catalog.';

  const brandRule = isEnToAr
    ? 'Transliterate automotive brand and model names phonetically into Arabic rather than translating their literal meaning (e.g., Ford Ranger -> فورد رينجر, Toyota Hilux -> تويوتا هايلكس, Honda Civic -> هوندا سيفيك, Perodua Myvi -> بيرودوا مايفي). Keep years and numeric specs in standard Western digits (e.g., 2024, 2.0L, 4x4).'
    : 'Use official standard English spelling for automotive brand and model names transliterated from Arabic (e.g., فورد رينجر -> Ford Ranger, تويوتا هايلكس -> Toyota Hilux). Keep years and numeric specs as standard digits (e.g., 2024).';

  const targetLang = isEnToAr ? 'Arabic' : 'English';

  return [
    `You are a professional bilingual automotive translator translating into ${targetLang}.`,
    fieldRule,
    brandRule,
    'Return ONLY the translated text itself — no quotes, no prefixes, no markdown, and no explanations.',
  ].join('\n');
}

function sanitizeTranslatedOutput(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith('«') && trimmed.endsWith('»'))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

async function callGoogleFreeGtx(
  text: string,
  direction: TranslationDirection,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<string> {
  const sl = direction === 'en-to-ar' ? 'en' : 'ar';
  const tl = direction === 'en-to-ar' ? 'ar' : 'en';
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(text)}`;

  const res = await fetchImpl(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    throw new Error(`Google Free HTTP ${res.status}`);
  }

  const data = (await res.json()) as unknown[];
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error('Google Free malformed response');
  }

  const segments = data[0] as unknown[];
  const combined = segments
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
    .join('')
    .trim();

  if (!combined) {
    throw new Error('Google Free empty translation');
  }

  return combined;
}

async function callMyMemoryFree(
  text: string,
  direction: TranslationDirection,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<string> {
  const langpair = direction === 'en-to-ar' ? 'en|ar' : 'ar|en';
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(langpair)}`;

  const res = await fetchImpl(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    throw new Error(`MyMemory HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    responseStatus?: number;
    responseData?: { translatedText?: string };
  };

  const translated = data.responseData?.translatedText?.trim();
  if (!translated || (data.responseStatus && data.responseStatus >= 400)) {
    throw new Error('MyMemory empty or failed translation');
  }

  return translated;
}

async function callFreeTranslate(
  req: TranslateTextRequest,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<string> {
  const includeAngles = req.fieldType === 'alt';
  const { protectedText, replacements } = protectAutomotiveTerms(
    req.text,
    req.direction,
    includeAngles
  );

  // If the entire string was composed of known brands/models/angles + years/punctuation
  // (e.g. "Ford Ranger 2024 - Front"), resolve directly with zero external HTTP calls!
  if (replacements.length > 0 && isOnlyTokensAndPunctuation(protectedText)) {
    return sanitizeTranslatedOutput(
      restoreAutomotiveTerms(protectedText, replacements)
    );
  }

  let rawTranslated: string | null = null;
  let lastError: unknown = null;

  try {
    rawTranslated = await callGoogleFreeGtx(
      protectedText,
      req.direction,
      fetchImpl,
      timeoutMs
    );
  } catch (err) {
    lastError = err;
  }

  if (!rawTranslated) {
    try {
      rawTranslated = await callMyMemoryFree(
        protectedText,
        req.direction,
        fetchImpl,
        timeoutMs
      );
    } catch (err) {
      lastError = err;
    }
  }

  if (!rawTranslated) {
    if (
      lastError instanceof Error &&
      (lastError.name === 'TimeoutError' || lastError.name === 'AbortError')
    ) {
      throw new TranslationServiceError(
        'TIMEOUT',
        'Translation request timed out.',
        504
      );
    }
    throw new TranslationServiceError(
      'UPSTREAM_FAILED',
      'Free translation service is temporarily unavailable.',
      502
    );
  }

  return sanitizeTranslatedOutput(
    restoreAutomotiveTerms(rawTranslated, replacements)
  );
}

async function callClaudeTranslate(
  apiKey: string,
  req: TranslateTextRequest,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<string> {
  const model = process.env.TRANSLATE_CLAUDE_MODEL || 'claude-haiku-4-5-20251001';
  const res = await fetchImpl('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: req.fieldType === 'description' ? 1024 : 256,
      temperature: 0.2,
      system: buildClaudeSystemPrompt(req.direction, req.fieldType),
      messages: [
        {
          role: 'user',
          content: req.text,
        },
      ],
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    throw new TranslationServiceError(
      'UPSTREAM_FAILED',
      'Translation provider returned an error.',
      502
    );
  }

  const data = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const textPart = data.content?.find((c) => c.type === 'text')?.text;
  if (!textPart || !textPart.trim()) {
    throw new TranslationServiceError(
      'UPSTREAM_FAILED',
      'Translation provider returned an empty response.',
      502
    );
  }

  return sanitizeTranslatedOutput(textPart);
}

async function callGoogleTranslate(
  apiKey: string,
  req: TranslateTextRequest,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<string> {
  const source = req.direction === 'en-to-ar' ? 'en' : 'ar';
  const target = req.direction === 'en-to-ar' ? 'ar' : 'en';

  const res = await fetchImpl(
    'https://translation.googleapis.com/language/translate/v2',
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'X-Goog-Api-Key': apiKey,
      },
      body: JSON.stringify({
        q: req.text,
        source,
        target,
        format: 'text',
      }),
      signal: AbortSignal.timeout(timeoutMs),
    }
  );

  if (!res.ok) {
    throw new TranslationServiceError(
      'UPSTREAM_FAILED',
      'Translation provider returned an error.',
      502
    );
  }

  const data = (await res.json()) as {
    data?: { translations?: Array<{ translatedText?: string }> };
  };
  const translated = data.data?.translations?.[0]?.translatedText;
  if (!translated || !translated.trim()) {
    throw new TranslationServiceError(
      'UPSTREAM_FAILED',
      'Translation provider returned an empty response.',
      502
    );
  }

  return sanitizeTranslatedOutput(translated);
}

async function callDeepLTranslate(
  apiKey: string,
  req: TranslateTextRequest,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<string> {
  const isFreeKey = apiKey.endsWith(':fx');
  const endpoint = isFreeKey
    ? 'https://api-free.deepl.com/v2/translate'
    : 'https://api.deepl.com/v2/translate';

  const sourceLang = req.direction === 'en-to-ar' ? 'EN' : 'AR';
  const targetLang = req.direction === 'en-to-ar' ? 'AR' : 'EN';

  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Authorization: `DeepL-Auth-Key ${apiKey}`,
    },
    body: JSON.stringify({
      text: [req.text],
      source_lang: sourceLang,
      target_lang: targetLang,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    throw new TranslationServiceError(
      'UPSTREAM_FAILED',
      'Translation provider returned an error.',
      502
    );
  }

  const data = (await res.json()) as {
    translations?: Array<{ text?: string }>;
  };
  const translated = data.translations?.[0]?.text;
  if (!translated || !translated.trim()) {
    throw new TranslationServiceError(
      'UPSTREAM_FAILED',
      'Translation provider returned an empty response.',
      502
    );
  }

  return sanitizeTranslatedOutput(translated);
}

export interface TranslateOptions {
  apiKey?: string;
  provider?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  bypassCache?: boolean;
}

/**
 * Translates admin content text server-side using the configured provider
 * (free | claude | google | deepl) with short-lived in-memory caching.
 * Never logs or exposes API keys.
 */
export async function translateAdminText(
  req: TranslateTextRequest,
  options: TranslateOptions = {}
): Promise<TranslateTextResult> {
  const normalizedText = req.text.trim();
  if (!normalizedText) {
    throw new TranslationServiceError(
      'INVALID_INPUT',
      'Text to translate is required.',
      400
    );
  }

  const maxLen = TRANSLATION_CONFIG.MAX_LENGTH_BY_FIELD[req.fieldType];
  if (normalizedText.length > maxLen) {
    throw new TranslationServiceError(
      'TEXT_TOO_LONG',
      `Text exceeds maximum allowed length of ${maxLen} characters.`,
      400
    );
  }

  const provider = resolveTranslationProvider(
    options.provider ?? process.env.TRANSLATE_PROVIDER
  );

  if (isNonTranslatableText(normalizedText)) {
    return {
      translatedText: normalizedText,
      cached: true,
      provider,
    };
  }

  const cacheKey = `${provider}|${req.direction}|${req.fieldType}|${normalizedText}`;
  if (!options.bypassCache) {
    const hit = getCachedTranslation(cacheKey);
    if (hit !== null) {
      return {
        translatedText: hit,
        cached: true,
        provider,
      };
    }
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? TRANSLATION_CONFIG.REQUEST_TIMEOUT_MS;
  const cleanReq: TranslateTextRequest = {
    ...req,
    text: normalizedText,
  };

  try {
    let translatedText: string;

    if (provider === 'free') {
      translatedText = await callFreeTranslate(cleanReq, fetchImpl, timeoutMs);
    } else {
      const apiKey = (
        options.apiKey ??
        process.env.TRANSLATE_API_KEY ??
        ''
      ).trim();
      if (!apiKey) {
        throw new TranslationServiceError(
          'NOT_CONFIGURED',
          'Translation service is not configured on the server.',
          503
        );
      }

      if (provider === 'claude') {
        translatedText = await callClaudeTranslate(
          apiKey,
          cleanReq,
          fetchImpl,
          timeoutMs
        );
      } else if (provider === 'google') {
        translatedText = await callGoogleTranslate(
          apiKey,
          cleanReq,
          fetchImpl,
          timeoutMs
        );
      } else {
        translatedText = await callDeepLTranslate(
          apiKey,
          cleanReq,
          fetchImpl,
          timeoutMs
        );
      }
    }

    if (!options.bypassCache) {
      setCachedTranslation(cacheKey, translatedText);
    }

    return {
      translatedText,
      cached: false,
      provider,
    };
  } catch (err) {
    if (err instanceof TranslationServiceError) {
      throw err;
    }
    if (
      err instanceof Error &&
      (err.name === 'TimeoutError' || err.name === 'AbortError')
    ) {
      throw new TranslationServiceError(
        'TIMEOUT',
        'Translation request timed out.',
        504
      );
    }
    throw new TranslationServiceError(
      'UPSTREAM_FAILED',
      'Translation service failed.',
      502
    );
  }
}
