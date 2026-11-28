'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  Sparkles,
  Copy,
  Check,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  LogOut,
  Loader2,
  Building2,
  Globe,
  Clock,
  Lock,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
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
import type { Locale } from '@/i18n/config';
import type { Dictionary } from '@/i18n';
import {
  evaluatePasswordChecks,
  evaluatePasswordStrength,
  generateStrongPassword,
  validatePasswordChangeInput,
} from '@/lib/password-policy';

interface SettingsClientProps {
  lang: Locale;
  copy: Dictionary['admin']['settings'];
  passwordChangedAtIso: string | null;
  sessionVersion: number;
}

export function SettingsClient({
  lang,
  copy,
  passwordChangedAtIso,
  sessionVersion: initialSessionVersion,
}: SettingsClientProps) {
  const router = useRouter();
  const dateLocale = lang === 'ar' ? 'ar-SA' : 'en-US';

  // Form state — always initialized empty; current password is NEVER prefilled
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // One-time display for generated password (never persisted anywhere)
  const [generatedOnce, setGeneratedOnce] = useState<string | null>(null);
  const [copiedGenerated, setCopiedGenerated] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Live metadata updated after successful password change
  const [lastChangedIso, setLastChangedIso] = useState<string | null>(
    passwordChangedAtIso
  );
  const [sessionVersion, setSessionVersion] = useState<number>(
    initialSessionVersion
  );

  // Logout all devices state
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);
  const [logoutAllError, setLogoutAllError] = useState<string | null>(null);

  const checks = useMemo(
    () =>
      evaluatePasswordChecks({
        currentPassword,
        newPassword,
        confirmPassword,
      }),
    [currentPassword, newPassword, confirmPassword]
  );

  const strength = useMemo(
    () => evaluatePasswordStrength(newPassword),
    [newPassword]
  );

  const resolveError = (code?: string) => {
    if (!code) return copy.security.errors.DEFAULT;
    const errorsMap = copy.security.errors as Record<string, string>;
    return errorsMap[code] ?? copy.security.errors.DEFAULT;
  };

  const handleGeneratePassword = () => {
    const pwd = generateStrongPassword(18);
    setNewPassword(pwd);
    setConfirmPassword(pwd);
    setGeneratedOnce(pwd);
    setCopiedGenerated(false);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleCopyGenerated = async () => {
    if (!generatedOnce) return;
    try {
      await navigator.clipboard.writeText(generatedOnce);
      setCopiedGenerated(true);
      window.setTimeout(() => setCopiedGenerated(false), 2500);
    } catch {
      // Clipboard API may be blocked in non-HTTPS contexts; keep visible so user can copy manually
    }
  };

  const handleDismissGenerated = () => {
    setGeneratedOnce(null);
    setCopiedGenerated(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const validation = validatePasswordChangeInput({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!validation.valid) {
      setErrorMessage(resolveError(validation.errorCode));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/admin/settings/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        errorCode?: string;
        passwordChangedAt?: string;
        sessionVersion?: number;
      } | null;

      if (!response.ok || !data?.ok) {
        if (response.status === 401) {
          setErrorMessage(resolveError('UNAUTHORIZED'));
          router.replace(`/${lang}/admin/login`);
          return;
        }
        setErrorMessage(resolveError(data?.errorCode));
        return;
      }

      // Clear all password fields and any one-time generated preview immediately
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setGeneratedOnce(null);
      setCopiedGenerated(false);

      if (data.passwordChangedAt) {
        setLastChangedIso(data.passwordChangedAt);
      }
      if (typeof data.sessionVersion === 'number') {
        setSessionVersion(data.sessionVersion);
      }

      setSuccessMessage(copy.security.successMessage);
      router.refresh();
    } catch {
      setErrorMessage(copy.security.errors.DEFAULT);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogoutAllDevices = async () => {
    if (!window.confirm(copy.sessions.confirmLogoutAll)) {
      return;
    }

    setLogoutAllError(null);
    setIsLoggingOutAll(true);
    try {
      const response = await fetch('/api/admin/settings/logout-all', {
        method: 'POST',
        credentials: 'same-origin',
      });

      if (!response.ok) {
        setLogoutAllError(copy.sessions.errorLogoutAll);
        setIsLoggingOutAll(false);
        return;
      }

      router.replace(`/${lang}/admin/login`);
      router.refresh();
    } catch {
      setLogoutAllError(copy.sessions.errorLogoutAll);
      setIsLoggingOutAll(false);
    }
  };

  const formattedLastChanged = lastChangedIso
    ? new Date(lastChangedIso).toLocaleString(dateLocale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : copy.security.neverChanged;

  const strengthBarColors: Record<number, string> = {
    0: 'bg-muted',
    1: 'bg-destructive',
    2: 'bg-amber-500',
    3: 'bg-blue-500',
    4: 'bg-emerald-600',
  };

  const strengthTextColors: Record<number, string> = {
    0: 'text-muted-foreground',
    1: 'text-destructive',
    2: 'text-amber-600 dark:text-amber-400',
    3: 'text-blue-600 dark:text-blue-400',
    4: 'text-emerald-600 dark:text-emerald-400',
  };

  const requirementItems = [
    { key: 'minLength', met: checks.minLength, label: copy.security.rules.minLength },
    {
      key: 'notSameAsCurrent',
      met: checks.notSameAsCurrent,
      label: copy.security.rules.notSameAsCurrent,
    },
    {
      key: 'matchesConfirm',
      met: Boolean(confirmPassword) && checks.matchesConfirm,
      label: copy.security.rules.matchesConfirm,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          {copy.title}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1.5">
          {copy.subtitle}
        </p>
      </div>

      {/* Section 1: Security — Change Password */}
      <Card className="border-border/70 shadow-sm">
        <CardHeader className="border-b border-border/60 pb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="size-11 shrink-0 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <ShieldCheck className="size-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg sm:text-xl font-bold">
                  {copy.security.title}
                </CardTitle>
                <CardDescription className="text-sm">
                  {copy.security.description}
                </CardDescription>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
              <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.security.lastChanged}:</span>
              <span className="font-semibold text-foreground">
                {formattedLastChanged}
              </span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {/* Current Password */}
            <div className="space-y-2 max-w-xl">
              <Label htmlFor="current-password" className="font-semibold">
                {copy.security.currentPasswordLabel}
              </Label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="current-password"
                  name="currentPassword"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={copy.security.currentPasswordPlaceholder}
                  required
                  disabled={isSubmitting}
                  className="ps-10 pe-11 h-11"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                  aria-label={
                    showCurrent
                      ? copy.security.hidePassword
                      : copy.security.showPassword
                  }
                >
                  {showCurrent ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* New Password + Generator */}
            <div className="space-y-3 max-w-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="new-password" className="font-semibold">
                  {copy.security.newPasswordLabel}
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleGeneratePassword}
                  disabled={isSubmitting}
                  className="gap-1.5 h-8 text-xs font-semibold"
                >
                  <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
                  <span>{copy.security.generateButton}</span>
                </Button>
              </div>

              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="new-password"
                  name="newPassword"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (generatedOnce && e.target.value !== generatedOnce) {
                      setGeneratedOnce(null);
                    }
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={copy.security.newPasswordPlaceholder}
                  required
                  disabled={isSubmitting}
                  className="ps-10 pe-11 h-11"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                  aria-label={
                    showNew
                      ? copy.security.hidePassword
                      : copy.security.showPassword
                  }
                >
                  {showNew ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {/* One-time generated password panel */}
              {generatedOnce && (
                <div
                  role="status"
                  className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-300">
                      <AlertTriangle
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{copy.security.generatedTitle}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleDismissGenerated}
                      className="h-7 px-2 text-xs text-muted-foreground"
                    >
                      {copy.security.dismissGenerated}
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <code
                      dir="ltr"
                      data-testid="generated-password-once"
                      className="flex-1 min-w-[200px] rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm font-semibold tracking-wide text-foreground select-all break-all"
                    >
                      {generatedOnce}
                    </code>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleCopyGenerated}
                      className="gap-1.5 shrink-0"
                    >
                      {copiedGenerated ? (
                        <>
                          <Check className="size-4 text-emerald-600" aria-hidden="true" />
                          <span>{copy.security.copiedButton}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="size-4" aria-hidden="true" />
                          <span>{copy.security.copyButton}</span>
                        </>
                      )}
                    </Button>
                  </div>

                  <p className="text-xs font-medium text-amber-900/90 dark:text-amber-200/90">
                    {copy.security.generatedWarning}
                  </p>
                </div>
              )}

              {/* Strength Meter */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted-foreground">
                    {copy.security.strengthLabel}
                  </span>
                  <span
                    className={`font-bold ${strengthTextColors[strength.score]}`}
                  >
                    {copy.security.strengthLevels[strength.level]}
                  </span>
                </div>
                <div
                  className="grid grid-cols-4 gap-1.5"
                  aria-hidden="true"
                >
                  {[1, 2, 3, 4].map((segment) => (
                    <div
                      key={segment}
                      className={`h-1.5 rounded-full transition-colors duration-200 ${
                        strength.score >= segment
                          ? strengthBarColors[strength.score]
                          : 'bg-muted'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Confirm New Password */}
            <div className="space-y-2 max-w-xl">
              <Label htmlFor="confirm-password" className="font-semibold">
                {copy.security.confirmPasswordLabel}
              </Label>
              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="confirm-password"
                  name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={copy.security.confirmPasswordPlaceholder}
                  required
                  disabled={isSubmitting}
                  className="ps-10 pe-11 h-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                  aria-label={
                    showConfirm
                      ? copy.security.hidePassword
                      : copy.security.showPassword
                  }
                >
                  {showConfirm ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Requirements Checklist */}
            <div className="max-w-xl rounded-xl border border-border/60 bg-muted/30 p-4 space-y-2.5">
              <p className="text-xs font-bold text-foreground">
                {copy.security.rulesTitle}
              </p>
              <ul className="space-y-1.5 text-xs">
                {requirementItems.map((item) => (
                  <li
                    key={item.key}
                    className={`flex items-center gap-2 ${
                      item.met
                        ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {item.met ? (
                      <CheckCircle2
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="size-3.5 shrink-0 opacity-60"
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Feedback alerts */}
            {errorMessage && (
              <div
                role="alert"
                className="max-w-xl rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive flex items-start gap-2.5"
              >
                <AlertTriangle
                  className="size-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="max-w-xl rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-300 flex items-start gap-2.5"
              >
                <CheckCircle2
                  className="size-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{successMessage}</span>
              </div>
            )}

            <div className="pt-1">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 px-6 gap-2 font-semibold"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>{copy.security.submitting}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    <span>{copy.security.submitButton}</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Section 2: Active Sessions — Sign Out From All Devices */}
      <Card className="border-border/70 shadow-sm">
        <CardHeader className="border-b border-border/60 pb-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="size-11 shrink-0 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center">
                <LogOut
                  className="size-5 rtl:rotate-180"
                  aria-hidden="true"
                />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg sm:text-xl font-bold">
                  {copy.sessions.title}
                </CardTitle>
                <CardDescription className="text-sm">
                  {copy.sessions.description}
                </CardDescription>
              </div>
            </div>

            <Badge variant="secondary" className="tabular-nums">
              {copy.sessions.versionLabel}: #{sessionVersion}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-6 space-y-4">
          {logoutAllError && (
            <div
              role="alert"
              className="max-w-xl rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive flex items-center gap-2.5"
            >
              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              <span>{logoutAllError}</span>
            </div>
          )}

          <Button
            type="button"
            variant="destructive"
            onClick={handleLogoutAllDevices}
            disabled={isLoggingOutAll}
            className="h-11 px-5 gap-2 font-semibold"
          >
            {isLoggingOutAll ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>{copy.sessions.loggingOutAll}</span>
              </>
            ) : (
              <>
                <LogOut
                  className="size-4 rtl:rotate-180"
                  aria-hidden="true"
                />
                <span>{copy.sessions.logoutAllButton}</span>
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Section 3: Extensible Future Sections */}
      <Card className="border-border/70 shadow-sm">
        <CardHeader className="border-b border-border/60 pb-5">
          <CardTitle className="text-lg font-bold">
            {copy.upcoming.title}
          </CardTitle>
          <CardDescription className="text-sm">
            {copy.upcoming.description}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              href={`/${lang}/admin/settings/company`}
              className="group rounded-xl border border-border bg-card p-4 flex items-start gap-3.5 transition-all hover:border-primary/50 hover:bg-primary/[0.03] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="size-10 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Building2 className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                    {copy.upcoming.companyTitle}
                  </h3>
                  <Badge
                    variant="secondary"
                    className="gap-1 text-[11px] bg-primary/10 text-primary border-primary/20"
                  >
                    <span>{copy.upcoming.companyAction}</span>
                    {lang === 'ar' ? (
                      <ArrowLeft className="size-3" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="size-3" aria-hidden="true" />
                    )}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {copy.upcoming.companyDesc}
                </p>
              </div>
            </Link>

            <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-4 flex items-start gap-3.5">
              <div className="size-10 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Globe className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-foreground">
                    {copy.upcoming.localizationTitle}
                  </h3>
                  <Badge variant="outline" className="text-[11px]">
                    {copy.upcoming.comingSoon}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {copy.upcoming.localizationDesc}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
