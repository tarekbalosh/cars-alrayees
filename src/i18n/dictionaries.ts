import 'server-only';
import { defaultLocale, isValidLocale, type Locale } from './config';

const dictionaries = {
  ar: () => import('./dictionaries/ar.json').then((module) => module.default),
  en: () => import('./dictionaries/en.json').then((module) => module.default),
};

export const getDictionary = async (locale: Locale) => {
  const safeLocale: Locale = isValidLocale(locale) ? locale : defaultLocale;
  return dictionaries[safeLocale]();
};

export type Dictionary = Awaited<ReturnType<typeof getDictionary>>;
