'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Languages, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { TRANSLATION_CONFIG } from '@/config/media';
import type {
  TranslationDirection,
  TranslationFieldType,
} from '@/lib/translation-service';
import {
  applyAutoTranslationResult,
  applyUserEditToBilingualState,
  createInitialBilingualState,
  type FieldOriginStatus,
} from '@/lib/bilingual-state';
import type { Dictionary } from '@/i18n';
import { cn } from '@/lib/utils';

export interface BilingualFieldProps {
  idPrefix: string;
  fieldType: TranslationFieldType;
  labelEn: string;
  labelAr: string;
  placeholderEn?: string;
  placeholderAr?: string;
  nameEn?: string;
  nameAr?: string;
  valueEn: string;
  valueAr: string;
  onChangeEn: (value: string) => void;
  onChangeAr: (value: string) => void;
  requiredEn?: boolean;
  requiredAr?: boolean;
  multiline?: boolean;
  compact?: boolean;
  disabled?: boolean;
  copy: Dictionary['admin']['bilingual'];
  className?: string;
}

export function BilingualField({
  idPrefix,
  fieldType,
  labelEn,
  labelAr,
  placeholderEn,
  placeholderAr,
  nameEn,
  nameAr,
  valueEn,
  valueAr,
  onChangeEn,
  onChangeAr,
  requiredEn = false,
  requiredAr = false,
  multiline = false,
  compact = false,
  disabled = false,
  copy,
  className,
}: BilingualFieldProps) {
  const [enStatus, setEnStatus] = useState<FieldOriginStatus>('untouched');
  const [arStatus, setArStatus] = useState<FieldOriginStatus>('untouched');
  const [translatingTarget, setTranslatingTarget] = useState<'en' | 'ar' | null>(
    null
  );
  const [errorTarget, setErrorTarget] = useState<'en' | 'ar' | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);

  // Keep latest values/statuses accessible inside async callbacks without stale closures
  const latestRef = useRef({ valueEn, valueAr, enStatus, arStatus });

  useEffect(() => {
    latestRef.current = { valueEn, valueAr, enStatus, arStatus };
  }, [valueEn, valueAr, enStatus, arStatus]);

  const cancelPending = useCallback(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => cancelPending();
  }, [cancelPending]);

  const runTranslation = useCallback(
    async (
      direction: TranslationDirection,
      sourceText: string,
      force = false
    ) => {
      const targetLang: 'en' | 'ar' = direction === 'en-to-ar' ? 'ar' : 'en';
      const requestSeq = ++seqRef.current;

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setTranslatingTarget(targetLang);
      setErrorTarget((prev) => (prev === targetLang ? null : prev));

      try {
        const res = await fetch('/api/admin/translate', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            text: sourceText,
            direction,
            fieldType,
          }),
          signal: controller.signal,
        });

        if (requestSeq !== seqRef.current) return;

        if (!res.ok) {
          setErrorTarget(targetLang);
          setTranslatingTarget(null);
          return;
        }

        const data = (await res.json()) as { translatedText?: string };
        if (requestSeq !== seqRef.current) return;

        if (!data.translatedText || !data.translatedText.trim()) {
          setErrorTarget(targetLang);
          setTranslatingTarget(null);
          return;
        }

        const current = latestRef.current;
        const nextState = applyAutoTranslationResult(
          {
            en: current.valueEn,
            ar: current.valueAr,
            enStatus: current.enStatus,
            arStatus: current.arStatus,
          },
          direction,
          data.translatedText,
          force
        );

        if (targetLang === 'ar') {
          if (force || current.arStatus !== 'manual') {
            setArStatus(nextState.arStatus);
            onChangeAr(nextState.ar);
          }
        } else {
          if (force || current.enStatus !== 'manual') {
            setEnStatus(nextState.enStatus);
            onChangeEn(nextState.en);
          }
        }
        setTranslatingTarget(null);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (requestSeq !== seqRef.current) return;
        setErrorTarget(targetLang);
        setTranslatingTarget(null);
      }
    },
    [fieldType, onChangeAr, onChangeEn]
  );

  const scheduleDebouncedTranslation = useCallback(
    (direction: TranslationDirection, sourceText: string) => {
      cancelPending();
      const targetLang: 'en' | 'ar' = direction === 'en-to-ar' ? 'ar' : 'en';
      setErrorTarget((prev) => (prev === targetLang ? null : prev));

      debounceRef.current = setTimeout(() => {
        void runTranslation(direction, sourceText, false);
      }, TRANSLATION_CONFIG.DEBOUNCE_MS);
    },
    [cancelPending, runTranslation]
  );

  const handleUserChange = (editedLang: 'en' | 'ar', nextValue: string) => {
    const current = latestRef.current;
    const prevState = createInitialBilingualState(
      current.valueEn,
      current.valueAr
    );
    prevState.enStatus = current.enStatus;
    prevState.arStatus = current.arStatus;

    const { state, scheduleTranslation } = applyUserEditToBilingualState(
      prevState,
      editedLang,
      nextValue
    );

    setEnStatus(state.enStatus);
    setArStatus(state.arStatus);

    if (editedLang === 'en') {
      onChangeEn(state.en);
      if (state.ar !== current.valueAr) {
        onChangeAr(state.ar);
      }
    } else {
      onChangeAr(state.ar);
      if (state.en !== current.valueEn) {
        onChangeEn(state.en);
      }
    }

    if (scheduleTranslation) {
      scheduleDebouncedTranslation(
        scheduleTranslation.direction,
        scheduleTranslation.sourceText
      );
    } else {
      cancelPending();
      setTranslatingTarget(null);
    }
  };

  const handleManualRetranslate = (direction: TranslationDirection) => {
    const sourceText =
      direction === 'en-to-ar' ? valueEn.trim() : valueAr.trim();
    if (!sourceText || disabled) return;
    cancelPending();
    void runTranslation(direction, sourceText, true);
  };

  const renderStatusAndAction = (langSide: 'en' | 'ar') => {
    const status = langSide === 'en' ? enStatus : arStatus;
    const isTranslating = translatingTarget === langSide;
    const hasError = errorTarget === langSide;
    const oppositeValue = langSide === 'en' ? valueAr.trim() : valueEn.trim();
    const direction: TranslationDirection =
      langSide === 'en' ? 'ar-to-en' : 'en-to-ar';

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {isTranslating && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
            <Loader2 className="size-3 animate-spin" aria-hidden="true" />
            <span>{copy.translating}</span>
          </span>
        )}
        {!isTranslating && status === 'auto' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <Languages className="size-3" aria-hidden="true" />
            <span>{copy.autoTranslated}</span>
          </span>
        )}
        {!isTranslating && status === 'manual' && (
          <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {copy.manual}
          </span>
        )}
        {oppositeValue.length > 0 && !isTranslating && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            disabled={disabled}
            onClick={() => handleManualRetranslate(direction)}
            className="h-6 px-2 text-[11px] text-muted-foreground hover:text-primary gap-1"
            title={copy.retranslate}
          >
            <RefreshCw className="size-3" aria-hidden="true" />
            <span>{status === 'auto' || status === 'manual' || hasError ? copy.retranslate : copy.translateNow}</span>
          </Button>
        )}
      </div>
    );
  };

  const FieldControl = multiline ? Textarea : Input;
  const controlClass = compact ? 'h-9 text-xs' : undefined;

  return (
    <div
      className={cn(
        multiline
          ? 'space-y-4'
          : compact
            ? 'grid grid-cols-1 md:grid-cols-2 gap-3'
            : 'grid grid-cols-1 gap-4',
        className
      )}
    >
      {/* English Field */}
      <div className={compact ? 'space-y-1' : 'space-y-2'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label
            htmlFor={`${idPrefix}-en`}
            className={compact ? 'text-xs' : undefined}
          >
            {labelEn}
          </Label>
          {renderStatusAndAction('en')}
        </div>
        <FieldControl
          id={`${idPrefix}-en`}
          name={nameEn}
          value={valueEn}
          onChange={(e) => handleUserChange('en', e.target.value)}
          required={requiredEn}
          disabled={disabled}
          dir="ltr"
          placeholder={placeholderEn}
          className={controlClass}
        />
        {errorTarget === 'en' && (
          <p
            role="status"
            className="flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400"
          >
            <AlertCircle className="size-3 shrink-0" aria-hidden="true" />
            <span>{copy.failed}</span>
          </p>
        )}
      </div>

      {/* Arabic Field */}
      <div className={compact ? 'space-y-1' : 'space-y-2'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label
            htmlFor={`${idPrefix}-ar`}
            className={compact ? 'text-xs' : undefined}
          >
            {labelAr}
          </Label>
          {renderStatusAndAction('ar')}
        </div>
        <FieldControl
          id={`${idPrefix}-ar`}
          name={nameAr}
          value={valueAr}
          onChange={(e) => handleUserChange('ar', e.target.value)}
          required={requiredAr}
          disabled={disabled}
          dir="rtl"
          placeholder={placeholderAr}
          className={controlClass}
        />
        {errorTarget === 'ar' && (
          <p
            role="status"
            className="flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400"
          >
            <AlertCircle className="size-3 shrink-0" aria-hidden="true" />
            <span>{copy.failed}</span>
          </p>
        )}
      </div>
    </div>
  );
}
