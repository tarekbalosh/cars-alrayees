'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Crosshair,
  GripVertical,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CarGallery } from '@/components/features/cars/CarGallery';
import { BilingualField } from '@/components/admin/BilingualField';
import type { CarImage, CarImageAngle, CarImageSource } from '@/core/domain';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import type { UploadImageWarning } from '@/lib/car-image-upload';
import {
  CAR_IMAGE_ANGLE_LABELS,
  CAR_IMAGE_ANGLES,
  CAR_IMAGE_SOURCE_LABELS,
  CAR_IMAGE_SOURCES,
  MAX_CAR_IMAGES,
  MIN_ACCEPTED_UPLOAD_HEIGHT,
  MIN_ACCEPTED_UPLOAD_WIDTH,
  MIN_RECOMMENDED_CAR_IMAGES,
  MIN_UPLOAD_HEIGHT,
  MIN_UPLOAD_WIDTH,
  sanitizeCarSlug,
} from '@/lib/car-images';
import { createCar, updateCar, type CarImagePayload } from './actions';

export interface CarFormInitialImage {
  id: string;
  carId: string;
  url: string;
  publicId: string | null;
  altEn: string | null;
  altAr: string | null;
  angle: CarImageAngle;
  sortOrder: number;
  isPrimary: boolean;
  isIllustrative?: boolean;
  source?: CarImageSource;
  author?: string | null;
  license?: string | null;
  sourceUrl?: string | null;
  attributionRequired?: boolean;
  blurDataUrl?: string | null;
}

export interface CarFormInitialData {
  id: string;
  brand: string;
  model: string;
  year: number;
  slug: string;
  categoryId: string;
  descriptionEn: string;
  descriptionAr: string;
  transmission: string;
  fuelType: string;
  seats: number;
  doors: number;
  engine: string;
  luggageCapacity: number;
  isAvailable: boolean;
  pricing: {
    dailyRate: number;
    weeklyRate: number;
    monthlyRate: number;
    securityDeposit: number;
  } | null;
  images: CarFormInitialImage[];
}

interface UploadStats {
  originalWidth: number;
  originalHeight: number;
  originalBytes: number;
  finalWidth: number;
  finalHeight: number;
  finalBytes: number;
  thumbWidth: number;
  thumbHeight: number;
}

interface EditableImage {
  clientKey: string;
  id?: string;
  url: string;
  publicId: string | null;
  altEn: string;
  altAr: string;
  angle: CarImageAngle;
  isIllustrative: boolean;
  source: CarImageSource;
  author: string;
  license: string;
  sourceUrl: string;
  attributionRequired: boolean;
  blurDataUrl: string | null;
  uploadStats?: UploadStats;
  warnings?: UploadImageWarning[];
}

interface StagedUploadItem {
  key: string;
  file: File;
  previewUrl: string;
  focalX: number;
  focalY: number;
}

const DEFAULT_ANGLE_SEQUENCE: CarImageAngle[] = [
  'FRONT',
  'SIDE',
  'REAR',
  'INTERIOR',
  'DETAIL',
];

function formatTemplate(
  template: string,
  values: Record<string, string | number>
): string {
  return Object.entries(values).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
    template
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function createDefaultAltEn(
  brand: string,
  model: string,
  year: string,
  angle: CarImageAngle
): string {
  const title =
    [brand.trim(), model.trim(), year.trim()].filter(Boolean).join(' ') ||
    'Vehicle';
  return `${title} - ${CAR_IMAGE_ANGLE_LABELS[angle].en}`;
}

async function translateAltEnToAr(altEn: string): Promise<string | null> {
  try {
    const res = await fetch('/api/admin/translate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        text: altEn,
        direction: 'en-to-ar',
        fieldType: 'alt',
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { translatedText?: string };
    return data.translatedText?.trim() || null;
  } catch {
    return null;
  }
}

export function CarForm({
  categories,
  lang,
  initialData,
  copy,
  bilingualCopy,
  availableLabel,
  unavailableLabel,
}: {
  categories: { id: string; nameEn: string; nameAr: string }[];
  lang: Locale;
  initialData?: CarFormInitialData;
  copy: Dictionary['admin']['cars']['form'];
  bilingualCopy: Dictionary['admin']['bilingual'];
  availableLabel: string;
  unavailableLabel: string;
}) {
  const router = useRouter();
  const locale: Locale = lang === 'ar' ? 'ar' : 'en';
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<
    Array<{ fileName?: string; message: string }>
  >([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const [brand, setBrand] = useState(initialData?.brand ?? '');
  const [model, setModel] = useState(initialData?.model ?? '');
  const [year, setYear] = useState(
    initialData?.year ? String(initialData.year) : ''
  );
  const [descriptionEn, setDescriptionEn] = useState(
    initialData?.descriptionEn ?? ''
  );
  const [descriptionAr, setDescriptionAr] = useState(
    initialData?.descriptionAr ?? ''
  );

  const [stagedFiles, setStagedFiles] = useState<StagedUploadItem[]>([]);
  const stagedRef = useRef<StagedUploadItem[]>([]);

  useEffect(() => {
    stagedRef.current = stagedFiles;
  }, [stagedFiles]);

  useEffect(() => {
    return () => {
      for (const item of stagedRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const [images, setImages] = useState<EditableImage[]>(() => {
    if (!initialData?.images?.length) return [];
    return [...initialData.images]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((img, idx) => ({
        clientKey: img.id || `existing-${idx}`,
        id: img.id,
        url: img.url,
        publicId: img.publicId,
        altEn: img.altEn ?? '',
        altAr: img.altAr ?? '',
        angle: img.angle ?? 'FRONT',
        isIllustrative: img.isIllustrative ?? false,
        source: img.source ?? 'OWN',
        author: img.author ?? '',
        license: img.license ?? '',
        sourceUrl: img.sourceUrl ?? '',
        attributionRequired: img.attributionRequired ?? false,
        blurDataUrl: img.blurDataUrl ?? null,
      }));
  });

  const targetCarSlug = useMemo(() => {
    if (initialData?.slug) return initialData.slug;
    return sanitizeCarSlug(`${brand}-${model}-${year}`);
  }, [initialData?.slug, brand, model, year]);

  const previewCarId = initialData?.id ?? 'preview-car';
  const previewTitle =
    [brand.trim(), model.trim(), year.trim()].filter(Boolean).join(' ') ||
    copy.vehiclePreview;

  const previewGalleryImages: CarImage[] = useMemo(
    () =>
      images.map((img, idx) => ({
        id: img.id ?? img.clientKey,
        carId: previewCarId,
        url: img.url,
        publicId: img.publicId,
        altEn: img.altEn,
        altAr: img.altAr || img.altEn,
        angle: img.angle,
        sortOrder: idx,
        isPrimary: idx === 0,
        isIllustrative: img.isIllustrative,
        source: img.source,
        author: img.author || null,
        license: img.license || null,
        sourceUrl: img.sourceUrl || null,
        attributionRequired: img.attributionRequired,
        blurDataUrl: img.blurDataUrl,
        createdAt: new Date(),
      })),
    [images, previewCarId]
  );

  const resolveUploadErrorMessage = (body: {
    error?: string;
    errorCode?: string;
    details?: Record<string, string | number>;
  }) => {
    if (body.errorCode) {
      const templates = copy.uploadErrors as Record<string, string>;
      const template = templates[body.errorCode];
      if (template) {
        return formatTemplate(template, body.details ?? {});
      }
    }
    return body.error || copy.uploadFailed;
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setUploadErrors([]);
    setFormError(null);

    const remainingSlots = MAX_CAR_IMAGES - images.length - stagedFiles.length;
    if (remainingSlots <= 0) {
      setUploadErrors([
        {
          message: formatTemplate(copy.maxImagesError, {
            max: MAX_CAR_IMAGES,
          }),
        },
      ]);
      e.target.value = '';
      return;
    }

    const picked = Array.from(fileList).slice(0, remainingSlots);
    const nextStaged: StagedUploadItem[] = picked.map((file, idx) => ({
      key: `stage-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      focalX: 0.5,
      focalY: 0.5,
    }));

    setStagedFiles((prev) => [...prev, ...nextStaged]);

    if (fileList.length > remainingSlots) {
      setUploadErrors([
        {
          message: formatTemplate(copy.partialLimitError, {
            count: remainingSlots,
            max: MAX_CAR_IMAGES,
          }),
        },
      ]);
    }
    e.target.value = '';
  };

  const updateStagedFocal = (key: string, focalX: number, focalY: number) => {
    const fx = Math.max(0, Math.min(1, focalX));
    const fy = Math.max(0, Math.min(1, focalY));
    setStagedFiles((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, focalX: fx, focalY: fy } : item
      )
    );
  };

  const removeStagedItem = (key: string) => {
    setStagedFiles((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.key !== key);
    });
  };

  const clearStagedQueue = () => {
    for (const item of stagedFiles) {
      URL.revokeObjectURL(item.previewUrl);
    }
    setStagedFiles([]);
  };

  const processStagedUploads = async () => {
    if (stagedFiles.length === 0) return;

    setUploadErrors([]);
    setFormError(null);
    setIsUploading(true);

    const errors: Array<{ fileName?: string; message: string }> = [];
    const uploaded: EditableImage[] = [];

    try {
      for (let i = 0; i < stagedFiles.length; i++) {
        const staged = stagedFiles[i];
        const nextIdx = images.length + uploaded.length;
        const suggestedAngle =
          DEFAULT_ANGLE_SEQUENCE[nextIdx % DEFAULT_ANGLE_SEQUENCE.length];

        const uploadForm = new FormData();
        uploadForm.append('file', staged.file);
        uploadForm.append('carSlug', targetCarSlug);
        uploadForm.append('angle', suggestedAngle);
        uploadForm.append('focalX', String(staged.focalX));
        uploadForm.append('focalY', String(staged.focalY));

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: uploadForm,
        });

        const body = (await res.json()) as {
          url?: string;
          secure_url?: string;
          publicId?: string | null;
          public_id?: string | null;
          blurDataUrl?: string | null;
          width?: number;
          height?: number;
          bytes?: number;
          thumbWidth?: number;
          thumbHeight?: number;
          originalWidth?: number;
          originalHeight?: number;
          originalBytes?: number;
          warnings?: UploadImageWarning[];
          error?: string;
          errorCode?: string;
          details?: Record<string, string | number>;
        };

        if (!res.ok) {
          errors.push({
            fileName: staged.file.name,
            message: resolveUploadErrorMessage(body),
          });
          continue;
        }

        const uploadedUrl = body.url || body.secure_url;
        if (!uploadedUrl) {
          errors.push({
            fileName: staged.file.name,
            message: copy.invalidUploadUrl,
          });
          continue;
        }

        const defaultAltEn = createDefaultAltEn(
          brand,
          model,
          year,
          suggestedAngle
        );
        const translatedAltAr = await translateAltEnToAr(defaultAltEn);

        uploaded.push({
          clientKey: `upload-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
          url: uploadedUrl,
          publicId: body.publicId ?? body.public_id ?? null,
          altEn: defaultAltEn,
          altAr: translatedAltAr ?? '',
          angle: suggestedAngle,
          isIllustrative: false,
          source: 'OWN',
          author: '',
          license: '',
          sourceUrl: '',
          attributionRequired: false,
          blurDataUrl: body.blurDataUrl ?? null,
          uploadStats:
            body.originalWidth && body.originalHeight && body.width && body.height
              ? {
                  originalWidth: body.originalWidth,
                  originalHeight: body.originalHeight,
                  originalBytes: body.originalBytes ?? staged.file.size,
                  finalWidth: body.width,
                  finalHeight: body.height,
                  finalBytes: body.bytes ?? 0,
                  thumbWidth: body.thumbWidth ?? 800,
                  thumbHeight: body.thumbHeight ?? 533,
                }
              : undefined,
          warnings: body.warnings ?? [],
        });
      }

      if (uploaded.length > 0) {
        setImages((prev) => [...prev, ...uploaded]);
      }

      clearStagedQueue();

      if (errors.length > 0) {
        setUploadErrors(errors);
      }
    } catch (err) {
      setUploadErrors([
        {
          message:
            err instanceof Error ? err.message : copy.unexpectedUploadError,
        },
      ]);
    } finally {
      setIsUploading(false);
    }
  };

  const moveImage = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= images.length || fromIndex === toIndex) return;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const updateImageField = (
    index: number,
    field: 'angle' | 'altEn' | 'altAr' | 'source' | 'license',
    value: string
  ) => {
    setImages((prev) =>
      prev.map((img, i) =>
        i === index
          ? {
              ...img,
              [field]:
                field === 'angle'
                  ? (value as CarImageAngle)
                  : field === 'source'
                    ? (value as CarImageSource)
                    : value,
            }
          : img
      )
    );
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const missingAltIndex = images.findIndex(
      (img) => img.altEn.trim().length < 2
    );
    if (missingAltIndex !== -1) {
      setFormError(
        formatTemplate(copy.missingAltError, { index: missingAltIndex + 1 })
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData(e.currentTarget);
      const data = Object.fromEntries(formData.entries()) as Record<
        string,
        string
      >;
      data.descriptionEn = descriptionEn;
      data.descriptionAr = descriptionAr;

      const payload: CarImagePayload[] = images.map((img, idx) => ({
        id: img.id,
        url: img.url,
        publicId: img.publicId,
        altEn: img.altEn.trim(),
        altAr: img.altAr.trim() || null,
        angle: img.angle,
        sortOrder: idx,
        isPrimary: idx === 0,
        isIllustrative: img.isIllustrative,
        source: img.source,
        author: img.author.trim() || null,
        license: img.license.trim() || null,
        sourceUrl: img.sourceUrl.trim() || null,
        attributionRequired: img.attributionRequired,
        blurDataUrl: img.blurDataUrl,
      }));

      if (initialData) {
        await updateCar(initialData.id, data, payload);
      } else {
        await createCar(data, payload);
      }

      router.push(`/${locale}/admin/cars`);
      router.refresh();
    } catch (error) {
      console.error(error);
      setFormError(
        error instanceof Error ? error.message : copy.saveFailed
      );
      setIsSubmitting(false);
    }
  };

  const hasFewerThanRecommended = images.length < MIN_RECOMMENDED_CAR_IMAGES;

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="brand">{copy.brand}</Label>
          <Input
            id="brand"
            name="brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            required
            placeholder={copy.brandPlaceholder}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="model">{copy.model}</Label>
          <Input
            id="model"
            name="model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            required
            placeholder={copy.modelPlaceholder}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="year">{copy.year}</Label>
          <Input
            id="year"
            name="year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            type="number"
            required
            placeholder={copy.yearPlaceholder}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="categoryId">{copy.category}</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={initialData?.categoryId?.toString() || ''}
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">{copy.selectCategory}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {locale === 'ar'
                  ? `${c.nameAr} (${c.nameEn})`
                  : `${c.nameEn} (${c.nameAr})`}
              </option>
            ))}
          </select>
        </div>

        {/* Bidirectional Auto-Translated Descriptions */}
        <BilingualField
          idPrefix="car-description"
          fieldType="description"
          multiline
          nameEn="descriptionEn"
          nameAr="descriptionAr"
          labelEn={copy.descriptionEn}
          labelAr={copy.descriptionAr}
          valueEn={descriptionEn}
          valueAr={descriptionAr}
          onChangeEn={setDescriptionEn}
          onChangeAr={setDescriptionAr}
          requiredEn
          requiredAr
          disabled={isSubmitting}
          copy={bilingualCopy}
          className="md:col-span-2"
        />

        <div className="space-y-2">
          <Label htmlFor="transmission">{copy.transmission}</Label>
          <select
            id="transmission"
            name="transmission"
            defaultValue={initialData?.transmission || 'AUTOMATIC'}
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
          >
            <option value="AUTOMATIC">{copy.automatic}</option>
            <option value="MANUAL">{copy.manual}</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fuelType">{copy.fuelType}</Label>
          <select
            id="fuelType"
            name="fuelType"
            defaultValue={initialData?.fuelType || 'PETROL'}
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
          >
            <option value="PETROL">{copy.petrol}</option>
            <option value="DIESEL">{copy.diesel}</option>
            <option value="HYBRID">{copy.hybrid}</option>
            <option value="ELECTRIC">{copy.electric}</option>
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="seats">{copy.seats}</Label>
          <Input
            id="seats"
            name="seats"
            defaultValue={initialData?.seats || ''}
            type="number"
            required
            placeholder="5"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="doors">{copy.doors}</Label>
          <Input
            id="doors"
            name="doors"
            defaultValue={initialData?.doors || ''}
            type="number"
            required
            placeholder="4"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="engine">{copy.engine}</Label>
          <Input
            id="engine"
            name="engine"
            defaultValue={initialData?.engine || ''}
            required
            placeholder={copy.enginePlaceholder}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="luggageCapacity">{copy.luggageCapacity}</Label>
          <Input
            id="luggageCapacity"
            name="luggageCapacity"
            defaultValue={initialData?.luggageCapacity || ''}
            type="number"
            required
            placeholder="3"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="dailyRate">{copy.dailyRate}</Label>
          <Input
            id="dailyRate"
            name="dailyRate"
            defaultValue={initialData?.pricing?.dailyRate ?? ''}
            type="number"
            step="0.01"
            required
            placeholder="150"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="weeklyRate">{copy.weeklyRate}</Label>
          <Input
            id="weeklyRate"
            name="weeklyRate"
            defaultValue={initialData?.pricing?.weeklyRate ?? ''}
            type="number"
            step="0.01"
            required
            placeholder="900"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="monthlyRate">{copy.monthlyRate}</Label>
          <Input
            id="monthlyRate"
            name="monthlyRate"
            defaultValue={initialData?.pricing?.monthlyRate ?? ''}
            type="number"
            step="0.01"
            required
            placeholder="3000"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="securityDeposit">{copy.securityDeposit}</Label>
          <Input
            id="securityDeposit"
            name="securityDeposit"
            defaultValue={initialData?.pricing?.securityDeposit ?? ''}
            type="number"
            step="0.01"
            required
            placeholder="1000"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="isAvailable">{copy.status}</Label>
          <select
            id="isAvailable"
            name="isAvailable"
            defaultValue={
              initialData ? String(initialData.isAvailable) : 'true'
            }
            required
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
          >
            <option value="true">{availableLabel}</option>
            <option value="false">{unavailableLabel}</option>
          </select>
        </div>

        {/* Dedicated Per-Car Media Manager */}
        <div className="space-y-5 md:col-span-2 border-t border-border pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-heading text-lg font-bold text-foreground">
                {copy.galleryTitle} ({images.length}/{MAX_CAR_IMAGES})
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                {formatTemplate(copy.galleryHint, {
                  min: MIN_RECOMMENDED_CAR_IMAGES,
                  max: MAX_CAR_IMAGES,
                  minAcceptedWidth: MIN_ACCEPTED_UPLOAD_WIDTH,
                  minAcceptedHeight: MIN_ACCEPTED_UPLOAD_HEIGHT,
                  width: MIN_UPLOAD_WIDTH,
                  height: MIN_UPLOAD_HEIGHT,
                })}{' '}
                <code
                  dir="ltr"
                  className="rounded bg-muted px-1 py-0.5 text-[11px] inline-block"
                >
                  cars/{targetCarSlug}/
                </code>
              </p>
            </div>
            <Badge variant={hasFewerThanRecommended ? 'warning' : 'success'}>
              {hasFewerThanRecommended
                ? formatTemplate(copy.missingPhotosBadge, {
                    count: images.length,
                    min: MIN_RECOMMENDED_CAR_IMAGES,
                  })
                : formatTemplate(copy.photosReady, { count: images.length })}
            </Badge>
          </div>

          {hasFewerThanRecommended && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-soft/70 p-4 text-sm text-warning-soft-foreground"
            >
              <AlertTriangle
                className="size-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold">
                  {formatTemplate(copy.fewerPhotosTitle, {
                    min: MIN_RECOMMENDED_CAR_IMAGES,
                  })}
                </p>
                <p className="text-xs leading-relaxed opacity-90">
                  {copy.fewerPhotosBody}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-primary/40 bg-primary/5 px-4 py-2.5 text-sm font-semibold text-primary hover:bg-primary/10 transition-colors">
              <Upload className="size-4" aria-hidden="true" />
              <span>
                {isUploading ? copy.uploadingPhotos : copy.uploadPhotos}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                multiple
                onChange={handleFileSelect}
                disabled={
                  isSubmitting ||
                  isUploading ||
                  images.length + stagedFiles.length >= MAX_CAR_IMAGES
                }
                className="sr-only"
              />
            </label>
            <span className="text-xs text-muted-foreground">
              {copy.reorderHint}
            </span>
          </div>

          {/* Pre-Upload 3:2 Focal-Point Preview & Staging Queue */}
          {stagedFiles.length > 0 && (
            <div className="rounded-2xl border border-primary/25 bg-primary/5 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Crosshair
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                    <span>{copy.cropPreview.title}</span>
                  </h4>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {copy.cropPreview.hint}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearStagedQueue}
                    disabled={isUploading}
                  >
                    {copy.cropPreview.cancelStaging}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={processStagedUploads}
                    disabled={isUploading}
                    className="gap-1.5"
                  >
                    <Upload className="size-3.5" aria-hidden="true" />
                    <span>
                      {isUploading
                        ? copy.uploadingPhotos
                        : formatTemplate(copy.cropPreview.processAndUpload, {
                            count: stagedFiles.length,
                          })}
                    </span>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {stagedFiles.map((staged) => (
                  <div
                    key={staged.key}
                    className="rounded-xl border border-border bg-card p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <bdi
                        dir="ltr"
                        className="text-xs font-mono font-semibold truncate"
                      >
                        {staged.file.name}
                      </bdi>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {formatFileSize(staged.file.size)}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => removeStagedItem(staged.key)}
                          disabled={isUploading}
                          aria-label={copy.cropPreview.removeFromQueue}
                        >
                          <X className="size-3.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Interactive 3:2 Focal-Point Preview Frame */}
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const fx = (e.clientX - rect.left) / rect.width;
                        const fy = (e.clientY - rect.top) / rect.height;
                        updateStagedFocal(staged.key, fx, fy);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          updateStagedFocal(staged.key, 0.5, 0.5);
                        }
                      }}
                      className="relative aspect-[3/2] w-full overflow-hidden rounded-lg border border-border bg-muted cursor-crosshair select-none"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={staged.previewUrl}
                        alt={staged.file.name}
                        className="h-full w-full object-cover pointer-events-none"
                        style={{
                          objectPosition: `${Math.round(staged.focalX * 100)}% ${Math.round(staged.focalY * 100)}%`,
                        }}
                      />
                      {/* Crosshair Marker */}
                      <div
                        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 size-6 rounded-full border-2 border-white bg-primary/50 shadow-md ring-2 ring-primary/40"
                        style={{
                          left: `${Math.round(staged.focalX * 100)}%`,
                          top: `${Math.round(staged.focalY * 100)}%`,
                        }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { label: copy.cropPreview.center, x: 0.5, y: 0.5 },
                          { label: copy.cropPreview.top, x: 0.5, y: 0.2 },
                          { label: copy.cropPreview.bottom, x: 0.5, y: 0.8 },
                          { label: copy.cropPreview.left, x: 0.2, y: 0.5 },
                          { label: copy.cropPreview.right, x: 0.8, y: 0.5 },
                        ] as const
                      ).map((preset) => {
                        const isSelected =
                          Math.abs(staged.focalX - preset.x) < 0.05 &&
                          Math.abs(staged.focalY - preset.y) < 0.05;
                        return (
                          <Button
                            key={preset.label}
                            type="button"
                            size="xs"
                            variant={isSelected ? 'default' : 'outline'}
                            disabled={isUploading}
                            onClick={() =>
                              updateStagedFocal(staged.key, preset.x, preset.y)
                            }
                            className="h-6 px-2 text-[11px]"
                          >
                            {preset.label}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {uploadErrors.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive-soft p-3.5 text-xs font-medium text-destructive-soft-foreground space-y-1.5"
            >
              {uploadErrors.map((err, idx) => (
                <div key={idx} className="leading-relaxed">
                  {err.fileName && (
                    <>
                      <bdi dir="ltr" className="font-mono font-bold">
                        {err.fileName}
                      </bdi>
                      <span>: </span>
                    </>
                  )}
                  <span>{err.message}</span>
                </div>
              ))}
            </div>
          )}

          {images.length > 0 && (
            <div className="space-y-3">
              {images.map((img, index) => (
                <div
                  key={img.clientKey}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null) {
                      moveImage(dragIndex, index);
                      setDragIndex(null);
                    }
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className="rounded-xl border border-border bg-surface-subtle/50 p-3.5 space-y-3 transition-colors hover:border-primary/30"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[auto_112px_1fr_auto] items-start gap-4">
                    <div className="flex sm:flex-col items-center gap-1 text-muted-foreground">
                      <span
                        className="cursor-grab active:cursor-grabbing p-1"
                        title={copy.dragToReorder}
                      >
                        <GripVertical className="size-4" aria-hidden="true" />
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={index === 0}
                        onClick={() => moveImage(index, index - 1)}
                        aria-label={copy.moveUp}
                      >
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={index === images.length - 1}
                        onClick={() => moveImage(index, index + 1)}
                        aria-label={copy.moveDown}
                      >
                        <ArrowDown className="size-3.5" />
                      </Button>
                    </div>

                    <div className="relative aspect-[3/2] w-28 overflow-hidden rounded-lg border border-border bg-background shrink-0">
                      <Image
                        src={img.url}
                        alt={img.altEn || `#${index + 1}`}
                        fill
                        sizes="112px"
                        className="object-cover"
                      />
                      {index === 0 && (
                        <span className="absolute inset-x-0 bottom-0 bg-primary/90 py-0.5 text-center text-[10px] font-bold text-primary-foreground">
                          {copy.primaryBadge}
                        </span>
                      )}
                    </div>

                    <div className="space-y-3 min-w-0">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label
                            htmlFor={`angle-${img.clientKey}`}
                            className="text-xs"
                          >
                            {copy.angle}
                          </Label>
                          <select
                            id={`angle-${img.clientKey}`}
                            value={img.angle}
                            onChange={(e) =>
                              updateImageField(index, 'angle', e.target.value)
                            }
                            className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                          >
                            {CAR_IMAGE_ANGLES.map((angle) => (
                              <option key={angle} value={angle}>
                                {CAR_IMAGE_ANGLE_LABELS[angle][locale]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <Label
                            htmlFor={`source-${img.clientKey}`}
                            className="text-xs"
                          >
                            {copy.imageSource}
                          </Label>
                          <select
                            id={`source-${img.clientKey}`}
                            value={img.source}
                            onChange={(e) =>
                              updateImageField(index, 'source', e.target.value)
                            }
                            className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                          >
                            {CAR_IMAGE_SOURCES.map((src) => (
                              <option key={src} value={src}>
                                {CAR_IMAGE_SOURCE_LABELS[src][locale]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <Label
                            htmlFor={`license-${img.clientKey}`}
                            className="text-xs"
                          >
                            {copy.license}
                          </Label>
                          <Input
                            id={`license-${img.clientKey}`}
                            value={img.license}
                            onChange={(e) =>
                              updateImageField(index, 'license', e.target.value)
                            }
                            placeholder={copy.licensePlaceholder}
                            className="h-9 text-xs"
                          />
                        </div>
                      </div>

                      {/* Bidirectional Auto-Translated Alt Text */}
                      <BilingualField
                        idPrefix={`alt-${img.clientKey}`}
                        fieldType="alt"
                        compact
                        labelEn={copy.altEn}
                        labelAr={copy.altAr}
                        placeholderEn={copy.altEnPlaceholder}
                        placeholderAr={copy.altArPlaceholder}
                        valueEn={img.altEn}
                        valueAr={img.altAr}
                        onChangeEn={(val) =>
                          updateImageField(index, 'altEn', val)
                        }
                        onChangeAr={(val) =>
                          updateImageField(index, 'altAr', val)
                        }
                        requiredEn
                        disabled={isSubmitting}
                        copy={bilingualCopy}
                      />
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeImage(index)}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      aria-label={copy.removePhoto}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>

                  {/* Before/After Processing Metrics */}
                  {img.uploadStats && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        <span>{copy.cropPreview.exifStripped}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5">
                        <span>{copy.cropPreview.dimensionsLabel}:</span>
                        <bdi dir="ltr" className="font-mono font-semibold">
                          {img.uploadStats.originalWidth}×
                          {img.uploadStats.originalHeight} →{' '}
                          {img.uploadStats.finalWidth}×
                          {img.uploadStats.finalHeight}
                        </bdi>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5">
                        <span>{copy.cropPreview.sizeLabel}:</span>
                        <bdi dir="ltr" className="font-mono font-semibold">
                          {formatFileSize(img.uploadStats.originalBytes)} →{' '}
                          {formatFileSize(img.uploadStats.finalBytes)}
                        </bdi>
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5">
                        {copy.cropPreview.thumbReady} (
                        <bdi dir="ltr" className="font-mono">
                          {img.uploadStats.thumbWidth}×
                          {img.uploadStats.thumbHeight}
                        </bdi>
                        )
                      </span>
                    </div>
                  )}

                  {/* Non-Blocking Quality, Thumbnail, License Plate & Watermark Warnings */}
                  {img.warnings && img.warnings.length > 0 && (
                    <div
                      role="status"
                      className="space-y-1.5 border-t border-border/60 pt-2.5"
                    >
                      {img.warnings.map((w, wIdx) => (
                        <div
                          key={`${w.code}-${wIdx}`}
                          className="flex items-start gap-2 rounded-lg border border-warning/35 bg-warning-soft/75 px-3 py-2 text-xs text-warning-soft-foreground"
                        >
                          {w.code === 'POSSIBLE_LICENSE_PLATE' ||
                          w.code === 'POSSIBLE_WATERMARK_METADATA' ||
                          w.code === 'POSSIBLE_WATERMARK_OVERLAY' ? (
                            <ShieldAlert
                              className="size-4 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <AlertTriangle
                              className="size-4 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {locale === 'ar' ? w.messageAr : w.messageEn}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Live Customer Gallery Preview */}
          <div className="space-y-2 rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold tracking-wider text-muted-foreground">
                {copy.previewTitle}
              </p>
              <span className="text-xs text-muted-foreground">
                {previewTitle}
              </span>
            </div>
            <div className="max-w-xl">
              <CarGallery
                carId={previewCarId}
                images={previewGalleryImages}
                carTitle={previewTitle}
                lang={locale}
              />
            </div>
          </div>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive-soft p-4 text-sm font-medium text-destructive-soft-foreground"
        >
          {formError}
        </div>
      )}

      <div className="flex justify-end gap-3 border-t pt-6">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={isSubmitting || isUploading}
        >
          {copy.cancel}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || isUploading || stagedFiles.length > 0}
        >
          {isSubmitting ? copy.saving : copy.saveCar}
        </Button>
      </div>
    </form>
  );
}
