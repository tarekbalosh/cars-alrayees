import sharp, { type Metadata } from 'sharp';
import type { CarImageAngle } from '@/core/domain';

export type PhotoPrivacyWarningCode =
  | 'POSSIBLE_LICENSE_PLATE'
  | 'POSSIBLE_WATERMARK_METADATA'
  | 'POSSIBLE_WATERMARK_OVERLAY';

export interface PhotoPrivacyWarning {
  code: PhotoPrivacyWarningCode;
  severity: 'warning';
  messageEn: string;
  messageAr: string;
  details?: string;
}

export interface PhotoPrivacyInspection {
  warnings: PhotoPrivacyWarning[];
  hasLicensePlateWarning: boolean;
  hasWatermarkWarning: boolean;
}

const WATERMARK_VENDOR_PATTERNS: readonly RegExp[] = [
  /shutterstock/i,
  /getty\s*images?/i,
  /istockphoto/i,
  /adobe\s*stock/i,
  /\balamy\b/i,
  /dreamstime/i,
  /\b123rf\b/i,
  /depositphotos/i,
  /vecteezy/i,
  /\bwatermark(ed)?\b/i,
  /carlist\.my/i,
  /mudah\.my/i,
  /\bwapcar\b/i,
  /paultan\.org/i,
  /\bcarsome\b/i,
];

const ANALYSIS_WIDTH = 600;
const ANALYSIS_HEIGHT = 400;

function scanMetadataForWatermarks(metadata: Metadata): string | null {
  const chunks: string[] = [];
  if (metadata.exif) chunks.push(metadata.exif.toString('latin1'));
  if (metadata.xmp) chunks.push(metadata.xmp.toString('utf8'));
  if (metadata.iptc) chunks.push(metadata.iptc.toString('latin1'));

  if (chunks.length === 0) return null;
  const combined = chunks.join(' ');
  for (const pattern of WATERMARK_VENDOR_PATTERNS) {
    const match = combined.match(pattern);
    if (match) {
      return match[0];
    }
  }
  return null;
}

function regionHorizontalStrokeStats(
  gray: Uint8Array,
  imgW: number,
  x0: number,
  y0: number,
  w: number,
  h: number
): {
  strongEdgeRatio: number;
  meanAbsDx: number;
  p90: number;
  p10: number;
  transitionRows: number;
} {
  let strongEdges = 0;
  let totalPairs = 0;
  let sumDx = 0;
  let transitionRows = 0;
  const hist = new Uint32Array(256);
  let pixelCount = 0;

  for (let y = y0; y < y0 + h; y++) {
    const rowOffset = y * imgW;
    let rowTransitions = 0;
    for (let x = x0; x < x0 + w; x++) {
      const val = gray[rowOffset + x];
      hist[val]++;
      pixelCount++;
      if (x + 1 < x0 + w) {
        const dx = Math.abs(gray[rowOffset + x + 1] - val);
        sumDx += dx;
        totalPairs++;
        if (dx >= 45) {
          strongEdges++;
          rowTransitions++;
        }
      }
    }
    if (rowTransitions >= 8) {
      transitionRows++;
    }
  }

  const p10Target = Math.floor(pixelCount * 0.1);
  const p90Target = Math.floor(pixelCount * 0.9);
  let cumulative = 0;
  let p10 = 0;
  let p90 = 255;
  let foundP10 = false;
  for (let v = 0; v < 256; v++) {
    cumulative += hist[v];
    if (!foundP10 && cumulative >= p10Target) {
      p10 = v;
      foundP10 = true;
    }
    if (cumulative >= p90Target) {
      p90 = v;
      break;
    }
  }

  return {
    strongEdgeRatio: totalPairs > 0 ? strongEdges / totalPairs : 0,
    meanAbsDx: totalPairs > 0 ? sumDx / totalPairs : 0,
    p90,
    p10,
    transitionRows,
  };
}

/**
 * Heuristic check for a crisp, unblurred license plate in the lower-middle
 * bumper zone of exterior shots (`FRONT`, `REAR`, `SIDE`).
 *
 * Unblurred plates exhibit a distinct horizontal rectangular band with dense
 * vertical character strokes (high horizontal transitions across multiple rows)
 * and strong bimodal luminance contrast (dark background + bright characters,
 * or white plate + dark characters). Blurred plates lose those sharp transitions.
 */
function detectUnblurredLicensePlate(
  gray: Uint8Array,
  imgW: number,
  imgH: number
): string | null {
  const minX = Math.floor(imgW * 0.18);
  const maxX = Math.floor(imgW * 0.82);
  const minY = Math.floor(imgH * 0.48);
  const maxY = Math.floor(imgH * 0.88);

  const winW = 92;
  const winH = 22;
  const stepX = 12;
  const stepY = 8;

  for (let y = minY; y + winH <= maxY; y += stepY) {
    for (let x = minX; x + winW <= maxX; x += stepX) {
      const inner = regionHorizontalStrokeStats(gray, imgW, x, y, winW, winH);
      const contrast = inner.p90 - inner.p10;

      // Require strong character-like stroke density + high bimodal contrast
      if (
        contrast >= 115 &&
        inner.strongEdgeRatio >= 0.11 &&
        inner.meanAbsDx >= 16 &&
        inner.transitionRows >= Math.floor(winH * 0.45)
      ) {
        // Verify it stands out as a localized plate rectangle vs a busy gravel/grille texture
        const aboveY = Math.max(0, y - 14);
        const belowY = Math.min(imgH - 14, y + winH + 2);
        const above = regionHorizontalStrokeStats(gray, imgW, x, aboveY, winW, 12);
        const below = regionHorizontalStrokeStats(gray, imgW, x, belowY, winW, 12);
        const surroundEdge = (above.strongEdgeRatio + below.strongEdgeRatio) / 2;

        if (inner.strongEdgeRatio >= surroundEdge * 1.9 + 0.04) {
          const pctX = Math.round(((x + winW / 2) / imgW) * 100);
          const pctY = Math.round(((y + winH / 2) / imgH) * 100);
          return `lower-center zone (~${pctX}% x, ~${pctY}% y, contrast=${contrast}, strokes=${(inner.strongEdgeRatio * 100).toFixed(1)}%)`;
        }
      }
    }
  }

  return null;
}

/**
 * Heuristic check for visible text/logo watermark overlays placed in corners
 * (where dealer badges, stock logos, or portal watermarks typically appear).
 */
function detectCornerWatermarkOverlay(
  gray: Uint8Array,
  imgW: number,
  imgH: number
): string | null {
  const boxW = Math.floor(imgW * 0.22);
  const boxH = Math.floor(imgH * 0.11);
  const padX = Math.floor(imgW * 0.015);
  const padY = Math.floor(imgH * 0.015);

  const corners = [
    {
      name: 'bottom-right',
      x: imgW - boxW - padX,
      y: imgH - boxH - padY,
      refX: imgW - boxW - padX,
      refY: imgH - boxH * 2 - padY * 2,
    },
    {
      name: 'bottom-left',
      x: padX,
      y: imgH - boxH - padY,
      refX: padX,
      refY: imgH - boxH * 2 - padY * 2,
    },
    {
      name: 'top-right',
      x: imgW - boxW - padX,
      y: padY,
      refX: imgW - boxW - padX,
      refY: padY * 2 + boxH,
    },
    {
      name: 'top-left',
      x: padX,
      y: padY,
      refX: padX,
      refY: padY * 2 + boxH,
    },
  ];

  for (const corner of corners) {
    const stats = regionHorizontalStrokeStats(gray, imgW, corner.x, corner.y, boxW, boxH);
    const refStats = regionHorizontalStrokeStats(
      gray,
      imgW,
      corner.refX,
      corner.refY,
      boxW,
      boxH
    );

    const contrast = stats.p90 - stats.p10;
    const isSharpOverlayOverSmoothBg =
      contrast >= 85 &&
      stats.strongEdgeRatio >= 0.055 &&
      stats.transitionRows >= 5 &&
      stats.strongEdgeRatio >= refStats.strongEdgeRatio * 2.5 + 0.035 &&
      refStats.strongEdgeRatio <= 0.045;

    if (isSharpOverlayOverSmoothBg) {
      return `${corner.name} corner (edge density ${(stats.strongEdgeRatio * 100).toFixed(1)}% vs adjacent ${(refStats.strongEdgeRatio * 100).toFixed(1)}%)`;
    }
  }

  return null;
}

/**
 * Runs local automated privacy & licensing checks on a raw car photo buffer:
 * 1. Scans EXIF/XMP/IPTC metadata for known stock/portal watermark signatures.
 * 2. Scans corners for superimposed watermark text/logo overlays.
 * 3. For exterior angles (`FRONT`, `REAR`, `SIDE`), scans lower-center regions
 *    for crisp, unblurred license plates that should be blurred manually before import.
 */
export async function inspectCarPhotoForPrivacyAndWatermarks(
  inputBuffer: Buffer,
  angle: CarImageAngle
): Promise<PhotoPrivacyInspection> {
  const warnings: PhotoPrivacyWarning[] = [];

  let metadata: Metadata;
  try {
    metadata = await sharp(inputBuffer).metadata();
  } catch {
    return {
      warnings,
      hasLicensePlateWarning: false,
      hasWatermarkWarning: false,
    };
  }

  const vendorMatch = scanMetadataForWatermarks(metadata);
  if (vendorMatch) {
    warnings.push({
      code: 'POSSIBLE_WATERMARK_METADATA',
      severity: 'warning',
      messageEn: `Metadata mentions stock/portal source ("${vendorMatch}"). Verify copyright & remove watermarked files before publishing.`,
      messageAr: `بيانات الصورة تشير إلى مصدر/علامة مائية ("${vendorMatch}"). تحقق من الترخيص وتأكد من خلوها من العلامات المائية قبل النشر.`,
      details: vendorMatch,
    });
  }

  try {
    const { data, info } = await sharp(inputBuffer)
      .rotate()
      .resize(ANALYSIS_WIDTH, ANALYSIS_HEIGHT, { fit: 'fill' })
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const gray = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);

    const watermarkCorner = detectCornerWatermarkOverlay(gray, info.width, info.height);
    if (watermarkCorner) {
      warnings.push({
        code: 'POSSIBLE_WATERMARK_OVERLAY',
        severity: 'warning',
        messageEn: `Possible visible watermark or logo overlay detected in ${watermarkCorner}. Verify image licensing and cleanliness before publishing.`,
        messageAr: `تم رصد علامة مائية أو شعار محتمل في ${watermarkCorner}. يُرجى التحقق من نظافة الصورة وترخيصها قبل النشر.`,
        details: watermarkCorner,
      });
    }

    if (angle === 'FRONT' || angle === 'REAR' || angle === 'SIDE') {
      const plateHit = detectUnblurredLicensePlate(gray, info.width, info.height);
      if (plateHit) {
        warnings.push({
          code: 'POSSIBLE_LICENSE_PLATE',
          severity: 'warning',
          messageEn: `Possible clear license plate detected (${plateHit}). Blur the license plate manually before importing.`,
          messageAr: `يُحتمل وجود لوحة ترقيم واضحة (${plateHit}). يُرجى طمس اللوحة يدويًا قبل الاستيراد حفاظًا على الخصوصية.`,
          details: plateHit,
        });
      }
    }
  } catch {
    // Pixel inspection failure should never crash validation; metadata checks still apply.
  }

  return {
    warnings,
    hasLicensePlateWarning: warnings.some((w) => w.code === 'POSSIBLE_LICENSE_PLATE'),
    hasWatermarkWarning: warnings.some(
      (w) =>
        w.code === 'POSSIBLE_WATERMARK_METADATA' ||
        w.code === 'POSSIBLE_WATERMARK_OVERLAY'
    ),
  };
}
