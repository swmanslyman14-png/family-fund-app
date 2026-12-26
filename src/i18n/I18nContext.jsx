import React, { createContext, useContext, useEffect, useState } from 'react';
import ar from './ar.json';
import en from './en.json';

const dictionaries = { ar, en };
const I18nContext = createContext(null);

function resolvePath(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

/**
 * Provides bilingual AR (RTL) / EN (LTR) translation lookup and document direction syncing.
 */
export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('ff_lang') || 'ar');

  useEffect(() => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    localStorage.setItem('ff_lang', lang);
  }, [lang]);

  const toggleLang = () => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));

  const t = (key, params = {}) => {
    const raw = resolvePath(dictionaries[lang], key) ?? resolvePath(dictionaries.en, key) ?? key;
    if (typeof raw !== 'string') return key;
    return Object.entries(params).reduce(
      (str, [paramKey, paramVal]) => str.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(paramVal)),
      raw
    );
  };

  /** Picks localized field (`fieldAr` / `fieldEn` or `{ ar, en }`) from mock entities. */
  const loc = (item, field) => {
    if (!item) return '';
    const val = item[field];
    if (val && typeof val === 'object' && ('ar' in val || 'en' in val)) {
      return val[lang] || val.ar || val.en || '';
    }
    const suffix = lang === 'ar' ? 'Ar' : 'En';
    return item[`${field}${suffix}`] || item[field] || '';
  };

  return (
    <I18nContext.Provider value={{ lang, dir: lang === 'ar' ? 'rtl' : 'ltr', setLang, toggleLang, t, loc }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
