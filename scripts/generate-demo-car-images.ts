import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {
  SEED_ALL_CARS,
  type CarBodyStyle,
  type SeedCarRecord,
} from '../prisma/data/cars';

const GENERATOR_VERSION = 'v3.1.0';
const LARGE_WIDTH = 1600;
const LARGE_HEIGHT = 1067;
const THUMB_WIDTH = 800;
const THUMB_HEIGHT = 534;
const WEBP_QUALITY = 80;

const OUTPUT_ROOT = path.join(process.cwd(), 'public', 'images', 'cars');
const MANIFEST_PATH = path.join(OUTPUT_ROOT, '.demo-manifest.json');

interface PaintPalette {
  base: string;
  highlight: string;
  midLight: string;
  shade: string;
  deep: string;
  stroke: string;
  isLightPaint: boolean;
}

type WheelStyle = '5-spoke' | '7-spoke' | '10-spoke';
type LampStyle = 'sleek' | 'angular' | 'twin';

interface ModelVisualVariant {
  wheelStyle: WheelStyle;
  lampStyle: LampStyle;
  extraQuarterWindow: boolean;
  chromeBeltline: boolean;
  roofTone: 'body' | 'black-contrast';
  /** Subtle body sub-variant: e.g. executive VIP MPV vs family MPV, coupe-like SUV vs tall SUV */
  subVariant: 'standard' | 'sport' | 'executive';
}

function getModelVariant(car: SeedCarRecord): ModelVisualVariant {
  const slug = car.slug;
  const hash = crypto.createHash('md5').update(slug).digest();

  // Explicit nuanced traits per popular Malaysian model (zero logos/trademarks)
  const isVipMpv =
    slug === 'toyota-alphard-2024' || slug === 'toyota-vellfire-2024';
  const isLuxurySedan =
    slug === 'mercedes-c-class-2024' ||
    slug === 'bmw-3-series-2024' ||
    slug === 'toyota-camry-2024';
  const isSportyCrossover =
    slug === 'proton-x50-2024' ||
    slug === 'honda-hrv-2024' ||
    slug === 'perodua-ativa-2024';
  const isSportSedan =
    slug === 'honda-civic-2024' ||
    slug === 'mazda-3-2024' ||
    slug === 'honda-city-2024';

  const wheelStyles: WheelStyle[] = ['5-spoke', '7-spoke', '10-spoke'];
  const lampStyles: LampStyle[] = ['sleek', 'angular', 'twin'];

  let wheelStyle = wheelStyles[hash[0] % wheelStyles.length];
  if (isLuxurySedan || isVipMpv) wheelStyle = '10-spoke';
  else if (isSportyCrossover || isSportSedan || car.bodyStyle === 'roadster')
    wheelStyle = '5-spoke';

  let lampStyle = lampStyles[hash[1] % lampStyles.length];
  if (isVipMpv || slug === 'toyota-fortuner-2024' || car.bodyStyle === 'pickup') {
    lampStyle = 'angular';
  } else if (isLuxurySedan || car.bodyStyle === 'roadster') {
    lampStyle = 'twin';
  }

  return {
    wheelStyle,
    lampStyle,
    extraQuarterWindow:
      isVipMpv ||
      isLuxurySedan ||
      car.bodyStyle === 'mpv' ||
      slug === 'toyota-fortuner-2024' ||
      slug === 'honda-crv-2024' ||
      slug === 'proton-x70-2024' ||
      slug === 'nissan-almera-2024' ||
      hash[2] % 2 === 0,
    chromeBeltline:
      isVipMpv ||
      isLuxurySedan ||
      slug === 'honda-crv-2024' ||
      slug === 'mazda-cx5-2024' ||
      slug === 'toyota-corolla-cross-2024',
    roofTone:
      isSportyCrossover || slug === 'perodua-myvi-2024'
        ? 'black-contrast'
        : 'body',
    subVariant: isVipMpv || isLuxurySedan
      ? 'executive'
      : isSportyCrossover || isSportSedan || car.bodyStyle === 'roadster'
        ? 'sport'
        : 'standard',
  };
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(hexA: string, hexB: string, ratioB: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const t = Math.max(0, Math.min(1, ratioB));
  return toHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function buildPalette(baseHex: string): PaintPalette {
  const [r, g, b] = parseHex(baseHex);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const isLightPaint = lum > 0.72;

  return {
    base: baseHex,
    highlight: isLightPaint ? '#ffffff' : mixHex(baseHex, '#ffffff', 0.42),
    midLight: isLightPaint
      ? mixHex(baseHex, '#ffffff', 0.24)
      : mixHex(baseHex, '#ffffff', 0.16),
    shade: mixHex(baseHex, '#0a1628', isLightPaint ? 0.22 : 0.34),
    deep: mixHex(baseHex, '#050b16', isLightPaint ? 0.4 : 0.56),
    stroke: mixHex(baseHex, '#08182d', isLightPaint ? 0.48 : 0.65),
    isLightPaint,
  };
}

function renderStudioBackdrop(palette: PaintPalette, horizonY = 785): string {
  const wallTop = palette.isLightPaint ? '#dbe5f1' : '#eef3f9';
  const wallMid = palette.isLightPaint ? '#e8eff7' : '#f6f8fc';
  const floorTop = palette.isLightPaint ? '#cfd9e6' : '#dfe7f0';
  const floorBottom = palette.isLightPaint ? '#b8c6d8' : '#c9d5e4';

  return `
  <defs>
    <linearGradient id="studioWall" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${wallTop}"/>
      <stop offset="68%" stop-color="${wallMid}"/>
      <stop offset="100%" stop-color="${floorTop}"/>
    </linearGradient>
    <linearGradient id="studioFloor" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${floorTop}"/>
      <stop offset="48%" stop-color="${mixHex(floorTop, floorBottom, 0.48)}"/>
      <stop offset="100%" stop-color="${floorBottom}"/>
    </linearGradient>
    <radialGradient id="topKeyLight" cx="50%" cy="14%" r="60%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>
      <stop offset="55%" stop-color="#ffffff" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#0d1012" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="navyGlowL" cx="10%" cy="16%" r="44%">
      <stop offset="0%" stop-color="#0d1012" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#0d1012" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="goldGlowR" cx="90%" cy="20%" r="38%">
      <stop offset="0%" stop-color="#6c0f10" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#6c0f10" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="horizonAccent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#0d1012" stop-opacity="0"/>
      <stop offset="20%" stop-color="#0d1012" stop-opacity="0.16"/>
      <stop offset="50%" stop-color="#6c0f10" stop-opacity="0.28"/>
      <stop offset="80%" stop-color="#0d1012" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#0d1012" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="paintBody" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${palette.highlight}"/>
      <stop offset="24%" stop-color="${palette.midLight}"/>
      <stop offset="56%" stop-color="${palette.base}"/>
      <stop offset="86%" stop-color="${palette.shade}"/>
      <stop offset="100%" stop-color="${palette.deep}"/>
    </linearGradient>
    <linearGradient id="paintHood" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stop-color="${palette.highlight}"/>
      <stop offset="45%" stop-color="${palette.base}"/>
      <stop offset="100%" stop-color="${palette.shade}"/>
    </linearGradient>
    <linearGradient id="paintCenterSheen" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${palette.shade}"/>
      <stop offset="22%" stop-color="${palette.base}"/>
      <stop offset="50%" stop-color="${palette.highlight}"/>
      <stop offset="78%" stop-color="${palette.base}"/>
      <stop offset="100%" stop-color="${palette.shade}"/>
    </linearGradient>
    <linearGradient id="glassTint" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e3148"/>
      <stop offset="42%" stop-color="#0e1b2c"/>
      <stop offset="100%" stop-color="#070e18"/>
    </linearGradient>
    <linearGradient id="glassSheen" x1="0%" y1="0%" x2="100%" y2="65%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.30"/>
      <stop offset="38%" stop-color="#ffffff" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="chromeTrim" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#cbd5e1"/>
      <stop offset="50%" stop-color="#f8fafc"/>
      <stop offset="100%" stop-color="#94a3b8"/>
    </linearGradient>
    <linearGradient id="headlightGlow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="65%" stop-color="#e0f2fe"/>
      <stop offset="100%" stop-color="#93c5fd"/>
    </linearGradient>
    <linearGradient id="taillightGlow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ff6b6b"/>
      <stop offset="45%" stop-color="#dc2626"/>
      <stop offset="100%" stop-color="#7f1d1d"/>
    </linearGradient>
    <linearGradient id="grilleDark" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#0b1220"/>
    </linearGradient>
    <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#081629" stop-opacity="0.38"/>
      <stop offset="58%" stop-color="#081629" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#081629" stop-opacity="0"/>
    </radialGradient>
    <filter id="softBlur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="12"/>
    </filter>
  </defs>

  <rect width="1600" height="${horizonY}" fill="url(#studioWall)"/>
  <rect y="${horizonY}" width="1600" height="${1067 - horizonY}" fill="url(#studioFloor)"/>
  <rect width="1600" height="1067" fill="url(#topKeyLight)"/>
  <rect width="1600" height="1067" fill="url(#navyGlowL)"/>
  <rect width="1600" height="1067" fill="url(#goldGlowR)"/>

  <!-- Minimal overhead studio light bar -->
  <rect x="340" y="64" width="920" height="12" rx="6" fill="#ffffff" fill-opacity="0.54"/>
  <rect x="480" y="86" width="640" height="3" rx="1.5" fill="#6c0f10" fill-opacity="0.24"/>

  <!-- Subtle horizon line -->
  <rect x="0" y="${horizonY - 1}" width="1600" height="2" fill="url(#horizonAccent)"/>
  `;
}

function renderAlloyWheel(
  cx: number,
  cy: number,
  r: number,
  style: WheelStyle
): string {
  const rimR = r * 0.68;
  const hubR = r * 0.19;
  const spokeCount = style === '10-spoke' ? 10 : style === '7-spoke' ? 7 : 5;
  const halfAngle = style === '10-spoke' ? 7 : style === '7-spoke' ? 10 : 14;

  const spokes: string[] = [];
  for (let i = 0; i < spokeCount; i++) {
    const baseDeg = i * (360 / spokeCount);
    const a1 = (baseDeg - halfAngle) * (Math.PI / 180);
    const a2 = (baseDeg + halfAngle) * (Math.PI / 180);
    const x1 = cx + Math.cos(a1) * (rimR * 0.94);
    const y1 = cy + Math.sin(a1) * (rimR * 0.94);
    const x2 = cx + Math.cos(a2) * (rimR * 0.94);
    const y2 = cy + Math.sin(a2) * (rimR * 0.94);
    const ix1 = cx + Math.cos(a1 - 0.1) * (hubR * 1.12);
    const iy1 = cy + Math.sin(a1 - 0.1) * (hubR * 1.12);
    const ix2 = cx + Math.cos(a2 + 0.1) * (hubR * 1.12);
    const iy2 = cy + Math.sin(a2 + 0.1) * (hubR * 1.12);
    spokes.push(
      `<path d="M ${ix1.toFixed(1)} ${iy1.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} L ${ix2.toFixed(1)} ${iy2.toFixed(1)} Z" fill="url(#chromeTrim)" opacity="0.92"/>`
    );
  }

  return `
  <g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#141a23" stroke="#090d14" stroke-width="3"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.86).toFixed(1)}" fill="none" stroke="#334155" stroke-width="2" opacity="0.55"/>
    <circle cx="${cx}" cy="${cy}" r="${rimR.toFixed(1)}" fill="#0f172a" stroke="#cbd5e1" stroke-width="4.5"/>
    <circle cx="${cx}" cy="${cy}" r="${(rimR * 0.62).toFixed(1)}" fill="#334155" opacity="0.55"/>
    <rect x="${(cx + rimR * 0.28).toFixed(1)}" y="${(cy - rimR * 0.34).toFixed(1)}" width="${(rimR * 0.24).toFixed(1)}" height="${(rimR * 0.36).toFixed(1)}" rx="3" fill="#6c0f10" opacity="0.88"/>
    ${spokes.join('\n    ')}
    <circle cx="${cx}" cy="${cy}" r="${hubR.toFixed(1)}" fill="#1e293b" stroke="#e2e8f0" stroke-width="2"/>
  </g>
  `;
}

function renderSideHeadlight(
  x: number,
  y: number,
  style: LampStyle
): string {
  if (style === 'angular') {
    return `
      <path d="M ${x} ${y + 20} L ${x + 34} ${y - 6} L ${x + 124} ${y + 2} L ${x + 92} ${y + 26} Z"
            fill="url(#headlightGlow)" stroke="#94a3b8" stroke-width="1.5"/>
      <path d="M ${x + 18} ${y + 12} L ${x + 106} ${y + 6}" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
    `;
  }
  if (style === 'twin') {
    return `
      <path d="M ${x} ${y + 22} C ${x + 26} ${y - 4}, ${x + 86} ${y - 10}, ${x + 122} ${y + 2} C ${x + 100} ${y + 22}, ${x + 42} ${y + 34}, ${x} ${y + 22} Z"
            fill="url(#headlightGlow)" stroke="#94a3b8" stroke-width="1.5"/>
      <circle cx="${x + 44}" cy="${y + 12}" r="7" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
      <circle cx="${x + 76}" cy="${y + 8}" r="6" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    `;
  }
  return `
    <path d="M ${x} ${y + 24} C ${x + 24} ${y}, ${x + 82} ${y - 10}, ${x + 118} ${y - 2} C ${x + 96} ${y + 20}, ${x + 42} ${y + 34}, ${x} ${y + 24} Z"
          fill="url(#headlightGlow)" stroke="#94a3b8" stroke-width="1.5"/>
  `;
}

function renderSideTaillight(
  x: number,
  y: number,
  style: LampStyle,
  isTallPickup = false
): string {
  if (isTallPickup) {
    return `
      <path d="M ${x} ${y} L ${x - 42} ${y + 4} L ${x - 46} ${y + 82} L ${x} ${y + 78} Z"
            fill="url(#taillightGlow)" stroke="#7f1d1d" stroke-width="1.5"/>
      <rect x="${x - 28}" y="${y + 18}" width="12" height="44" rx="4" fill="#fecaca" opacity="0.82"/>
    `;
  }
  if (style === 'angular') {
    return `
      <path d="M ${x} ${y} L ${x - 94} ${y + 6} L ${x - 76} ${y + 32} L ${x + 4} ${y + 26} Z"
            fill="url(#taillightGlow)" stroke="#7f1d1d" stroke-width="1.5"/>
      <line x1="${x - 82}" y1="${y + 15}" x2="${x - 6}" y2="${y + 12}" stroke="#fecaca" stroke-width="2.5" opacity="0.85"/>
    `;
  }
  return `
    <path d="M ${x} ${y} C ${x - 36} ${y - 2}, ${x - 78} ${y + 8}, ${x - 94} ${y + 22} C ${x - 60} ${y + 36}, ${x - 14} ${y + 34}, ${x + 4} ${y + 22} Z"
          fill="url(#taillightGlow)" stroke="#7f1d1d" stroke-width="1.5"/>
  `;
}

// ─── LARGE-SCALE SIDE PROFILES (occupying 80–85% of 1600px width) ────────────

function renderSideView(
  bodyStyle: CarBodyStyle,
  palette: PaintPalette,
  variant: ModelVisualVariant
): string {
  // Each body style is drawn in a clean local coordinate space centered around (800, 610)
  // and scaled so the car spans ~81–85% of the 1600px frame width with minimal empty margin!
  let rawCar = '';
  let scale = 1.22;
  let translateY = 24;

  if (bodyStyle === 'sedan') {
    // Low sleek 3-box sedan with clearly visible protruding rear trunk deck (span ~1355px = 84.7%)
    scale = 1.22;
    translateY = 34;
    const roofOffset = variant.subVariant === 'sport' ? 8 : 0;
    const trunkExtend = variant.subVariant === 'executive' ? 18 : 0;

    rawCar = `
      <ellipse cx="800" cy="792" rx="600" ry="30" fill="url(#floorShadow)"/>
      <ellipse cx="800" cy="785" rx="515" ry="13" fill="#081629" opacity="0.28" filter="url(#softBlur)"/>
      <path d="M 366 734 C 372 632, 434 598, 486 598 C 538 598, 600 632, 606 734 Z" fill="#090e17"/>
      <path d="M 966 734 C 972 632, 1034 598, 1086 598 C 1138 598, 1200 632, 1206 734 Z" fill="#090e17"/>
      <path d="M 294 720 L ${1304 + trunkExtend} 720 L ${1286 + trunkExtend} 738 L 314 738 Z" fill="#0f172a"/>

      <!-- Sleek Low Sedan Silhouette with Distinct Trunk Deck -->
      <path d="M 244 682
               C 242 638, 266 594, 330 580
               L 504 558
               C 574 494, 650 ${454 + roofOffset}, 752 ${450 + roofOffset}
               L 934 ${450 + roofOffset}
               C 1018 ${454 + roofOffset}, 1084 496, 1152 558
               L ${1316 + trunkExtend} 570
               C ${1348 + trunkExtend} 576, ${1360 + trunkExtend} 606, ${1358 + trunkExtend} 650
               L ${1348 + trunkExtend} 710
               C ${1344 + trunkExtend} 724, ${1324 + trunkExtend} 730, ${1292 + trunkExtend} 730
               L 1196 730
               C 1190 648, 1132 614, 1086 614
               C 1040 614, 982 648, 976 730
               L 596 730
               C 590 648, 532 614, 486 614
               C 440 614, 382 648, 376 730
               L 284 728
               C 254 726, 244 706, 244 682 Z"
            fill="url(#paintBody)" stroke="${palette.stroke}" stroke-width="2.4"/>

      <!-- Glossy shoulder & trunk deck highlight -->
      <path d="M 334 584 L 508 564 C 578 502, 654 ${462 + roofOffset}, 754 ${458 + roofOffset} L 930 ${458 + roofOffset} C 1012 ${462 + roofOffset}, 1076 502, 1144 562 L ${1308 + trunkExtend} 576"
            fill="none" stroke="${palette.highlight}" stroke-width="3.8" opacity="0.62"/>

      <!-- Sedan Greenhouse -->
      <path d="M 536 558
               C 596 502, 662 ${470 + roofOffset}, 754 ${466 + roofOffset}
               L 924 ${466 + roofOffset}
               C 998 ${470 + roofOffset}, 1054 504, 1110 558
               L 536 558 Z"
            fill="url(#glassTint)" stroke="#334155" stroke-width="2"/>
      <path d="M 566 550 C 618 506, 676 ${478 + roofOffset}, 756 ${474 + roofOffset} L 860 ${474 + roofOffset} L 784 552 Z" fill="url(#glassSheen)"/>
      ${
        variant.chromeBeltline
          ? `<path d="M 536 558 C 596 502, 662 ${470 + roofOffset}, 754 ${466 + roofOffset} L 924 ${466 + roofOffset} C 998 ${470 + roofOffset}, 1054 504, 1110 558 L 536 558" fill="none" stroke="url(#chromeTrim)" stroke-width="3.8" opacity="0.88"/>`
          : `<path d="M 536 558 C 596 502, 662 ${470 + roofOffset}, 754 ${466 + roofOffset} L 924 ${466 + roofOffset}" fill="none" stroke="url(#chromeTrim)" stroke-width="3" opacity="0.72"/>`
      }
      <path d="M 812 ${466 + roofOffset} L 798 560" stroke="#0b1220" stroke-width="14"/>
      ${
        variant.extraQuarterWindow
          ? `<path d="M 1018 ${490 + roofOffset} L 1036 558" stroke="#0b1220" stroke-width="10"/>`
          : ''
      }

      <!-- Character crease, door seams & handles -->
      <path d="M 304 612 C 530 596, 1040 594, ${1334 + trunkExtend} 598" fill="none" stroke="${palette.highlight}" stroke-width="2.5" opacity="0.46"/>
      <path d="M 612 710 L 962 710" stroke="${palette.deep}" stroke-width="7" stroke-linecap="round" opacity="0.7"/>
      <path d="M 798 562 L 794 714" stroke="${palette.stroke}" stroke-width="1.6" opacity="0.45"/>
      <path d="M 1020 562 C 1008 618, 992 666, 968 708" fill="none" stroke="${palette.stroke}" stroke-width="1.6" opacity="0.42"/>
      <rect x="740" y="586" width="38" height="8" rx="4" fill="url(#chromeTrim)" opacity="0.88"/>
      <rect x="954" y="585" width="38" height="8" rx="4" fill="url(#chromeTrim)" opacity="0.88"/>

      <path d="M 588 558 C 590 538, 626 536, 632 552 C 634 562, 604 568, 588 558 Z"
            fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2"/>

      ${renderSideHeadlight(252, 594, variant.lampStyle)}
      ${renderSideTaillight(1352 + trunkExtend, 586, variant.lampStyle)}

      ${renderAlloyWheel(486, 716, 80, variant.wheelStyle)}
      ${renderAlloyWheel(1086, 716, 80, variant.wheelStyle)}
    `;
  } else if (bodyStyle === 'hatchback') {
    // Compact nimble short-overhang hatchback (scaled so it fills ~80% of width cleanly)
    scale = 1.3;
    translateY = 26;
    const roofFill = variant.roofTone === 'black-contrast' ? '#1e293b' : 'url(#paintHood)';

    rawCar = `
      <ellipse cx="800" cy="790" rx="510" ry="28" fill="url(#floorShadow)"/>
      <ellipse cx="800" cy="783" rx="440" ry="12" fill="#081629" opacity="0.28" filter="url(#softBlur)"/>
      <path d="M 414 730 C 420 632, 482 596, 534 596 C 586 596, 648 632, 654 730 Z" fill="#090e17"/>
      <path d="M 930 730 C 936 632, 998 596, 1050 596 C 1102 596, 1164 632, 1170 730 Z" fill="#090e17"/>
      <path d="M 366 718 L 1226 718 L 1208 738 L 384 738 Z" fill="#0f172a"/>

      <!-- Compact Hatchback Body (short hood + crisp upright rear hatch) -->
      <path d="M 314 672
               C 312 626, 336 584, 392 568
               L 512 544
               C 574 472, 648 430, 756 424
               L 1066 424
               C 1134 428, 1178 464, 1216 544
               L 1252 572
               C 1272 590, 1278 630, 1270 688
               C 1266 714, 1250 726, 1224 726
               L 1160 726
               C 1154 644, 1096 610, 1050 610
               C 1004 610, 946 644, 940 726
               L 644 726
               C 638 644, 580 610, 534 610
               C 488 610, 430 644, 424 726
               L 354 726
               C 326 724, 314 702, 314 672 Z"
            fill="url(#paintBody)" stroke="${palette.stroke}" stroke-width="2.4"/>

      <!-- Optional black contrast roof cap & sporty hatch spoiler -->
      <path d="M 654 446 C 690 430, 722 424, 756 424 L 1066 424 C 1106 426, 1132 436, 1152 454 L 654 454 Z" fill="${roofFill}"/>
      <path d="M 1058 424 L 1146 418 L 1158 440 L 1096 442 Z" fill="#0f172a"/>

      <!-- Hatchback Greenhouse -->
      <path d="M 548 544
               C 604 480, 670 446, 762 442
               L 1056 442
               C 1108 446, 1144 484, 1174 546
               L 548 544 Z"
            fill="url(#glassTint)" stroke="#334155" stroke-width="2"/>
      <path d="M 578 536 C 626 486, 680 454, 766 450 L 880 450 L 806 538 Z" fill="url(#glassSheen)"/>
      <path d="M 826 442 L 814 546" stroke="#0b1220" stroke-width="14"/>
      <path d="M 1034 444 L 1064 546" stroke="#0b1220" stroke-width="12"/>

      <path d="M 374 604 C 600 586, 960 578, 1244 584" fill="none" stroke="${palette.highlight}" stroke-width="2.5" opacity="0.45"/>
      <path d="M 656 706 L 928 706" stroke="${palette.deep}" stroke-width="7" stroke-linecap="round" opacity="0.72"/>
      <path d="M 814 548 L 810 710" stroke="${palette.stroke}" stroke-width="1.6" opacity="0.45"/>
      <rect x="756" y="576" width="36" height="8" rx="4" fill="url(#chromeTrim)" opacity="0.88"/>
      <rect x="970" y="574" width="36" height="8" rx="4" fill="url(#chromeTrim)" opacity="0.88"/>

      <path d="M 598 544 C 600 524, 636 522, 642 538 C 644 548, 614 554, 598 544 Z"
            fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2"/>

      ${renderSideHeadlight(322, 588, variant.lampStyle)}
      ${renderSideTaillight(1262, 578, variant.lampStyle)}

      ${renderAlloyWheel(534, 712, 78, variant.wheelStyle)}
      ${renderAlloyWheel(1050, 712, 78, variant.wheelStyle)}
    `;
  } else if (bodyStyle === 'suv') {
    // Elevated SUV with prominent roof rails, dark cladding & high ground clearance (~84% width)
    scale = 1.21;
    translateY = 26;
    const isSportSuv = variant.subVariant === 'sport';
    const dPillarX = isSportSuv ? 1136 : 1184;
    const rearGlassTopX = isSportSuv ? 1126 : 1172;
    const roofFill = variant.roofTone === 'black-contrast' ? '#1e293b' : 'url(#paintHood)';

    rawCar = `
      <ellipse cx="800" cy="802" rx="595" ry="30" fill="url(#floorShadow)"/>
      <ellipse cx="800" cy="795" rx="510" ry="13" fill="#081629" opacity="0.28" filter="url(#softBlur)"/>
      <path d="M 358 708 C 364 598, 434 558, 494 558 C 554 558, 624 598, 630 708 Z" fill="#090e17"/>
      <path d="M 958 708 C 964 598, 1034 558, 1094 558 C 1154 558, 1224 598, 1230 708 Z" fill="#090e17"/>
      <path d="M 300 692 L 1300 692 L 1280 716 L 320 716 Z" fill="#0f172a"/>

      <!-- Prominent Raised Silver SUV Roof Rails -->
      <rect x="644" y="366" width="${dPillarX - 624}" height="11" rx="5.5" fill="url(#chromeTrim)" stroke="#64748b" stroke-width="1.5"/>
      <rect x="684" y="376" width="16" height="22" rx="3" fill="#475569"/>
      <rect x="${Math.round((684 + dPillarX) / 2)}" y="376" width="14" height="20" rx="3" fill="#475569"/>
      <rect x="${dPillarX - 24}" y="376" width="16" height="22" rx="3" fill="#475569"/>

      <!-- Tall Elevated SUV Body Silhouette -->
      <path d="M 250 640
               C 248 574, 272 524, 336 510
               L 504 494
               C 564 424, 630 394, 718 390
               L ${dPillarX} 390
               C ${dPillarX + 66} 394, 1266 432, 1302 516
               L 1334 542
               C 1350 564, 1354 612, 1346 668
               C 1342 692, 1324 702, 1292 702
               L 1218 702
               C 1212 606, 1146 568, 1094 568
               C 1042 568, 976 606, 970 702
               L 618 702
               C 612 606, 546 568, 494 568
               C 442 568, 376 606, 370 702
               L 292 702
               C 264 700, 250 676, 250 640 Z"
            fill="url(#paintBody)" stroke="${palette.stroke}" stroke-width="2.4"/>

      <!-- Optional Black Contrast Roof & Rear Roof Spoiler -->
      <path d="M 636 410 C 668 396, 694 390, 718 390 L ${dPillarX} 390 L ${dPillarX + 42} 410 Z" fill="${roofFill}"/>
      <path d="M ${dPillarX - 8} 390 L ${dPillarX + 82} 386 L ${dPillarX + 94} 408 L ${dPillarX + 26} 410 Z" fill="#0f172a"/>

      <!-- SUV 3-Window Greenhouse -->
      <path d="M 542 496
               C 598 434, 654 408, 728 404
               L ${rearGlassTopX} 404
               C ${rearGlassTopX + 52} 408, 1236 446, 1264 502
               L 542 496 Z"
            fill="url(#glassTint)" stroke="#334155" stroke-width="2"/>
      <path d="M 574 488 C 622 440, 672 416, 738 412 L 876 412 L 798 490 Z" fill="url(#glassSheen)"/>
      <path d="M 818 404 L 806 498" stroke="#0b1220" stroke-width="16"/>
      <path d="M 1034 404 L 1050 500" stroke="#0b1220" stroke-width="14"/>
      ${
        variant.extraQuarterWindow
          ? `<path d="M ${rearGlassTopX + 10} 408 L 1222 500" stroke="#0b1220" stroke-width="16"/>`
          : `<path d="M ${rearGlassTopX - 18} 406 L 1204 500" stroke="#0b1220" stroke-width="26"/>`
      }
      ${
        variant.chromeBeltline
          ? `<path d="M 542 496 L 1264 502" stroke="url(#chromeTrim)" stroke-width="4" opacity="0.88"/>`
          : ''
      }

      <!-- Rugged Dark SUV Cladding & Wheel Arches -->
      <path d="M 356 702 C 362 596, 434 556, 494 556 C 554 556, 626 596, 632 702 L 614 702 C 608 612, 546 574, 494 574 C 442 574, 380 612, 374 702 Z" fill="#1e293b"/>
      <path d="M 956 702 C 962 596, 1034 556, 1094 556 C 1154 556, 1226 596, 1232 702 L 1214 702 C 1208 612, 1146 574, 1094 574 C 1042 574, 980 612, 974 702 Z" fill="#1e293b"/>
      <rect x="614" y="678" width="360" height="24" rx="6" fill="#1e293b"/>
      <rect x="630" y="685" width="328" height="6" rx="3" fill="url(#chromeTrim)" opacity="0.72"/>

      <path d="M 310 554 C 560 538, 1030 532, 1322 544" fill="none" stroke="${palette.highlight}" stroke-width="2.8" opacity="0.45"/>
      <path d="M 806 502 L 802 676" stroke="${palette.stroke}" stroke-width="1.6" opacity="0.45"/>
      <rect x="748" y="532" width="38" height="9" rx="4.5" fill="url(#chromeTrim)" opacity="0.88"/>
      <rect x="978" y="531" width="38" height="9" rx="4.5" fill="url(#chromeTrim)" opacity="0.88"/>

      <path d="M 594 496 C 598 472, 638 470, 646 488 C 648 500, 616 506, 594 496 Z"
            fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2"/>

      ${renderSideHeadlight(258, 540, variant.lampStyle)}
      ${renderSideTaillight(1338, 544, variant.lampStyle)}

      ${renderAlloyWheel(494, 706, 94, variant.wheelStyle)}
      ${renderAlloyWheel(1094, 706, 94, variant.wheelStyle)}
    `;
  } else if (bodyStyle === 'mpv') {
    // Tall Roof + Extra-Long Continuous 3-Row Greenhouse + Upright Tailgate (~84.5% width)
    scale = 1.21;
    translateY = 26;
    const isVip = variant.subVariant === 'executive';
    const roofY = isVip ? 342 : 362;
    const hoodX = isVip ? 424 : 454;

    rawCar = `
      <ellipse cx="800" cy="796" rx="600" ry="30" fill="url(#floorShadow)"/>
      <ellipse cx="800" cy="789" rx="525" ry="13" fill="#081629" opacity="0.28" filter="url(#softBlur)"/>
      <path d="M 352 728 C 358 626, 420 590, 476 590 C 532 590, 594 626, 600 728 Z" fill="#090e17"/>
      <path d="M 986 728 C 992 626, 1054 590, 1110 590 C 1166 590, 1228 626, 1234 728 Z" fill="#090e17"/>
      <path d="M 288 716 L 1316 716 L 1296 738 L 308 738 Z" fill="#0f172a"/>

      <!-- Tall MPV Silhouette with Long Roof & Upright Tailgate -->
      <path d="M 242 652
               C 240 584, 266 534, 324 510
               L ${hoodX} 482
               C ${hoodX + 54} ${roofY + 34}, ${hoodX + 114} ${roofY + 4}, ${hoodX + 196} ${roofY}
               L 1278 ${roofY}
               C 1320 ${roofY + 4}, 1344 402, 1352 496
               L 1360 662
               C 1360 702, 1344 724, 1310 724
               L 1224 724
               C 1218 638, 1160 602, 1110 602
               C 1060 602, 1002 638, 996 724
               L 590 724
               C 584 638, 526 602, 476 602
               C 426 602, 368 638, 362 724
               L 282 724
               C 254 720, 242 694, 242 652 Z"
            fill="url(#paintBody)" stroke="${palette.stroke}" stroke-width="2.4"/>

      <!-- Extra-Long 3-Row Continuous MPV Window Belt -->
      <path d="M ${hoodX + 32} 484
               C ${hoodX + 82} ${roofY + 44}, ${hoodX + 132} ${roofY + 18}, ${hoodX + 206} ${roofY + 14}
               L 1272 ${roofY + 14}
               C 1304 ${roofY + 18}, 1324 416, 1332 490
               L ${hoodX + 32} 484 Z"
            fill="url(#glassTint)" stroke="#334155" stroke-width="2"/>
      <path d="M ${hoodX + 60} 476 C ${hoodX + 104} ${roofY + 50}, ${hoodX + 150} ${roofY + 26}, ${hoodX + 214} ${roofY + 22} L 850 ${roofY + 22} L 764 478 Z" fill="url(#glassSheen)"/>
      <!-- 3 Full Side Windows (A/B/C/D pillars) -->
      <path d="M 744 ${roofY + 14} L 736 486" stroke="#0b1220" stroke-width="15"/>
      <path d="M 1034 ${roofY + 14} L 1038 488" stroke="#0b1220" stroke-width="15"/>
      <path d="M 1274 ${roofY + 18} L 1296 490" stroke="#0b1220" stroke-width="20"/>
      <!-- Prominent Chrome Window Surround for MPV distinction -->
      <path d="M ${hoodX + 32} 484 C ${hoodX + 82} ${roofY + 44}, ${hoodX + 132} ${roofY + 18}, ${hoodX + 206} ${roofY + 14} L 1272 ${roofY + 14}"
            fill="none" stroke="url(#chromeTrim)" stroke-width="4.5" opacity="0.88"/>
      ${
        isVip
          ? `<path d="M ${hoodX + 32} 484 L 740 486 L 768 468 L 1038 488 L 1332 490" fill="none" stroke="url(#chromeTrim)" stroke-width="4.5" opacity="0.92"/>`
          : ''
      }

      <!-- Sliding Door Track + Adjacent Front/Sliding Handles -->
      <path d="M 1040 526 L 1304 526" stroke="${palette.deep}" stroke-width="4.5" opacity="0.72"/>
      <path d="M 296 558 C 580 542, 1020 540, 1344 546" fill="none" stroke="${palette.highlight}" stroke-width="2.5" opacity="0.45"/>
      <path d="M 604 704 L 982 704" stroke="${palette.deep}" stroke-width="8" stroke-linecap="round" opacity="0.72"/>
      <path d="M 736 490 L 734 708" stroke="${palette.stroke}" stroke-width="1.6" opacity="0.45"/>
      <path d="M 1038 490 L 1038 708" stroke="${palette.stroke}" stroke-width="1.6" opacity="0.45"/>
      <rect x="684" y="528" width="38" height="8" rx="4" fill="url(#chromeTrim)" opacity="0.9"/>
      <rect x="758" y="528" width="38" height="8" rx="4" fill="url(#chromeTrim)" opacity="0.9"/>

      <path d="M ${hoodX + 86} 484 C ${hoodX + 90} 460, ${hoodX + 128} 458, ${hoodX + 136} 476 C ${hoodX + 138} 488, ${hoodX + 106} 494, ${hoodX + 86} 484 Z"
            fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2"/>

      ${renderSideHeadlight(252, 534, variant.lampStyle)}
      ${renderSideTaillight(1352, 514, variant.lampStyle)}

      ${renderAlloyWheel(476, 712, 84, variant.wheelStyle)}
      ${renderAlloyWheel(1110, 712, 84, variant.wheelStyle)}
    `;
  } else if (bodyStyle === 'pickup') {
    // Elevated 4x4 Pickup with Clear Open Rear Cargo Bed, Sports Bar, Running Board (~84.8% width)
    scale = 1.19;
    translateY = 24;
    rawCar = `
      <ellipse cx="800" cy="804" rx="610" ry="30" fill="url(#floorShadow)"/>
      <ellipse cx="800" cy="797" rx="530" ry="13" fill="#081629" opacity="0.28" filter="url(#softBlur)"/>
      <path d="M 322 696 C 328 580, 400 538, 464 538 C 528 538, 600 580, 606 696 Z" fill="#090e17"/>
      <path d="M 980 696 C 986 580, 1058 538, 1122 538 C 1186 538, 1258 580, 1264 696 Z" fill="#090e17"/>
      <path d="M 284 680 L 1318 680 L 1296 708 L 304 708 Z" fill="#0f172a"/>

      <!-- Prominent 4x4 Pickup Roll/Sports Bar Over Open Bed -->
      <path d="M 946 396 L 1022 396 L 1132 508 L 1100 508 L 1004 414 L 946 414 Z" fill="#1e293b"/>
      <line x1="1008" y1="414" x2="1008" y2="508" stroke="#334155" stroke-width="8"/>

      <!-- Double-Cab Pickup Body (Elevated Clearance + Distinct Open Rear Bed) -->
      <path d="M 226 620
               C 224 554, 248 506, 314 492
               L 502 480
               C 554 414, 612 384, 690 380
               L 924 380
               C 944 382, 954 396, 954 422
               L 954 508
               L 978 508
               L 978 498
               L 1352 502
               C 1370 506, 1376 528, 1374 570
               L 1368 656
               C 1366 678, 1350 690, 1322 690
               L 1252 690
               C 1246 588, 1178 548, 1122 548
               C 1066 548, 998 588, 992 690
               L 594 690
               C 588 588, 520 548, 464 548
               C 408 548, 340 588, 334 690
               L 264 690
               C 236 686, 226 662, 226 620 Z"
            fill="url(#paintBody)" stroke="${palette.stroke}" stroke-width="2.4"/>

      <!-- Bed Top Rail & Distinct Cab-to-Bed Separation -->
      <rect x="976" y="490" width="382" height="14" rx="4" fill="#1e293b"/>
      <rect x="954" y="504" width="24" height="176" fill="#090e17"/>

      <!-- Double-Cab Windows -->
      <path d="M 542 484
               C 588 424, 636 398, 700 394
               L 914 394
               C 928 396, 934 408, 934 428
               L 934 486
               L 542 484 Z"
            fill="url(#glassTint)" stroke="#334155" stroke-width="2"/>
      <path d="M 572 476 C 612 430, 652 406, 706 402 L 800 402 L 734 478 Z" fill="url(#glassSheen)"/>
      <path d="M 762 394 L 756 486" stroke="#0b1220" stroke-width="16"/>

      <!-- Chunky 4x4 Wheel Arch Cladding & Heavy Side Step -->
      <path d="M 320 690 C 326 578, 400 536, 464 536 C 528 536, 602 578, 608 690 L 590 690 C 584 594, 520 554, 464 554 C 408 554, 344 594, 338 690 Z" fill="#1e293b"/>
      <path d="M 978 690 C 984 578, 1058 536, 1122 536 C 1186 536, 1260 578, 1266 690 L 1248 690 C 1242 594, 1178 554, 1122 554 C 1066 554, 1002 594, 996 690 Z" fill="#1e293b"/>
      <rect x="594" y="684" width="396" height="22" rx="6" fill="#1e293b"/>
      <rect x="612" y="690" width="360" height="6" rx="3" fill="url(#chromeTrim)" opacity="0.78"/>

      <path d="M 756 490 L 754 678" stroke="${palette.stroke}" stroke-width="1.8" opacity="0.45"/>
      <rect x="700" y="520" width="38" height="9" rx="4.5" fill="url(#chromeTrim)" opacity="0.9"/>
      <rect x="876" y="520" width="38" height="9" rx="4.5" fill="url(#chromeTrim)" opacity="0.9"/>

      <path d="M 590 484 C 594 456, 634 454, 644 474 C 646 488, 612 494, 590 484 Z"
            fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2"/>

      ${renderSideHeadlight(234, 522, variant.lampStyle)}
      ${renderSideTaillight(1370, 526, variant.lampStyle, true)}
      <rect x="1334" y="646" width="46" height="34" rx="6" fill="#1e293b"/>

      ${renderAlloyWheel(464, 698, 102, variant.wheelStyle)}
      ${renderAlloyWheel(1122, 698, 102, variant.wheelStyle)}
    `;
  } else {
    // Low-Slung 2-Seat Open-Top Sports Roadster (Mazda MX-5, ~82% width)
    scale = 1.27;
    translateY = 38;
    rawCar = `
      <ellipse cx="800" cy="794" rx="540" ry="28" fill="url(#floorShadow)"/>
      <ellipse cx="800" cy="787" rx="465" ry="12" fill="#081629" opacity="0.28" filter="url(#softBlur)"/>
      <path d="M 378 734 C 384 636, 448 602, 502 602 C 556 602, 620 636, 626 734 Z" fill="#090e17"/>
      <path d="M 938 734 C 944 636, 1008 602, 1062 602 C 1116 602, 1180 636, 1186 734 Z" fill="#090e17"/>
      <path d="M 340 722 L 1260 722 L 1242 740 L 358 740 Z" fill="#0f172a"/>

      <!-- Open-Top Cockpit: Twin Chrome Roll Hoops + Sculpted Sports Seat + Steering Wheel -->
      <path d="M 884 548 C 884 488, 934 488, 934 548" fill="none" stroke="url(#chromeTrim)" stroke-width="12" stroke-linecap="round"/>
      <path d="M 926 548 C 926 496, 972 496, 972 548" fill="none" stroke="#94a3b8" stroke-width="10" stroke-linecap="round"/>
      <path d="M 830 568 L 856 492 C 864 476, 898 476, 904 496 L 918 568 Z" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>
      <path d="M 728 568 L 756 518" stroke="#0f172a" stroke-width="8" stroke-linecap="round"/>

      <!-- Steep Raked Roadster Windshield -->
      <path d="M 624 568 L 736 458 L 760 462 L 664 568 Z" fill="url(#glassTint)" stroke="#334155" stroke-width="2"/>
      <path d="M 624 568 L 736 458" stroke="${palette.base}" stroke-width="12" stroke-linecap="round"/>

      <!-- Low-Slung 2-Seat Roadster Body Silhouette -->
      <path d="M 276 686
               C 274 642, 304 600, 376 584
               L 618 564
               C 700 564, 886 566, 982 558
               L 1196 566
               C 1266 574, 1308 602, 1312 652
               L 1300 708
               C 1296 724, 1278 730, 1248 730
               L 1176 730
               C 1170 648, 1110 614, 1062 614
               C 1014 614, 954 648, 948 730
               L 616 730
               C 610 648, 550 614, 502 614
               C 454 614, 394 648, 388 730
               L 314 728
               C 286 726, 276 708, 276 686 Z"
            fill="url(#paintBody)" stroke="${palette.stroke}" stroke-width="2.4"/>

      <path d="M 358 614 C 540 594, 740 610, 956 594 C 1068 584, 1188 586, 1288 604"
            fill="none" stroke="${palette.highlight}" stroke-width="3" opacity="0.52"/>
      <path d="M 632 710 L 934 710" stroke="${palette.deep}" stroke-width="8" stroke-linecap="round" opacity="0.78"/>
      <path d="M 650 568 L 642 710" stroke="${palette.stroke}" stroke-width="1.6" opacity="0.45"/>
      <path d="M 946 564 C 938 624, 924 670, 906 710" fill="none" stroke="${palette.stroke}" stroke-width="1.6" opacity="0.45"/>
      <rect x="866" y="592" width="38" height="7" rx="3.5" fill="url(#chromeTrim)" opacity="0.88"/>

      <path d="M 676 560 C 680 540, 714 538, 720 554 C 722 564, 692 568, 676 560 Z"
            fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2"/>

      ${renderSideHeadlight(286, 608, variant.lampStyle)}
      ${renderSideTaillight(1304, 598, variant.lampStyle)}

      ${renderAlloyWheel(502, 714, 80, variant.wheelStyle)}
      ${renderAlloyWheel(1062, 714, 80, variant.wheelStyle)}
    `;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${LARGE_WIDTH}" height="${LARGE_HEIGHT}" viewBox="0 0 ${LARGE_WIDTH} ${LARGE_HEIGHT}">
  ${renderStudioBackdrop(palette, 804)}
  <g transform="translate(800, ${600 + translateY}) scale(${scale}) translate(-800, -600)">
    ${rawCar}
  </g>
</svg>`;
}

// ─── LARGE-SCALE SYMMETRICAL FRONT & REAR STUDIO VIEWS (01-front & 03-rear) ──

interface ElevationSpec {
  halfBodyW: number;
  halfRoofW: number;
  roofY: number;
  beltY: number;
  bumperBottomY: number;
  tireBottomY: number;
  tireW: number;
  grilleW: number;
  grilleH: number;
  hasRoofRails?: boolean;
  hasSkidPlate?: boolean;
  hasRollBar?: boolean;
  isOpenTop?: boolean;
  isMpv?: boolean;
}

const ELEVATION_SPECS: Record<CarBodyStyle, ElevationSpec> = {
  sedan: {
    halfBodyW: 368,
    halfRoofW: 248,
    roofY: 406,
    beltY: 544,
    bumperBottomY: 742,
    tireBottomY: 794,
    tireW: 92,
    grilleW: 290,
    grilleH: 88,
  },
  hatchback: {
    halfBodyW: 332,
    halfRoofW: 236,
    roofY: 386,
    beltY: 536,
    bumperBottomY: 744,
    tireBottomY: 794,
    tireW: 84,
    grilleW: 246,
    grilleH: 84,
  },
  suv: {
    halfBodyW: 382,
    halfRoofW: 274,
    roofY: 342,
    beltY: 506,
    bumperBottomY: 716,
    tireBottomY: 794,
    tireW: 108,
    grilleW: 306,
    grilleH: 108,
    hasRoofRails: true,
    hasSkidPlate: true,
  },
  mpv: {
    halfBodyW: 368,
    halfRoofW: 288,
    roofY: 314,
    beltY: 498,
    bumperBottomY: 734,
    tireBottomY: 794,
    tireW: 94,
    grilleW: 320,
    grilleH: 138,
    isMpv: true,
  },
  pickup: {
    halfBodyW: 394,
    halfRoofW: 276,
    roofY: 336,
    beltY: 492,
    bumperBottomY: 696,
    tireBottomY: 796,
    tireW: 118,
    grilleW: 326,
    grilleH: 112,
    hasSkidPlate: true,
    hasRollBar: true,
  },
  roadster: {
    halfBodyW: 374,
    halfRoofW: 240,
    roofY: 454,
    beltY: 572,
    bumperBottomY: 746,
    tireBottomY: 794,
    tireW: 98,
    grilleW: 296,
    grilleH: 74,
    isOpenTop: true,
  },
};

function renderFrontStudioView(
  bodyStyle: CarBodyStyle,
  palette: PaintPalette,
  variant: ModelVisualVariant
): string {
  const s = ELEVATION_SPECS[bodyStyle];
  const cx = 800;
  const leftX = cx - s.halfBodyW;
  const rightX = cx + s.halfBodyW;
  const roofL = cx - s.halfRoofW;
  const roofR = cx + s.halfRoofW;
  const tireL = leftX + 22;
  const tireR = rightX - 22 - s.tireW;

  const grilleTop = s.beltY + 46;
  const grilleL = cx - s.grilleW / 2;
  const grilleR = cx + s.grilleW / 2;
  const grilleBot = grilleTop + s.grilleH;

  const slatCount = s.isMpv ? 5 : 4;
  const slats: string[] = [];
  for (let i = 1; i <= slatCount; i++) {
    const sy = grilleTop + (s.grilleH / (slatCount + 1)) * i;
    const inset = (i / (slatCount + 1)) * 18;
    slats.push(
      `<line x1="${(grilleL + inset + 6).toFixed(1)}" y1="${sy.toFixed(1)}" x2="${(grilleR - inset - 6).toFixed(1)}" y2="${sy.toFixed(1)}" stroke="${s.isMpv || variant.chromeBeltline ? '#cbd5e1' : '#334155'}" stroke-width="${s.isMpv ? 4.5 : 3.5}" opacity="${s.isMpv ? 0.85 : 0.9}"/>`
    );
  }

  const upperCabin = s.isOpenTop
    ? `
      <path d="M ${cx - 178} ${s.beltY} C ${cx - 178} ${s.roofY - 4}, ${cx - 98} ${s.roofY - 4}, ${cx - 98} ${s.beltY}" fill="none" stroke="url(#chromeTrim)" stroke-width="11"/>
      <path d="M ${cx + 98} ${s.beltY} C ${cx + 98} ${s.roofY - 4}, ${cx + 178} ${s.roofY - 4}, ${cx + 178} ${s.beltY}" fill="none" stroke="url(#chromeTrim)" stroke-width="11"/>
      <rect x="${cx - 168}" y="${s.roofY + 26}" width="64" height="84" rx="22" fill="#1e293b"/>
      <rect x="${cx + 104}" y="${s.roofY + 26}" width="64" height="84" rx="22" fill="#1e293b"/>
      <path d="M ${leftX + 54} ${s.beltY + 2} L ${roofL} ${s.roofY} L ${roofR} ${s.roofY} L ${rightX - 54} ${s.beltY + 2} Z"
            fill="url(#glassTint)" stroke="${palette.base}" stroke-width="14" stroke-linejoin="round"/>
      <path d="M ${leftX + 94} ${s.beltY - 4} L ${roofL + 30} ${s.roofY + 12} L ${cx + 40} ${s.roofY + 12} L ${cx - 30} ${s.beltY - 4} Z" fill="url(#glassSheen)"/>
    `
    : `
      ${
        s.hasRoofRails
          ? `
            <rect x="${roofL + 16}" y="${s.roofY - 14}" width="18" height="20" rx="5" fill="#94a3b8"/>
            <rect x="${roofR - 34}" y="${s.roofY - 14}" width="18" height="20" rx="5" fill="#94a3b8"/>
          `
          : ''
      }
      ${
        s.hasRollBar
          ? `<path d="M ${roofL - 22} ${s.beltY} L ${roofL + 12} ${s.roofY + 22} L ${roofR - 12} ${s.roofY + 22} L ${roofR + 22} ${s.beltY}" fill="none" stroke="#1e293b" stroke-width="12"/>`
          : ''
      }
      <path d="M ${leftX + 44} ${s.beltY + 6}
               C ${leftX + 68} ${s.roofY + 54}, ${roofL - 22} ${s.roofY + 2}, ${roofL + 26} ${s.roofY}
               L ${roofR - 26} ${s.roofY}
               C ${roofR + 22} ${s.roofY + 2}, ${rightX - 68} ${s.roofY + 54}, ${rightX - 44} ${s.beltY + 6} Z"
            fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2.4"/>
      <path d="M ${leftX + 74} ${s.beltY + 2}
               C ${leftX + 94} ${s.roofY + 56}, ${roofL + 4} ${s.roofY + 20}, ${roofL + 36} ${s.roofY + 18}
               L ${roofR - 36} ${s.roofY + 18}
               C ${roofR - 4} ${s.roofY + 20}, ${rightX - 94} ${s.roofY + 56}, ${rightX - 74} ${s.beltY + 2} Z"
            fill="url(#glassTint)" stroke="#334155" stroke-width="2"/>
      <path d="M ${leftX + 108} ${s.beltY - 4} L ${roofL + 52} ${s.roofY + 24} L ${cx + 56} ${s.roofY + 24} L ${cx - 46} ${s.beltY - 4} Z" fill="url(#glassSheen)"/>
      <rect x="${cx - 28}" y="${s.roofY + 34}" width="56" height="14" rx="5" fill="#070d17"/>
    `;

  // Scale elevation to fill frame tightly (~75–82% width including mirrors, minimal empty margin)
  const scale = s.isMpv || s.hasRoofRails || s.hasRollBar ? 1.32 : 1.4;
  const offsetY = s.isMpv ? 56 : s.hasRoofRails || s.hasRollBar ? 42 : 24;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${LARGE_WIDTH}" height="${LARGE_HEIGHT}" viewBox="0 0 ${LARGE_WIDTH} ${LARGE_HEIGHT}">
  ${renderStudioBackdrop(palette, 834)}
  <g transform="translate(800, ${595 + offsetY}) scale(${scale}) translate(-800, -595)">
    <ellipse cx="${cx}" cy="${s.tireBottomY + 2}" rx="${s.halfBodyW + 76}" ry="28" fill="url(#floorShadow)"/>
    <ellipse cx="${cx}" cy="${s.tireBottomY - 4}" rx="${s.halfBodyW + 8}" ry="12" fill="#081629" opacity="0.30" filter="url(#softBlur)"/>

    <rect x="${tireL}" y="${s.bumperBottomY - 88}" width="${s.tireW}" height="${s.tireBottomY - (s.bumperBottomY - 88)}" rx="18" fill="#131922" stroke="#090d14" stroke-width="3"/>
    <rect x="${tireR}" y="${s.bumperBottomY - 88}" width="${s.tireW}" height="${s.tireBottomY - (s.bumperBottomY - 88)}" rx="18" fill="#131922" stroke="#090d14" stroke-width="3"/>
    <line x1="${tireL + 24}" y1="${s.bumperBottomY - 24}" x2="${tireL + 24}" y2="${s.tireBottomY - 8}" stroke="#1f2937" stroke-width="4"/>
    <line x1="${tireL + s.tireW - 24}" y1="${s.bumperBottomY - 24}" x2="${tireL + s.tireW - 24}" y2="${s.tireBottomY - 8}" stroke="#1f2937" stroke-width="4"/>
    <line x1="${tireR + 24}" y1="${s.bumperBottomY - 24}" x2="${tireR + 24}" y2="${s.tireBottomY - 8}" stroke="#1f2937" stroke-width="4"/>
    <line x1="${tireR + s.tireW - 24}" y1="${s.bumperBottomY - 24}" x2="${tireR + s.tireW - 24}" y2="${s.tireBottomY - 8}" stroke="#1f2937" stroke-width="4"/>

    <rect x="${leftX + 66}" y="${s.bumperBottomY - 12}" width="${s.halfBodyW * 2 - 132}" height="24" rx="8" fill="#0b1220"/>

    <path d="M ${leftX + 46} ${s.beltY - 6} L ${leftX - 38} ${s.beltY - 16} C ${leftX - 58} ${s.beltY - 14}, ${leftX - 62} ${s.beltY + 14}, ${leftX - 36} ${s.beltY + 20} L ${leftX + 34} ${s.beltY + 16} Z"
          fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2"/>
    <path d="M ${rightX - 46} ${s.beltY - 6} L ${rightX + 38} ${s.beltY - 16} C ${rightX + 58} ${s.beltY - 14}, ${rightX + 62} ${s.beltY + 14}, ${rightX + 36} ${s.beltY + 20} L ${rightX - 34} ${s.beltY + 16} Z"
          fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2"/>

    ${upperCabin}

    <path d="M ${leftX + 44} ${s.beltY}
             L ${rightX - 44} ${s.beltY}
             C ${rightX - 4} ${s.beltY + 14}, ${rightX + 8} ${s.beltY + 56}, ${rightX} ${s.bumperBottomY - 38}
             C ${rightX - 4} ${s.bumperBottomY - 10}, ${rightX - 24} ${s.bumperBottomY}, ${rightX - 66} ${s.bumperBottomY}
             L ${leftX + 66} ${s.bumperBottomY}
             C ${leftX + 24} ${s.bumperBottomY}, ${leftX + 4} ${s.bumperBottomY - 10}, ${leftX} ${s.bumperBottomY - 38}
             C ${leftX - 8} ${s.beltY + 56}, ${leftX + 4} ${s.beltY + 14}, ${leftX + 44} ${s.beltY} Z"
          fill="url(#paintBody)" stroke="${palette.stroke}" stroke-width="2.4"/>

    <path d="M ${leftX + 64} ${s.beltY + 8} L ${rightX - 64} ${s.beltY + 8} L ${rightX - 96} ${s.beltY + 42} L ${leftX + 96} ${s.beltY + 42} Z"
          fill="url(#paintCenterSheen)" opacity="0.42"/>
    <path d="M ${cx - 210} ${s.beltY + 6} L ${cx - 146} ${grilleTop - 4}" stroke="${palette.highlight}" stroke-width="3" opacity="0.52"/>
    <path d="M ${cx + 210} ${s.beltY + 6} L ${cx + 146} ${grilleTop - 4}" stroke="${palette.highlight}" stroke-width="3" opacity="0.52"/>

    <path d="M ${grilleL} ${grilleTop} L ${grilleR} ${grilleTop} L ${grilleR - 26} ${grilleBot} L ${grilleL + 26} ${grilleBot} Z"
          fill="url(#grilleDark)" stroke="url(#chromeTrim)" stroke-width="4" stroke-linejoin="round"/>
    ${slats.join('\n    ')}

    <path d="M ${leftX + 24} ${grilleTop + 6}
             C ${leftX + 66} ${grilleTop - 10}, ${grilleL - 12} ${grilleTop - 2}, ${grilleL - 4} ${grilleTop + 26}
             C ${leftX + 116} ${grilleTop + 44}, ${leftX + 44} ${grilleTop + 42}, ${leftX + 24} ${grilleTop + 6} Z"
          fill="url(#headlightGlow)" stroke="#94a3b8" stroke-width="2"/>
    <path d="M ${rightX - 24} ${grilleTop + 6}
             C ${rightX - 66} ${grilleTop - 10}, ${grilleR + 12} ${grilleTop - 2}, ${grilleR + 4} ${grilleTop + 26}
             C ${rightX - 116} ${grilleTop + 44}, ${rightX - 44} ${grilleTop + 42}, ${rightX - 24} ${grilleTop + 6} Z"
          fill="url(#headlightGlow)" stroke="#94a3b8" stroke-width="2"/>
    <path d="M ${leftX + 34} ${grilleTop + 14} C ${leftX + 86} ${grilleTop + 34}, ${grilleL - 36} ${grilleTop + 32}, ${grilleL - 12} ${grilleTop + 22}"
          fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M ${rightX - 34} ${grilleTop + 14} C ${rightX - 86} ${grilleTop + 34}, ${grilleR + 36} ${grilleTop + 32}, ${grilleR + 12} ${grilleTop + 22}"
          fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/>

    <path d="M ${leftX + 36} ${grilleBot - 16} L ${grilleL - 10} ${grilleBot - 6} L ${grilleL - 26} ${s.bumperBottomY - 22} L ${leftX + 54} ${s.bumperBottomY - 22} Z"
          fill="#0f172a" opacity="0.88"/>
    <path d="M ${rightX - 36} ${grilleBot - 16} L ${grilleR + 10} ${grilleBot - 6} L ${grilleR + 26} ${s.bumperBottomY - 22} L ${rightX - 54} ${s.bumperBottomY - 22} Z"
          fill="#0f172a" opacity="0.88"/>
    <circle cx="${leftX + 88}" cy="${s.bumperBottomY - 38}" r="10" fill="#e0f2fe" opacity="0.9"/>
    <circle cx="${rightX - 88}" cy="${s.bumperBottomY - 38}" r="10" fill="#e0f2fe" opacity="0.9"/>

    <path d="M ${grilleL + 10} ${s.bumperBottomY - 26} L ${grilleR - 10} ${s.bumperBottomY - 26} L ${grilleR - 28} ${s.bumperBottomY - 2} L ${grilleL + 28} ${s.bumperBottomY - 2} Z"
          fill="#0f172a"/>
    ${
      s.hasSkidPlate
        ? `<path d="M ${cx - 148} ${s.bumperBottomY - 16} L ${cx + 148} ${s.bumperBottomY - 16} L ${cx + 126} ${s.bumperBottomY + 4} L ${cx - 126} ${s.bumperBottomY + 4} Z" fill="url(#chromeTrim)" stroke="#64748b" stroke-width="1.5"/>`
        : ''
    }

    <rect x="${cx - 64}" y="${grilleBot - 14}" width="128" height="28" rx="4" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
  </g>
</svg>`;
}

function renderRearStudioView(
  bodyStyle: CarBodyStyle,
  palette: PaintPalette
): string {
  const s = ELEVATION_SPECS[bodyStyle];
  const cx = 800;
  const leftX = cx - s.halfBodyW;
  const rightX = cx + s.halfBodyW;
  const roofL = cx - s.halfRoofW;
  const roofR = cx + s.halfRoofW;
  const tireL = leftX + 22;
  const tireR = rightX - 22 - s.tireW;

  const tailY = s.beltY + 34;

  const upperRear = s.isOpenTop
    ? `
      <path d="M ${roofL + 12} ${s.roofY + 8} L ${roofR - 12} ${s.roofY + 8} L ${rightX - 66} ${s.beltY} L ${leftX + 66} ${s.beltY} Z"
            fill="url(#glassTint)" stroke="${palette.base}" stroke-width="10"/>
      <path d="M ${cx - 178} ${s.beltY} C ${cx - 178} ${s.roofY - 4}, ${cx - 98} ${s.roofY - 4}, ${cx - 98} ${s.beltY}" fill="none" stroke="url(#chromeTrim)" stroke-width="11"/>
      <path d="M ${cx + 98} ${s.beltY} C ${cx + 98} ${s.roofY - 4}, ${cx + 178} ${s.roofY - 4}, ${cx + 178} ${s.beltY}" fill="none" stroke="url(#chromeTrim)" stroke-width="11"/>
      <rect x="${cx - 168}" y="${s.roofY + 26}" width="64" height="84" rx="22" fill="#1e293b"/>
      <rect x="${cx + 104}" y="${s.roofY + 26}" width="64" height="84" rx="22" fill="#1e293b"/>
    `
    : `
      ${
        s.hasRoofRails
          ? `
            <rect x="${roofL + 16}" y="${s.roofY - 14}" width="18" height="20" rx="5" fill="#94a3b8"/>
            <rect x="${roofR - 34}" y="${s.roofY - 14}" width="18" height="20" rx="5" fill="#94a3b8"/>
          `
          : ''
      }
      <path d="M ${leftX + 44} ${s.beltY + 6}
               C ${leftX + 68} ${s.roofY + 54}, ${roofL - 22} ${s.roofY + 2}, ${roofL + 26} ${s.roofY}
               L ${roofR - 26} ${s.roofY}
               C ${roofR + 22} ${s.roofY + 2}, ${rightX - 68} ${s.roofY + 54}, ${rightX - 44} ${s.beltY + 6} Z"
            fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2.4"/>
      <path d="M ${leftX + 86} ${s.beltY - 2}
               C ${leftX + 102} ${s.roofY + 54}, ${roofL + 12} ${s.roofY + 22}, ${roofL + 42} ${s.roofY + 20}
               L ${roofR - 42} ${s.roofY + 20}
               C ${roofR - 12} ${s.roofY + 22}, ${rightX - 102} ${s.roofY + 54}, ${rightX - 86} ${s.beltY - 2} Z"
            fill="url(#glassTint)" stroke="#334155" stroke-width="2"/>
      <path d="M ${leftX + 114} ${s.beltY - 8} L ${roofL + 58} ${s.roofY + 26} L ${cx + 50} ${s.roofY + 26} L ${cx - 42} ${s.beltY - 8} Z" fill="url(#glassSheen)"/>
      <rect x="${cx - 56}" y="${s.roofY + 26}" width="112" height="7" rx="3.5" fill="#ef4444" opacity="0.9"/>
      ${
        s.hasRollBar
          ? `
            <path d="M ${leftX + 26} ${s.beltY + 2} L ${roofL + 8} ${s.roofY + 18} L ${roofR - 8} ${s.roofY + 18} L ${rightX - 26} ${s.beltY + 2}"
                  fill="none" stroke="#1e293b" stroke-width="14" stroke-linejoin="round"/>
            <rect x="${leftX + 20}" y="${s.beltY - 6}" width="${s.halfBodyW * 2 - 40}" height="14" rx="5" fill="#1e293b"/>
          `
          : ''
      }
    `;

  const scale = s.isMpv || s.hasRoofRails || s.hasRollBar ? 1.32 : 1.4;
  const offsetY = s.isMpv ? 56 : s.hasRoofRails || s.hasRollBar ? 42 : 24;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${LARGE_WIDTH}" height="${LARGE_HEIGHT}" viewBox="0 0 ${LARGE_WIDTH} ${LARGE_HEIGHT}">
  ${renderStudioBackdrop(palette, 834)}
  <g transform="translate(800, ${595 + offsetY}) scale(${scale}) translate(-800, -595)">
    <ellipse cx="${cx}" cy="${s.tireBottomY + 2}" rx="${s.halfBodyW + 76}" ry="28" fill="url(#floorShadow)"/>
    <ellipse cx="${cx}" cy="${s.tireBottomY - 4}" rx="${s.halfBodyW + 8}" ry="12" fill="#081629" opacity="0.30" filter="url(#softBlur)"/>

    <rect x="${tireL}" y="${s.bumperBottomY - 88}" width="${s.tireW}" height="${s.tireBottomY - (s.bumperBottomY - 88)}" rx="18" fill="#131922" stroke="#090d14" stroke-width="3"/>
    <rect x="${tireR}" y="${s.bumperBottomY - 88}" width="${s.tireW}" height="${s.tireBottomY - (s.bumperBottomY - 88)}" rx="18" fill="#131922" stroke="#090d14" stroke-width="3"/>
    <line x1="${tireL + 24}" y1="${s.bumperBottomY - 24}" x2="${tireL + 24}" y2="${s.tireBottomY - 8}" stroke="#1f2937" stroke-width="4"/>
    <line x1="${tireL + s.tireW - 24}" y1="${s.bumperBottomY - 24}" x2="${tireL + s.tireW - 24}" y2="${s.tireBottomY - 8}" stroke="#1f2937" stroke-width="4"/>
    <line x1="${tireR + 24}" y1="${s.bumperBottomY - 24}" x2="${tireR + 24}" y2="${s.tireBottomY - 8}" stroke="#1f2937" stroke-width="4"/>
    <line x1="${tireR + s.tireW - 24}" y1="${s.bumperBottomY - 24}" x2="${tireR + s.tireW - 24}" y2="${s.tireBottomY - 8}" stroke="#1f2937" stroke-width="4"/>

    <rect x="${leftX + 66}" y="${s.bumperBottomY - 12}" width="${s.halfBodyW * 2 - 132}" height="24" rx="8" fill="#0b1220"/>

    <path d="M ${leftX + 46} ${s.beltY - 6} L ${leftX - 38} ${s.beltY - 16} C ${leftX - 58} ${s.beltY - 14}, ${leftX - 62} ${s.beltY + 14}, ${leftX - 36} ${s.beltY + 20} L ${leftX + 34} ${s.beltY + 16} Z"
          fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2"/>
    <path d="M ${rightX - 46} ${s.beltY - 6} L ${rightX + 38} ${s.beltY - 16} C ${rightX + 58} ${s.beltY - 14}, ${rightX + 62} ${s.beltY + 14}, ${rightX + 36} ${s.beltY + 20} L ${rightX - 34} ${s.beltY + 16} Z"
          fill="url(#paintHood)" stroke="${palette.stroke}" stroke-width="2"/>

    ${upperRear}

    <path d="M ${leftX + 44} ${s.beltY}
             L ${rightX - 44} ${s.beltY}
             C ${rightX - 4} ${s.beltY + 14}, ${rightX + 8} ${s.beltY + 56}, ${rightX} ${s.bumperBottomY - 36}
             C ${rightX - 4} ${s.bumperBottomY - 10}, ${rightX - 24} ${s.bumperBottomY}, ${rightX - 66} ${s.bumperBottomY}
             L ${leftX + 66} ${s.bumperBottomY}
             C ${leftX + 24} ${s.bumperBottomY}, ${leftX + 4} ${s.bumperBottomY - 10}, ${leftX} ${s.bumperBottomY - 36}
             C ${leftX - 8} ${s.beltY + 56}, ${leftX + 4} ${s.beltY + 14}, ${leftX + 44} ${s.beltY} Z"
          fill="url(#paintBody)" stroke="${palette.stroke}" stroke-width="2.4"/>

    <path d="M ${leftX + 76} ${s.beltY + 12} L ${rightX - 76} ${s.beltY + 12}" stroke="${palette.highlight}" stroke-width="3.5" opacity="0.58"/>
    <path d="M ${leftX + 110} ${s.beltY + 16} L ${leftX + 132} ${s.bumperBottomY - 46} L ${rightX - 132} ${s.bumperBottomY - 46} L ${rightX - 110} ${s.beltY + 16}"
          fill="none" stroke="${palette.stroke}" stroke-width="1.6" opacity="0.4"/>

    ${
      s.hasRollBar
        ? `
          <rect x="${leftX + 26}" y="${tailY - 6}" width="54" height="106" rx="14" fill="url(#taillightGlow)" stroke="#7f1d1d" stroke-width="2"/>
          <rect x="${rightX - 80}" y="${tailY - 6}" width="54" height="106" rx="14" fill="url(#taillightGlow)" stroke="#7f1d1d" stroke-width="2"/>
          <rect x="${leftX + 42}" y="${tailY + 16}" width="18" height="62" rx="6" fill="#fecaca" opacity="0.82"/>
          <rect x="${rightX - 60}" y="${tailY + 16}" width="18" height="62" rx="6" fill="#fecaca" opacity="0.82"/>
        `
        : `
          <path d="M ${leftX + 20} ${tailY + 4}
                   C ${leftX + 64} ${tailY - 12}, ${cx - 140} ${tailY - 8}, ${cx - 120} ${tailY + 18}
                   C ${cx - 150} ${tailY + 42}, ${leftX + 46} ${tailY + 44}, ${leftX + 20} ${tailY + 4} Z"
                fill="url(#taillightGlow)" stroke="#7f1d1d" stroke-width="2"/>
          <path d="M ${rightX - 20} ${tailY + 4}
                   C ${rightX - 64} ${tailY - 12}, ${cx + 140} ${tailY - 8}, ${cx + 120} ${tailY + 18}
                   C ${cx + 150} ${tailY + 42}, ${rightX - 46} ${tailY + 44}, ${rightX - 20} ${tailY + 4} Z"
                fill="url(#taillightGlow)" stroke="#7f1d1d" stroke-width="2"/>
          <rect x="${leftX + 40}" y="${tailY + 13}" width="${s.halfBodyW * 2 - 80}" height="6" rx="3" fill="#ef4444" opacity="0.88"/>
          <rect x="${leftX + 52}" y="${tailY + 15}" width="160" height="2.5" rx="1.2" fill="#fecaca" opacity="0.9"/>
          <rect x="${rightX - 212}" y="${tailY + 15}" width="160" height="2.5" rx="1.2" fill="#fecaca" opacity="0.9"/>
        `
    }

    <path d="M ${cx - 98} ${tailY + 56} L ${cx + 98} ${tailY + 56} L ${cx + 88} ${tailY + 104} L ${cx - 88} ${tailY + 104} Z"
          fill="${palette.shade}" opacity="0.55"/>
    <rect x="${cx - 68}" y="${tailY + 66}" width="136" height="30" rx="4" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>

    <path d="M ${leftX + 56} ${s.bumperBottomY - 46} L ${rightX - 56} ${s.bumperBottomY - 46} L ${rightX - 78} ${s.bumperBottomY} L ${leftX + 78} ${s.bumperBottomY} Z"
          fill="#141c29"/>
    <rect x="${leftX + 76}" y="${s.bumperBottomY - 38}" width="64" height="8" rx="4" fill="#dc2626" opacity="0.86"/>
    <rect x="${rightX - 140}" y="${s.bumperBottomY - 38}" width="64" height="8" rx="4" fill="#dc2626" opacity="0.86"/>
    <rect x="${leftX + 108}" y="${s.bumperBottomY - 22}" width="66" height="16" rx="8" fill="url(#chromeTrim)" stroke="#334155" stroke-width="2"/>
    <rect x="${rightX - 174}" y="${s.bumperBottomY - 22}" width="66" height="16" rx="8" fill="url(#chromeTrim)" stroke="#334155" stroke-width="2"/>
    <rect x="${leftX + 120}" y="${s.bumperBottomY - 18}" width="42" height="8" rx="4" fill="#090d14"/>
    <rect x="${rightX - 162}" y="${s.bumperBottomY - 18}" width="42" height="8" rx="4" fill="#090d14"/>
    ${
      s.hasSkidPlate
        ? `<rect x="${cx - 124}" y="${s.bumperBottomY - 18}" width="248" height="14" rx="5" fill="url(#chromeTrim)" opacity="0.72"/>`
        : ''
    }
  </g>
</svg>`;
}

export function computeCarRenderHash(car: SeedCarRecord): string {
  const variant = getModelVariant(car);
  const payload = JSON.stringify({
    version: GENERATOR_VERSION,
    slug: car.slug,
    bodyStyle: car.bodyStyle,
    paintHex: car.paintHex,
    trimHex: car.trimHex ?? null,
    variant,
    large: [LARGE_WIDTH, LARGE_HEIGHT],
    thumb: [THUMB_WIDTH, THUMB_HEIGHT],
    quality: WEBP_QUALITY,
  });
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

interface DemoManifest {
  version: string;
  entries: Record<string, string>;
}

function loadManifest(): DemoManifest {
  try {
    const raw = fs.readFileSync(MANIFEST_PATH, 'utf8');
    const parsed = JSON.parse(raw) as DemoManifest;
    if (parsed && typeof parsed.entries === 'object') {
      return parsed;
    }
  } catch {
    // fresh manifest
  }
  return { version: GENERATOR_VERSION, entries: {} };
}

async function generateForCar(
  car: SeedCarRecord,
  force: boolean,
  manifest: DemoManifest
): Promise<{
  slug: string;
  skipped: boolean;
  sizes: {
    front: number;
    frontThumb: number;
    side: number;
    sideThumb: number;
    rear: number;
  };
}> {
  const carDir = path.join(OUTPUT_ROOT, car.slug);
  const frontPath = path.join(carDir, '01-front.webp');
  const frontThumbPath = path.join(carDir, '01-front-thumb.webp');
  const sidePath = path.join(carDir, '02-side.webp');
  const sideThumbPath = path.join(carDir, '02-side-thumb.webp');
  const rearPath = path.join(carDir, '03-rear.webp');

  const expectedHash = computeCarRenderHash(car);
  const allExist =
    fs.existsSync(frontPath) &&
    fs.existsSync(frontThumbPath) &&
    fs.existsSync(sidePath) &&
    fs.existsSync(sideThumbPath) &&
    fs.existsSync(rearPath);

  if (!force && allExist && manifest.entries[car.slug] === expectedHash) {
    return {
      slug: car.slug,
      skipped: true,
      sizes: {
        front: fs.statSync(frontPath).size,
        frontThumb: fs.statSync(frontThumbPath).size,
        side: fs.statSync(sidePath).size,
        sideThumb: fs.statSync(sideThumbPath).size,
        rear: fs.statSync(rearPath).size,
      },
    };
  }

  fs.mkdirSync(carDir, { recursive: true });
  const palette = buildPalette(car.paintHex);
  const variant = getModelVariant(car);

  const frontSvg = Buffer.from(renderFrontStudioView(car.bodyStyle, palette, variant));
  const sideSvg = Buffer.from(renderSideView(car.bodyStyle, palette, variant));
  const rearSvg = Buffer.from(renderRearStudioView(car.bodyStyle, palette));

  const [frontBuf, frontThumbBuf, sideBuf, sideThumbBuf, rearBuf] = await Promise.all([
    sharp(frontSvg)
      .resize(LARGE_WIDTH, LARGE_HEIGHT)
      .webp({ quality: WEBP_QUALITY, effort: 5 })
      .toBuffer(),
    sharp(frontSvg)
      .resize(THUMB_WIDTH, THUMB_HEIGHT)
      .webp({ quality: WEBP_QUALITY, effort: 5 })
      .toBuffer(),
    sharp(sideSvg)
      .resize(LARGE_WIDTH, LARGE_HEIGHT)
      .webp({ quality: WEBP_QUALITY, effort: 5 })
      .toBuffer(),
    sharp(sideSvg)
      .resize(THUMB_WIDTH, THUMB_HEIGHT)
      .webp({ quality: WEBP_QUALITY, effort: 5 })
      .toBuffer(),
    sharp(rearSvg)
      .resize(LARGE_WIDTH, LARGE_HEIGHT)
      .webp({ quality: WEBP_QUALITY, effort: 5 })
      .toBuffer(),
  ]);

  fs.writeFileSync(frontPath, frontBuf);
  fs.writeFileSync(frontThumbPath, frontThumbBuf);
  fs.writeFileSync(sidePath, sideBuf);
  fs.writeFileSync(sideThumbPath, sideThumbBuf);
  fs.writeFileSync(rearPath, rearBuf);

  manifest.entries[car.slug] = expectedHash;

  return {
    slug: car.slug,
    skipped: false,
    sizes: {
      front: frontBuf.length,
      frontThumb: frontThumbBuf.length,
      side: sideBuf.length,
      sideThumb: sideThumbBuf.length,
      rear: rearBuf.length,
    },
  };
}

async function main() {
  const force = process.argv.includes('--force');
  fs.mkdirSync(OUTPUT_ROOT, { recursive: true });
  const manifest = loadManifest();

  let generatedCount = 0;
  let skippedCount = 0;
  let maxLarge = 0;
  let maxThumb = 0;
  let totalBytes = 0;

  for (const car of SEED_ALL_CARS) {
    const res = await generateForCar(car, force, manifest);
    if (res.skipped) skippedCount++;
    else generatedCount++;

    maxLarge = Math.max(maxLarge, res.sizes.front, res.sizes.side, res.sizes.rear);
    maxThumb = Math.max(maxThumb, res.sizes.frontThumb, res.sizes.sideThumb);
    totalBytes +=
      res.sizes.front +
      res.sizes.frontThumb +
      res.sizes.side +
      res.sizes.sideThumb +
      res.sizes.rear;

    console.log(
      `${res.skipped ? 'SKIP' : 'GEN '} ${car.slug.padEnd(28)} (${car.bodyStyle.padEnd(9)}) | front=${(res.sizes.front / 1024).toFixed(1)}KB side=${(res.sizes.side / 1024).toFixed(1)}KB sideThumb=${(res.sizes.sideThumb / 1024).toFixed(1)}KB rear=${(res.sizes.rear / 1024).toFixed(1)}KB`
    );
  }

  manifest.version = GENERATOR_VERSION;
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');

  console.log('\nSummary (v3.0.0):');
  console.log(`  Cars processed : ${SEED_ALL_CARS.length} (${generatedCount} generated, ${skippedCount} cached/skipped)`);
  console.log(`  Max large WebP : ${(maxLarge / 1024).toFixed(1)} KB (target < 150 KB)`);
  console.log(`  Max thumb WebP : ${(maxThumb / 1024).toFixed(1)} KB (target < 60 KB)`);
  console.log(`  Total size     : ${(totalBytes / 1024 / 1024).toFixed(2)} MB across ${SEED_ALL_CARS.length * 5} files`);
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  (process.argv[1].endsWith('generate-demo-car-images.ts') ||
    process.argv[1].endsWith('generate-demo-car-images.js'));

if (isDirectExecution) {
  main().catch((err) => {
    console.error('Demo image generation failed:', err);
    process.exit(1);
  });
}
