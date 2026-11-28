import type { TranslationDirection } from './translation-service';

export type FieldOriginStatus = 'untouched' | 'source' | 'auto' | 'manual';

export interface BilingualPairState {
  en: string;
  ar: string;
  enStatus: FieldOriginStatus;
  arStatus: FieldOriginStatus;
}

export interface BilingualTransitionResult {
  state: BilingualPairState;
  scheduleTranslation: {
    direction: TranslationDirection;
    sourceText: string;
  } | null;
}

export function createInitialBilingualState(
  en: string,
  ar: string
): BilingualPairState {
  return {
    en,
    ar,
    enStatus: 'untouched',
    arStatus: 'untouched',
  };
}

/**
 * Pure state transition when the admin edits either EN or AR input manually.
 * Guarantees:
 * - Never triggers a translation on initial mount (only on explicit user edits).
 * - Never overwrites a target field that was manually edited by the user (`manual`).
 * - Clearing the source field clears the target ONLY if the target is `auto`.
 */
export function applyUserEditToBilingualState(
  prev: BilingualPairState,
  editedLang: 'en' | 'ar',
  nextValue: string
): BilingualTransitionResult {
  const trimmed = nextValue.trim();

  if (editedLang === 'en') {
    const nextEnStatus: FieldOriginStatus =
      prev.enStatus === 'auto' ? 'manual' : 'source';

    if (!trimmed) {
      return {
        state: {
          en: nextValue,
          ar: prev.arStatus === 'auto' ? '' : prev.ar,
          enStatus: nextEnStatus,
          arStatus: prev.arStatus === 'auto' ? 'untouched' : prev.arStatus,
        },
        scheduleTranslation: null,
      };
    }

    // If the admin manually edited EN after it was auto-translated, do not immediately
    // overwrite AR if AR was the user's source or manual edit.
    const shouldTranslateToAr =
      prev.arStatus !== 'manual' && prev.arStatus !== 'source';

    return {
      state: {
        en: nextValue,
        ar: prev.ar,
        enStatus: prev.enStatus === 'auto' ? 'manual' : 'source',
        arStatus: prev.arStatus,
      },
      scheduleTranslation: shouldTranslateToAr
        ? { direction: 'en-to-ar', sourceText: trimmed }
        : null,
    };
  }

  // editedLang === 'ar'
  const nextArStatus: FieldOriginStatus =
    prev.arStatus === 'auto' ? 'manual' : 'source';

  if (!trimmed) {
    return {
      state: {
        en: prev.enStatus === 'auto' ? '' : prev.en,
        ar: nextValue,
        enStatus: prev.enStatus === 'auto' ? 'untouched' : prev.enStatus,
        arStatus: nextArStatus,
      },
      scheduleTranslation: null,
    };
  }

  const shouldTranslateToEn =
    prev.enStatus !== 'manual' && prev.enStatus !== 'source';

  return {
    state: {
      en: prev.en,
      ar: nextValue,
      enStatus: prev.enStatus,
      arStatus: nextArStatus,
    },
    scheduleTranslation: shouldTranslateToEn
      ? { direction: 'ar-to-en', sourceText: trimmed }
      : null,
  };
}

/**
 * Applies a completed server translation response into the target field WITHOUT
 * scheduling any follow-up translation (loop-free by construction).
 */
export function applyAutoTranslationResult(
  prev: BilingualPairState,
  direction: TranslationDirection,
  translatedText: string,
  force = false
): BilingualPairState {
  if (direction === 'en-to-ar') {
    if (!force && prev.arStatus === 'manual') {
      return prev;
    }
    return {
      ...prev,
      ar: translatedText,
      arStatus: 'auto',
    };
  }

  if (!force && prev.enStatus === 'manual') {
    return prev;
  }
  return {
    ...prev,
    en: translatedText,
    enStatus: 'auto',
  };
}
