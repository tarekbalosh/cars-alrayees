'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Info,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Save,
  Scale,
  Share2,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import type { CompanySettingsAuditEntry } from '@/lib/company-settings';
import type { LegalTodoItem } from '@/config/legal';
import {
  ALLOWED_BRAND_ASSETS,
  buildGoogleMapsHref,
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppUrl,
  COUNTRY_DIAL_OPTIONS,
  getActiveSocialLinks,
  getLocalizedAddress,
  getLocalizedBrandName,
  getLocalizedBusinessHours,
  getLocalizedShortDescription,
  isValidE164Phone,
  LEGAL_SENSITIVE_FIELDS,
  normalizePhoneToE164,
  splitPhoneByDialCode,
  validateCompanySettingsInput,
  type CompanySettingsData,
  type CompanySettingsFieldKey,
  type CompanyValidationErrorCode,
} from '@/lib/company-settings-validation';
import { BilingualField } from '@/components/admin/BilingualField';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { siteConfig } from '@/config/site';

interface CompanySettingsClientProps {
  lang: Locale;
  copy: Dictionary['admin']['settings']['company'];
  bilingualCopy: Dictionary['admin']['bilingual'];
  initialSettings: CompanySettingsData;
  initialAuditLogs: CompanySettingsAuditEntry[];
  initialUnresolvedLegalTodos: LegalTodoItem[];
}

interface FormState {
  brandNameEn: string;
  brandNameAr: string;
  legalName: string;
  ssmNumber: string;
  shortDescriptionEn: string;
  shortDescriptionAr: string;
  whatsappNumber: string;
  workshopWhatsappNumber: string;
  phoneNumber: string;
  email: string;
  dpoEmail: string;
  addressEn: string;
  addressAr: string;
  city: string;
  state: string;
  country: string;
  googleMapsUrl: string;
  latitude: string;
  longitude: string;
  businessHoursEn: string;
  businessHoursAr: string;
  facebookUrl: string;
  instagramUrl: string;
  twitterUrl: string;
  tiktokUrl: string;
  youtubeUrl: string;
  logoUrl: string;
  logoDarkUrl: string;
  faviconUrl: string;
}

function toFormState(s: CompanySettingsData): FormState {
  return {
    brandNameEn: s.brandNameEn ?? '',
    brandNameAr: s.brandNameAr ?? '',
    legalName: s.legalName ?? '',
    ssmNumber: s.ssmNumber ?? '',
    shortDescriptionEn: s.shortDescriptionEn ?? '',
    shortDescriptionAr: s.shortDescriptionAr ?? '',
    whatsappNumber: s.whatsappNumber ?? '',
    workshopWhatsappNumber: s.workshopWhatsappNumber ?? '',
    phoneNumber: s.phoneNumber ?? '',
    email: s.email ?? '',
    dpoEmail: s.dpoEmail ?? '',
    addressEn: s.addressEn ?? '',
    addressAr: s.addressAr ?? '',
    city: s.city ?? '',
    state: s.state ?? '',
    country: s.country ?? '',
    googleMapsUrl: s.googleMapsUrl ?? '',
    latitude: s.latitude !== null && s.latitude !== undefined ? String(s.latitude) : '',
    longitude: s.longitude !== null && s.longitude !== undefined ? String(s.longitude) : '',
    businessHoursEn: s.businessHoursEn ?? '',
    businessHoursAr: s.businessHoursAr ?? '',
    facebookUrl: s.facebookUrl ?? '',
    instagramUrl: s.instagramUrl ?? '',
    twitterUrl: s.twitterUrl ?? '',
    tiktokUrl: s.tiktokUrl ?? '',
    youtubeUrl: s.youtubeUrl ?? '',
    logoUrl: s.logoUrl ?? '',
    logoDarkUrl: s.logoDarkUrl ?? '',
    faviconUrl: s.faviconUrl ?? '',
  };
}

interface PhoneE164InputProps {
  id: string;
  label: string;
  value: string;
  onChange: (nextE164: string) => void;
  lang: Locale;
  disabled?: boolean;
  error?: string;
  hint?: string;
  testButton?: {
    label: string;
    message: string;
  };
}

function PhoneE164Input({
  id,
  label,
  value,
  onChange,
  lang,
  disabled,
  error,
  hint,
  testButton,
}: PhoneE164InputProps) {
  const [preferredDialCode, setPreferredDialCode] = useState(
    () => splitPhoneByDialCode(value, '+60').dialCode
  );
  const dialCode = value.trim()
    ? splitPhoneByDialCode(value, preferredDialCode).dialCode
    : preferredDialCode;

  const handleDialChange = (nextDial: string) => {
    setPreferredDialCode(nextDial);
    const { localNumber } = splitPhoneByDialCode(value, dialCode);
    if (!localNumber) {
      return;
    }
    onChange(normalizePhoneToE164(`${nextDial}${localNumber}`, nextDial));
  };

  const handleRawChange = (raw: string) => {
    onChange(raw);
  };

  const handleBlur = () => {
    if (!value.trim()) return;
    const normalized = normalizePhoneToE164(value, dialCode);
    if (normalized) {
      onChange(normalized);
    }
  };

  const normalizedForCheck = value.trim()
    ? normalizePhoneToE164(value, dialCode)
    : '';
  const looksInvalid =
    Boolean(value.trim()) && !isValidE164Phone(normalizedForCheck);
  const waTestHref =
    testButton && normalizedForCheck && isValidE164Phone(normalizedForCheck)
      ? buildWhatsAppUrl(normalizedForCheck, testButton.message)
      : null;

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="font-semibold">
        {label}
      </Label>
      <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-2">
        <select
          aria-label={`${label} country code`}
          value={dialCode}
          disabled={disabled}
          onChange={(e) => handleDialChange(e.target.value)}
          dir="ltr"
          className="h-10 rounded-md border border-input bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
        >
          {COUNTRY_DIAL_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.dialCode}>
              {lang === 'ar' ? opt.labelAr : opt.labelEn}
            </option>
          ))}
        </select>

        <Input
          id={id}
          type="tel"
          dir="ltr"
          value={value}
          onChange={(e) => handleRawChange(e.target.value)}
          onBlur={handleBlur}
          disabled={disabled}
          placeholder={`${dialCode}1168206810`}
          aria-invalid={Boolean(error || looksInvalid)}
          className="h-10 flex-1 min-w-[160px] font-mono text-sm"
        />

        {testButton && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!waTestHref || disabled}
            asChild={Boolean(waTestHref && !disabled)}
            className="h-10 px-3.5 gap-1.5 shrink-0"
          >
            {waTestHref && !disabled ? (
              <a
                href={waTestHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`${id}-test-link`}
              >
                <MessageCircle className="size-4 text-emerald-600" aria-hidden="true" />
                <span>{testButton.label}</span>
                <ExternalLink className="size-3 opacity-70" aria-hidden="true" />
              </a>
            ) : (
              <span>
                <MessageCircle className="size-4 inline me-1 opacity-50" aria-hidden="true" />
                {testButton.label}
              </span>
            )}
          </Button>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : looksInvalid ? (
        <p role="status" className="text-xs font-medium text-amber-700 dark:text-amber-400">
          {lang === 'ar'
            ? 'تحذير: يبدو الرقم غير صالح بصيغة E.164 (مثال: +601168206810).'
            : 'Warning: Number does not look like a valid E.164 phone number (e.g. +601168206810).'}
        </p>
      ) : null}

      {hint && (
        <p className="text-xs text-muted-foreground leading-relaxed">{hint}</p>
      )}
    </div>
  );
}

export function CompanySettingsClient({
  lang,
  copy,
  bilingualCopy,
  initialSettings,
  initialAuditLogs,
  initialUnresolvedLegalTodos,
}: CompanySettingsClientProps) {
  const router = useRouter();
  const isRtl = lang === 'ar';
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;
  const dateLocale = isRtl ? 'ar-SA' : 'en-US';

  const [savedSnapshot, setSavedSnapshot] = useState<FormState>(() =>
    toFormState(initialSettings)
  );
  const [form, setForm] = useState<FormState>(() => toFormState(initialSettings));
  const [policyVersion, setPolicyVersion] = useState(initialSettings.policyVersion);
  const [updatedAtIso, setUpdatedAtIso] = useState<string | null>(
    initialSettings.updatedAt
  );
  const [updatedBy, setUpdatedBy] = useState<string | null>(
    initialSettings.updatedBy
  );
  const [auditLogs, setAuditLogs] = useState<CompanySettingsAuditEntry[]>(
    initialAuditLogs
  );
  const [unresolvedLegalTodos, setUnresolvedLegalTodos] = useState<LegalTodoItem[]>(
    initialUnresolvedLegalTodos
  );

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<CompanySettingsFieldKey, CompanyValidationErrorCode>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [previewTab, setPreviewTab] = useState<'footer' | 'contact'>('footer');
  const [previewLang, setPreviewLang] = useState<Locale>(lang);

  const isDirty = useMemo(
    () =>
      (Object.keys(savedSnapshot) as Array<keyof FormState>).some(
        (k) => form[k] !== savedSnapshot[k]
      ),
    [form, savedSnapshot]
  );

  const legalFieldsModified = useMemo(
    () =>
      LEGAL_SENSITIVE_FIELDS.some(
        (key) => form[key as keyof FormState] !== savedSnapshot[key as keyof FormState]
      ),
    [form, savedSnapshot]
  );

  // Browser-level unsaved changes warning when navigating away / closing tab
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key as CompanySettingsFieldKey]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key as CompanySettingsFieldKey];
        return next;
      });
    }
    if (formError) setFormError(null);
    if (successMessage) setSuccessMessage(null);
  };

  const resolveError = (code?: string) => {
    if (!code) return copy.errors.DEFAULT;
    const map = copy.errors as Record<string, string>;
    return map[code] ?? copy.errors.DEFAULT;
  };

  const resolveFieldLabel = (field: string): string => {
    const map = copy.fields as Record<string, string>;
    return map[field] ?? field;
  };

  const handleBackToSettings = () => {
    if (isDirty && !window.confirm(copy.unsavedLeaveConfirm)) {
      return;
    }
    router.push(`/${lang}/admin/settings`);
  };

  const handleRestorePrevious = () => {
    if (!isDirty) return;
    if (!window.confirm(copy.restoreConfirm)) {
      return;
    }
    setForm({ ...savedSnapshot });
    setFieldErrors({});
    setFormError(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    // Client-side validation mirroring server rules
    const validation = validateCompanySettingsInput(form);
    if (!validation.valid) {
      setFieldErrors(validation.fieldErrors);
      setFormError(copy.validationSummary);
      return;
    }

    setFieldErrors({});
    setIsSaving(true);

    try {
      const res = await fetch('/api/admin/settings/company', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(form),
      });

      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        errorCode?: string;
        fieldErrors?: Partial<
          Record<CompanySettingsFieldKey, CompanyValidationErrorCode>
        >;
        settings?: CompanySettingsData;
        changedFields?: string[];
        legalChanged?: boolean;
        policyVersion?: string;
        auditLogs?: CompanySettingsAuditEntry[];
        unresolvedLegalTodos?: LegalTodoItem[];
      } | null;

      if (!res.ok || !data?.ok || !data.settings) {
        if (res.status === 401) {
          setFormError(resolveError('UNAUTHORIZED'));
          router.replace(`/${lang}/admin/login`);
          return;
        }
        if (data?.fieldErrors) {
          setFieldErrors(data.fieldErrors);
          setFormError(copy.validationSummary);
        } else {
          setFormError(resolveError(data?.errorCode));
        }
        return;
      }

      const nextSnapshot = toFormState(data.settings);
      setSavedSnapshot(nextSnapshot);
      setForm(nextSnapshot);
      setPolicyVersion(data.settings.policyVersion);
      setUpdatedAtIso(data.settings.updatedAt);
      setUpdatedBy(data.settings.updatedBy);
      if (Array.isArray(data.auditLogs)) {
        setAuditLogs(data.auditLogs);
      }
      if (Array.isArray(data.unresolvedLegalTodos)) {
        setUnresolvedLegalTodos(data.unresolvedLegalTodos);
      }

      if (data.changedFields && data.changedFields.length === 0) {
        setSuccessMessage(copy.noChangesSaved);
      } else if (data.legalChanged && data.policyVersion) {
        setSuccessMessage(
          copy.savedLegalSuccess.replace('{version}', data.policyVersion)
        );
      } else {
        setSuccessMessage(copy.savedSuccess);
      }

      router.refresh();
    } catch {
      setFormError(copy.errors.DEFAULT);
    } finally {
      setIsSaving(false);
    }
  };

  // Build live preview model from current form state
  const previewSettings: CompanySettingsData = useMemo(() => {
    const lat = Number.parseFloat(form.latitude);
    const lng = Number.parseFloat(form.longitude);
    return {
      brandNameEn: form.brandNameEn.trim() || siteConfig.brand.nameEn,
      brandNameAr: form.brandNameAr.trim() || siteConfig.brand.nameAr,
      legalName: form.legalName.trim() || null,
      ssmNumber: form.ssmNumber.trim() || null,
      shortDescriptionEn: form.shortDescriptionEn.trim() || null,
      shortDescriptionAr: form.shortDescriptionAr.trim() || null,
      whatsappNumber: form.whatsappNumber.trim()
        ? normalizePhoneToE164(form.whatsappNumber, '+60')
        : null,
      workshopWhatsappNumber: form.workshopWhatsappNumber.trim()
        ? normalizePhoneToE164(form.workshopWhatsappNumber, '+60')
        : null,
      phoneNumber: form.phoneNumber.trim()
        ? normalizePhoneToE164(form.phoneNumber, '+60')
        : null,
      email: form.email.trim() || null,
      dpoEmail: form.dpoEmail.trim() || null,
      addressEn: form.addressEn.trim() || null,
      addressAr: form.addressAr.trim() || null,
      city: form.city.trim() || null,
      state: form.state.trim() || null,
      country: form.country.trim() || null,
      googleMapsUrl: form.googleMapsUrl.trim() || null,
      latitude: Number.isFinite(lat) ? lat : null,
      longitude: Number.isFinite(lng) ? lng : null,
      businessHoursEn: form.businessHoursEn.trim() || null,
      businessHoursAr: form.businessHoursAr.trim() || null,
      facebookUrl: form.facebookUrl.trim() || null,
      instagramUrl: form.instagramUrl.trim() || null,
      twitterUrl: form.twitterUrl.trim() || null,
      tiktokUrl: form.tiktokUrl.trim() || null,
      youtubeUrl: form.youtubeUrl.trim() || null,
      logoUrl: form.logoUrl.trim() || siteConfig.brand.logo.navSrc,
      logoDarkUrl: form.logoDarkUrl.trim() || siteConfig.brand.logo.onDarkSrc,
      faviconUrl: form.faviconUrl.trim() || '/favicon.ico',
      policyVersion,
      updatedAt: updatedAtIso,
      updatedBy,
    };
  }, [form, policyVersion, updatedAtIso, updatedBy]);

  const previewBrand = getLocalizedBrandName(previewSettings, previewLang);
  const previewDesc = getLocalizedShortDescription(previewSettings, previewLang);
  const previewAddress = getLocalizedAddress(previewSettings, previewLang);
  const previewHours = getLocalizedBusinessHours(previewSettings, previewLang);
  const previewSocials = getActiveSocialLinks(previewSettings);
  const previewMapsHref = buildGoogleMapsHref(previewSettings);
  const previewPhoneHref = buildTelHref(previewSettings.phoneNumber);
  const previewEmailHref = buildMailtoHref(previewSettings.email);
  const previewWaHref = buildWhatsAppUrl(previewSettings.whatsappNumber);
  const previewWorkshopWaHref = buildWhatsAppUrl(
    previewSettings.workshopWhatsappNumber
  );

  const formattedUpdatedAt = updatedAtIso
    ? new Date(updatedAtIso).toLocaleString(dateLocale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : copy.neverUpdated;

  const testMessage = copy.testWhatsAppMessage.replace(
    '{brand}',
    previewLang === 'ar'
      ? form.brandNameAr || siteConfig.brand.nameAr
      : form.brandNameEn || siteConfig.brand.nameEn
  );

  return (
    <div className="space-y-8 pb-12">
      {/* Top Breadcrumb + Title */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleBackToSettings}
            className="gap-1.5 -ms-2 text-muted-foreground hover:text-foreground"
          >
            <BackArrow className="size-4" aria-hidden="true" />
            <span>{copy.backToSettings}</span>
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {isDirty && (
              <Badge
                variant="outline"
                className="gap-1.5 border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
              >
                <AlertTriangle className="size-3.5" aria-hidden="true" />
                <span>{copy.unsavedBadge}</span>
              </Badge>
            )}
            <div className="inline-flex items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
              <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.lastUpdated}:</span>
              <span className="font-semibold text-foreground">
                {formattedUpdatedAt}
              </span>
              {updatedBy && (
                <span className="hidden sm:inline">
                  ({copy.updatedBy} {updatedBy})
                </span>
              )}
            </div>
          </div>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {copy.title}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1.5 max-w-3xl">
            {copy.subtitle}
          </p>
        </div>

        {/* Security Scope Notice (No Secrets Stored Here) */}
        <div className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-muted/35 px-4 py-3 text-xs text-muted-foreground">
          <Info className="size-4 shrink-0 text-primary mt-0.5" aria-hidden="true" />
          <span>{copy.hints.noSecrets}</span>
        </div>
      </div>

      {/* Feedback Alerts */}
      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive flex items-start gap-2.5"
        >
          <AlertTriangle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300 flex items-start gap-2.5"
        >
          <CheckCircle2 className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8" noValidate>
        {/* 1. Brand Identity */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 pb-5">
            <div className="flex items-start gap-3.5">
              <div className="size-11 shrink-0 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Building2 className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg font-bold">
                  {copy.sections.identityTitle}
                </CardTitle>
                <CardDescription>{copy.sections.identityDesc}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div>
              <BilingualField
                idPrefix="company-brand-name"
                fieldType="name"
                labelEn={copy.fields.brandNameEn}
                labelAr={copy.fields.brandNameAr}
                valueEn={form.brandNameEn}
                valueAr={form.brandNameAr}
                onChangeEn={(val) => setField('brandNameEn', val)}
                onChangeAr={(val) => setField('brandNameAr', val)}
                requiredEn
                requiredAr
                disabled={isSaving}
                copy={bilingualCopy}
                className="md:grid-cols-2"
              />
              {(fieldErrors.brandNameEn || fieldErrors.brandNameAr) && (
                <div className="mt-2 space-y-1 text-xs font-medium text-destructive">
                  {fieldErrors.brandNameEn && (
                    <p role="alert">EN: {resolveError(fieldErrors.brandNameEn)}</p>
                  )}
                  {fieldErrors.brandNameAr && (
                    <p role="alert">AR: {resolveError(fieldErrors.brandNameAr)}</p>
                  )}
                </div>
              )}
            </div>

            <div>
              <BilingualField
                idPrefix="company-short-desc"
                fieldType="description"
                labelEn={copy.fields.shortDescriptionEn}
                labelAr={copy.fields.shortDescriptionAr}
                valueEn={form.shortDescriptionEn}
                valueAr={form.shortDescriptionAr}
                onChangeEn={(val) => setField('shortDescriptionEn', val)}
                onChangeAr={(val) => setField('shortDescriptionAr', val)}
                multiline
                disabled={isSaving}
                copy={bilingualCopy}
              />
              {(fieldErrors.shortDescriptionEn || fieldErrors.shortDescriptionAr) && (
                <div className="mt-2 space-y-1 text-xs font-medium text-destructive">
                  {fieldErrors.shortDescriptionEn && (
                    <p role="alert">EN: {resolveError(fieldErrors.shortDescriptionEn)}</p>
                  )}
                  {fieldErrors.shortDescriptionAr && (
                    <p role="alert">AR: {resolveError(fieldErrors.shortDescriptionAr)}</p>
                  )}
                </div>
              )}
            </div>

            {/* Stored Logos & Favicon */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3 pt-2 border-t border-border/60">
              {/* Primary Logo */}
              <div className="space-y-2">
                <Label htmlFor="company-logo-url" className="font-semibold">
                  {copy.fields.logoUrl}
                </Label>
                <Input
                  id="company-logo-url"
                  dir="ltr"
                  value={form.logoUrl}
                  onChange={(e) => setField('logoUrl', e.target.value)}
                  disabled={isSaving}
                  placeholder="/images/brand/al-rayees-sdn-logo-nav.webp"
                  className="font-mono text-xs"
                />
                <div className="flex flex-wrap gap-1.5">
                  {ALLOWED_BRAND_ASSETS.logos.map((asset) => (
                    <button
                      key={asset.value}
                      type="button"
                      onClick={() => setField('logoUrl', asset.value)}
                      className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                        form.logoUrl === asset.value
                          ? 'border-primary bg-primary/10 text-primary font-semibold'
                          : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {asset.label}
                    </button>
                  ))}
                </div>
                {form.logoUrl.startsWith('/') && (
                  <div className="mt-2 rounded-lg border border-border bg-background p-2 inline-flex items-center justify-center">
                    <Image
                      src={form.logoUrl}
                      alt={form.brandNameEn || 'Logo preview'}
                      width={120}
                      height={48}
                      className="h-10 w-auto object-contain"
                      unoptimized
                    />
                  </div>
                )}
                {fieldErrors.logoUrl && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.logoUrl)}
                  </p>
                )}
              </div>

              {/* Dark-Background Logo */}
              <div className="space-y-2">
                <Label htmlFor="company-logo-dark-url" className="font-semibold">
                  {copy.fields.logoDarkUrl}
                </Label>
                <Input
                  id="company-logo-dark-url"
                  dir="ltr"
                  value={form.logoDarkUrl}
                  onChange={(e) => setField('logoDarkUrl', e.target.value)}
                  disabled={isSaving}
                  placeholder="/images/brand/al-rayees-sdn-logo-on-dark.webp"
                  className="font-mono text-xs"
                />
                <div className="flex flex-wrap gap-1.5">
                  {ALLOWED_BRAND_ASSETS.darkLogos.map((asset) => (
                    <button
                      key={asset.value}
                      type="button"
                      onClick={() => setField('logoDarkUrl', asset.value)}
                      className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                        form.logoDarkUrl === asset.value
                          ? 'border-primary bg-primary/10 text-primary font-semibold'
                          : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {asset.label}
                    </button>
                  ))}
                </div>
                {form.logoDarkUrl.startsWith('/') && (
                  <div className="mt-2 rounded-lg border border-border bg-brand-ink p-2 inline-flex items-center justify-center">
                    <Image
                      src={form.logoDarkUrl}
                      alt={form.brandNameEn || 'Dark logo preview'}
                      width={120}
                      height={48}
                      className="h-12 w-auto object-contain"
                      unoptimized
                    />
                  </div>
                )}
                {fieldErrors.logoDarkUrl && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.logoDarkUrl)}
                  </p>
                )}
              </div>

              {/* Favicon */}
              <div className="space-y-2">
                <Label htmlFor="company-favicon-url" className="font-semibold">
                  {copy.fields.faviconUrl}
                </Label>
                <Input
                  id="company-favicon-url"
                  dir="ltr"
                  value={form.faviconUrl}
                  onChange={(e) => setField('faviconUrl', e.target.value)}
                  disabled={isSaving}
                  placeholder="/favicon.ico"
                  className="font-mono text-xs"
                />
                <div className="flex flex-wrap gap-1.5">
                  {ALLOWED_BRAND_ASSETS.favicons.map((asset) => (
                    <button
                      key={asset.value}
                      type="button"
                      onClick={() => setField('faviconUrl', asset.value)}
                      className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                        form.faviconUrl === asset.value
                          ? 'border-primary bg-primary/10 text-primary font-semibold'
                          : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {asset.label}
                    </button>
                  ))}
                </div>
                {fieldErrors.faviconUrl && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.faviconUrl)}
                  </p>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{copy.hints.assetStorage}</p>
          </CardContent>
        </Card>

        {/* 2. Contact Channels */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 pb-5">
            <div className="flex items-start gap-3.5">
              <div className="size-11 shrink-0 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Phone className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg font-bold">
                  {copy.sections.contactTitle}
                </CardTitle>
                <CardDescription>{copy.sections.contactDesc}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <PhoneE164Input
                id="company-whatsapp"
                label={copy.fields.whatsappNumber}
                value={form.whatsappNumber}
                onChange={(val) => setField('whatsappNumber', val)}
                lang={lang}
                disabled={isSaving}
                error={
                  fieldErrors.whatsappNumber
                    ? resolveError(fieldErrors.whatsappNumber)
                    : undefined
                }
                hint={copy.hints.whatsappCustomer}
                testButton={{
                  label: copy.testWhatsApp,
                  message: testMessage,
                }}
              />

              <PhoneE164Input
                id="company-workshop-whatsapp"
                label={copy.fields.workshopWhatsappNumber}
                value={form.workshopWhatsappNumber}
                onChange={(val) => setField('workshopWhatsappNumber', val)}
                lang={lang}
                disabled={isSaving}
                error={
                  fieldErrors.workshopWhatsappNumber
                    ? resolveError(fieldErrors.workshopWhatsappNumber)
                    : undefined
                }
                hint={copy.hints.whatsappWorkshop}
                testButton={{
                  label: copy.testWhatsApp,
                  message: testMessage,
                }}
              />

              <PhoneE164Input
                id="company-phone"
                label={copy.fields.phoneNumber}
                value={form.phoneNumber}
                onChange={(val) => setField('phoneNumber', val)}
                lang={lang}
                disabled={isSaving}
                error={
                  fieldErrors.phoneNumber
                    ? resolveError(fieldErrors.phoneNumber)
                    : undefined
                }
                hint={copy.hints.phoneFormat}
              />

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="company-email" className="font-semibold">
                    {copy.fields.email}
                  </Label>
                  <Input
                    id="company-email"
                    type="email"
                    dir="ltr"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                    disabled={isSaving}
                    placeholder="info@alrayeesautocare.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    className="h-10"
                  />
                  {fieldErrors.email && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {resolveError(fieldErrors.email)}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="company-dpo-email" className="font-semibold">
                    {copy.fields.dpoEmail}
                  </Label>
                  <Input
                    id="company-dpo-email"
                    type="email"
                    dir="ltr"
                    value={form.dpoEmail}
                    onChange={(e) => setField('dpoEmail', e.target.value)}
                    disabled={isSaving}
                    placeholder="info@alrayeesautocare.com"
                    aria-invalid={Boolean(fieldErrors.dpoEmail)}
                    className="h-10"
                  />
                  {fieldErrors.dpoEmail && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {resolveError(fieldErrors.dpoEmail)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3. Address & Location */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 pb-5">
            <div className="flex items-start gap-3.5">
              <div className="size-11 shrink-0 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <MapPin className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg font-bold">
                  {copy.sections.addressTitle}
                </CardTitle>
                <CardDescription>{copy.sections.addressDesc}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-6">
            <div>
              <BilingualField
                idPrefix="company-address"
                fieldType="description"
                labelEn={copy.fields.addressEn}
                labelAr={copy.fields.addressAr}
                valueEn={form.addressEn}
                valueAr={form.addressAr}
                onChangeEn={(val) => setField('addressEn', val)}
                onChangeAr={(val) => setField('addressAr', val)}
                multiline
                disabled={isSaving}
                copy={bilingualCopy}
              />
              {(fieldErrors.addressEn || fieldErrors.addressAr) && (
                <div className="mt-2 space-y-1 text-xs font-medium text-destructive">
                  {fieldErrors.addressEn && (
                    <p role="alert">EN: {resolveError(fieldErrors.addressEn)}</p>
                  )}
                  {fieldErrors.addressAr && (
                    <p role="alert">AR: {resolveError(fieldErrors.addressAr)}</p>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="company-city" className="font-semibold">
                  {copy.fields.city}
                </Label>
                <Input
                  id="company-city"
                  value={form.city}
                  onChange={(e) => setField('city', e.target.value)}
                  disabled={isSaving}
                  placeholder="Kuala Lumpur"
                />
                {fieldErrors.city && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.city)}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-state" className="font-semibold">
                  {copy.fields.state}
                </Label>
                <Input
                  id="company-state"
                  value={form.state}
                  onChange={(e) => setField('state', e.target.value)}
                  disabled={isSaving}
                  placeholder="Wilayah Persekutuan"
                />
                {fieldErrors.state && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.state)}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-country" className="font-semibold">
                  {copy.fields.country}
                </Label>
                <Input
                  id="company-country"
                  value={form.country}
                  onChange={(e) => setField('country', e.target.value)}
                  disabled={isSaving}
                  placeholder="Malaysia"
                />
                {fieldErrors.country && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.country)}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-2">
                <Label htmlFor="company-maps-url" className="font-semibold">
                  {copy.fields.googleMapsUrl}
                </Label>
                <Input
                  id="company-maps-url"
                  type="url"
                  dir="ltr"
                  value={form.googleMapsUrl}
                  onChange={(e) => setField('googleMapsUrl', e.target.value)}
                  disabled={isSaving}
                  placeholder="https://maps.google.com/?q=3.1579,101.7116"
                  aria-invalid={Boolean(fieldErrors.googleMapsUrl)}
                />
                {fieldErrors.googleMapsUrl && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.googleMapsUrl)}
                  </p>
                )}
              </div>

              <div className="lg:col-span-3 space-y-2">
                <Label htmlFor="company-lat" className="font-semibold">
                  {copy.fields.latitude}
                </Label>
                <Input
                  id="company-lat"
                  dir="ltr"
                  inputMode="decimal"
                  value={form.latitude}
                  onChange={(e) => setField('latitude', e.target.value)}
                  disabled={isSaving}
                  placeholder="3.1579"
                  aria-invalid={Boolean(fieldErrors.latitude)}
                />
                {fieldErrors.latitude && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.latitude)}
                  </p>
                )}
              </div>

              <div className="lg:col-span-3 space-y-2">
                <Label htmlFor="company-lng" className="font-semibold">
                  {copy.fields.longitude}
                </Label>
                <Input
                  id="company-lng"
                  dir="ltr"
                  inputMode="decimal"
                  value={form.longitude}
                  onChange={(e) => setField('longitude', e.target.value)}
                  disabled={isSaving}
                  placeholder="101.7116"
                  aria-invalid={Boolean(fieldErrors.longitude)}
                />
                {fieldErrors.longitude && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.longitude)}
                  </p>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{copy.hints.coordinates}</p>
          </CardContent>
        </Card>

        {/* 4. Business Hours */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 pb-5">
            <div className="flex items-start gap-3.5">
              <div className="size-11 shrink-0 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Clock className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg font-bold">
                  {copy.sections.hoursTitle}
                </CardTitle>
                <CardDescription>{copy.sections.hoursDesc}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-3">
            <BilingualField
              idPrefix="company-hours"
              fieldType="description"
              labelEn={copy.fields.businessHoursEn}
              labelAr={copy.fields.businessHoursAr}
              valueEn={form.businessHoursEn}
              valueAr={form.businessHoursAr}
              onChangeEn={(val) => setField('businessHoursEn', val)}
              onChangeAr={(val) => setField('businessHoursAr', val)}
              multiline
              disabled={isSaving}
              copy={bilingualCopy}
            />
            {(fieldErrors.businessHoursEn || fieldErrors.businessHoursAr) && (
              <div className="space-y-1 text-xs font-medium text-destructive">
                {fieldErrors.businessHoursEn && (
                  <p role="alert">EN: {resolveError(fieldErrors.businessHoursEn)}</p>
                )}
                {fieldErrors.businessHoursAr && (
                  <p role="alert">AR: {resolveError(fieldErrors.businessHoursAr)}</p>
                )}
              </div>
            )}
            <p className="text-xs text-muted-foreground">{copy.hints.hoursMultiline}</p>
          </CardContent>
        </Card>

        {/* 5. Social Media Links */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 pb-5">
            <div className="flex items-start gap-3.5">
              <div className="size-11 shrink-0 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Share2 className="size-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg font-bold">
                  {copy.sections.socialTitle}
                </CardTitle>
                <CardDescription>{copy.sections.socialDesc}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {(
                [
                  ['facebookUrl', 'https://facebook.com/alrayeesautocare'],
                  ['instagramUrl', 'https://instagram.com/alrayeesautocare'],
                  ['twitterUrl', 'https://x.com/alrayeesautocare'],
                  ['tiktokUrl', 'https://tiktok.com/@alrayeesautocare'],
                  ['youtubeUrl', 'https://youtube.com/@alrayeesautocare'],
                ] as const
              ).map(([key, placeholder]) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={`company-${key}`} className="font-semibold">
                    {copy.fields[key]}
                  </Label>
                  <Input
                    id={`company-${key}`}
                    type="url"
                    dir="ltr"
                    value={form[key]}
                    onChange={(e) => setField(key, e.target.value)}
                    disabled={isSaving}
                    placeholder={placeholder}
                    aria-invalid={Boolean(fieldErrors[key])}
                  />
                  {fieldErrors[key] && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {resolveError(fieldErrors[key])}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 6. Legal & Registration Details */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 pb-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="size-11 shrink-0 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                  <Scale className="size-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <CardTitle className="text-lg font-bold">
                    {copy.sections.legalTitle}
                  </CardTitle>
                  <CardDescription>{copy.sections.legalDesc}</CardDescription>
                </div>
              </div>

              <Badge variant="secondary" className="font-mono text-xs" dir="ltr">
                {copy.policyVersionLabel}: {policyVersion}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-6 space-y-6">
            {/* Persistent Legal Warning */}
            <div
              role={legalFieldsModified ? 'alert' : 'note'}
              className={`rounded-xl border p-4 flex items-start gap-3 text-sm ${
                legalFieldsModified
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-950 dark:text-amber-200'
                  : 'border-amber-500/30 bg-amber-500/5 text-amber-900 dark:text-amber-300'
              }`}
            >
              <ShieldAlert className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-bold">{copy.legalWarningTitle}</p>
                <p className="text-xs sm:text-sm leading-relaxed">
                  {legalFieldsModified
                    ? copy.legalModifiedAlert
                    : copy.legalWarningBody}
                </p>
              </div>
            </div>

            {unresolvedLegalTodos.length > 0 && (
              <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2 text-xs">
                <p className="font-bold text-foreground">
                  {copy.unresolvedLegalTitle} ({unresolvedLegalTodos.length})
                </p>
                <p className="text-muted-foreground">{copy.unresolvedLegalDesc}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {unresolvedLegalTodos.map((item) => (
                    <Badge key={item.field} variant="outline" className="font-mono text-[11px]">
                      {item.field}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="company-legal-name" className="font-semibold">
                  {copy.fields.legalName}
                </Label>
                <Input
                  id="company-legal-name"
                  value={form.legalName}
                  onChange={(e) => setField('legalName', e.target.value)}
                  disabled={isSaving}
                  placeholder="Al Rayees SDN BHD"
                  aria-invalid={Boolean(fieldErrors.legalName)}
                />
                {fieldErrors.legalName && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.legalName)}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-ssm-number" className="font-semibold">
                  {copy.fields.ssmNumber}
                </Label>
                <Input
                  id="company-ssm-number"
                  dir="ltr"
                  value={form.ssmNumber}
                  onChange={(e) => setField('ssmNumber', e.target.value)}
                  disabled={isSaving}
                  placeholder="202401012345 (1551234-A)"
                  aria-invalid={Boolean(fieldErrors.ssmNumber)}
                />
                {fieldErrors.ssmNumber && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {resolveError(fieldErrors.ssmNumber)}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Live Public Preview (Footer & Contact Page) */}
        <Card className="border-border/70 shadow-sm">
          <CardHeader className="border-b border-border/60 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg font-bold">
                  {copy.preview.title}
                </CardTitle>
                <CardDescription>{copy.preview.description}</CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewTab('footer')}
                    className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                      previewTab === 'footer'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {copy.preview.footerTab}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewTab('contact')}
                    className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                      previewTab === 'contact'
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {copy.preview.contactTab}
                  </button>
                </div>

                <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewLang('en')}
                    className={`rounded-md px-2.5 py-1.5 font-semibold ${
                      previewLang === 'en'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang('ar')}
                    className={`rounded-md px-2.5 py-1.5 font-semibold ${
                      previewLang === 'ar'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground'
                    }`}
                  >
                    AR
                  </button>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            {previewTab === 'footer' ? (
              <div
                dir={previewLang === 'ar' ? 'rtl' : 'ltr'}
                className="rounded-2xl bg-brand-ink text-white p-6 grid grid-cols-1 md:grid-cols-2 gap-6 border border-white/10"
              >
                <div className="space-y-3">
                  <p className="font-heading text-lg font-bold">{previewBrand}</p>
                  {previewDesc && (
                    <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                      {previewDesc}
                    </p>
                  )}
                  {previewSocials.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {previewSocials.map((s) => (
                        <span
                          key={s.platform}
                          className="rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-xs"
                        >
                          {s.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5 text-xs sm:text-sm text-white/85">
                  {previewPhoneHref && previewSettings.phoneNumber && (
                    <div className="flex items-center gap-2">
                      <Phone className="size-4 text-brand-accent-on-dark shrink-0" />
                      <span dir="ltr">{previewSettings.phoneNumber}</span>
                    </div>
                  )}
                  {previewWaHref && previewSettings.whatsappNumber && (
                    <div className="flex items-center gap-2">
                      <MessageCircle className="size-4 text-brand-accent-on-dark shrink-0" />
                      <span dir="ltr">{previewSettings.whatsappNumber}</span>
                    </div>
                  )}
                  {previewWorkshopWaHref && previewSettings.workshopWhatsappNumber && (
                    <div className="flex items-center gap-2">
                      <Wrench className="size-4 text-brand-accent-on-dark shrink-0" />
                      <span dir="ltr">{previewSettings.workshopWhatsappNumber}</span>
                    </div>
                  )}
                  {previewEmailHref && previewSettings.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="size-4 text-brand-accent-on-dark shrink-0" />
                      <a
                        href={previewEmailHref}
                        dir="ltr"
                        className="break-all hover:text-brand-accent-on-dark underline-offset-4 hover:underline transition-colors"
                      >
                        {previewSettings.email}
                      </a>
                    </div>
                  )}
                  {previewAddress && (
                    <div className="flex items-start gap-2">
                      <MapPin className="size-4 text-brand-accent-on-dark shrink-0 mt-0.5" />
                      {previewMapsHref ? (
                        <a
                          href={previewMapsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          dir="ltr"
                          className="hover:text-brand-accent-on-dark underline-offset-4 hover:underline transition-colors"
                        >
                          {previewAddress}
                        </a>
                      ) : (
                        <span dir="ltr">{previewAddress}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div
                dir={previewLang === 'ar' ? 'rtl' : 'ltr'}
                className="rounded-2xl border border-border bg-card p-6 space-y-4 text-sm"
              >
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <span className="font-heading font-bold text-base text-foreground">
                    {previewBrand}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {copy.preview.hiddenIfEmpty}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {previewAddress && (
                    <div className="flex items-start gap-3">
                      <MapPin className="size-4 text-primary shrink-0 mt-1" />
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          {previewLang === 'ar' ? 'العنوان' : 'Location'}
                        </p>
                        {previewMapsHref ? (
                          <a
                            href={previewMapsHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="block text-xs text-muted-foreground hover:text-primary underline-offset-4 hover:underline transition-colors"
                          >
                            {previewAddress}
                          </a>
                        ) : (
                          <p dir="ltr" className="text-xs text-muted-foreground">
                            {previewAddress}
                          </p>
                        )}
                        {previewMapsHref && (
                          <a
                            href={previewMapsHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-primary underline"
                          >
                            {previewLang === 'ar' ? 'فتح في خرائط Google' : 'Open in Google Maps'}
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                  {previewSettings.phoneNumber && (
                    <div className="flex items-start gap-3">
                      <Phone className="size-4 text-primary shrink-0 mt-1" />
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          {previewLang === 'ar' ? 'الهاتف' : 'Phone'}
                        </p>
                        <p className="text-xs text-muted-foreground" dir="ltr">
                          {previewSettings.phoneNumber}
                        </p>
                      </div>
                    </div>
                  )}
                  {previewSettings.whatsappNumber && (
                    <div className="flex items-start gap-3">
                      <MessageCircle className="size-4 text-emerald-600 shrink-0 mt-1" />
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          {previewLang === 'ar' ? 'واتساب العملاء' : 'WhatsApp'}
                        </p>
                        <p className="text-xs text-muted-foreground" dir="ltr">
                          {previewSettings.whatsappNumber}
                        </p>
                      </div>
                    </div>
                  )}
                  {previewEmailHref && previewSettings.email && (
                    <div className="flex items-start gap-3">
                      <Mail className="size-4 text-primary shrink-0 mt-1" />
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          {previewLang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                        </p>
                        <a
                          href={previewEmailHref}
                          dir="ltr"
                          className="block text-xs text-muted-foreground hover:text-primary underline-offset-4 hover:underline transition-colors break-all"
                        >
                          {previewSettings.email}
                        </a>
                      </div>
                    </div>
                  )}
                  {previewHours.length > 0 && (
                    <div className="flex items-start gap-3 sm:col-span-2">
                      <Clock className="size-4 text-primary shrink-0 mt-1" />
                      <div>
                        <p className="text-xs font-bold text-foreground">
                          {previewLang === 'ar' ? 'ساعات العمل' : 'Business Hours'}
                        </p>
                        {previewHours.map((line) => (
                          <p key={line} className="text-xs text-muted-foreground">
                            {line}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Bar (Save + Restore Previous Values) */}
        <div className="sticky bottom-4 z-20 rounded-2xl border border-border bg-card/95 backdrop-blur-md shadow-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-muted-foreground">
            {isDirty ? (
              <span className="font-semibold text-amber-700 dark:text-amber-400">
                {copy.unsavedBadge}
              </span>
            ) : (
              <span>{copy.policyVersionLabel}: {policyVersion}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={handleRestorePrevious}
              disabled={!isDirty || isSaving}
              className="gap-2 h-10"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              <span>{copy.restoreButton}</span>
            </Button>

            <Button
              type="submit"
              disabled={isSaving}
              className="gap-2 h-10 px-6 font-semibold"
            >
              {isSaving ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>{copy.saving}</span>
                </>
              ) : (
                <>
                  <Save className="size-4" aria-hidden="true" />
                  <span>{copy.saveButton}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </form>

      {/* Audit Log (Last 20 Changes) */}
      <Card className="border-border/70 shadow-sm">
        <CardHeader className="border-b border-border/60 pb-5">
          <div className="flex items-start gap-3.5">
            <div className="size-11 shrink-0 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <History className="size-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-lg font-bold">
                {copy.audit.title}
              </CardTitle>
              <CardDescription>{copy.audit.description}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {auditLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              {copy.audit.empty}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{copy.audit.colWhen}</TableHead>
                    <TableHead>{copy.audit.colWho}</TableHead>
                    <TableHead>{copy.audit.colField}</TableHead>
                    <TableHead>{copy.audit.colOld}</TableHead>
                    <TableHead>{copy.audit.colNew}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditLogs.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                        {new Date(entry.createdAt).toLocaleString(dateLocale, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {entry.changedBy}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{resolveFieldLabel(entry.field)}</span>
                          {entry.isLegalChange && (
                            <Badge
                              variant="outline"
                              className="text-[10px] border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                            >
                              {copy.audit.legalBadge}
                              {entry.policyVersionAfter
                                ? ` · ${entry.policyVersionAfter}`
                                : ''}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[220px] truncate text-xs text-muted-foreground">
                        {entry.oldValue || copy.audit.emptyValue}
                      </TableCell>
                      <TableCell className="max-w-[220px] truncate text-xs font-medium text-foreground">
                        {entry.newValue || copy.audit.emptyValue}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
