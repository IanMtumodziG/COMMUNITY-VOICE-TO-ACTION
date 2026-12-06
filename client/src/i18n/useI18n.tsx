import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import en from "./en";
import ny from "./ny";

type Locale = "en" | "ny";

const translations: Record<Locale, Record<string, string>> = { en, ny };

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextType>({
  locale: "en",
  setLocale: () => {},
  t: (key) => key,
});

function getInitialLocale(): Locale {
  try {
    const stored = localStorage.getItem("cva-locale");
    if (stored === "en" || stored === "ny") return stored;
  } catch {}
  return "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(getInitialLocale);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try { localStorage.setItem("cva-locale", l); } catch {}
    document.documentElement.lang = l;
  }, []);

  const t = useCallback(
    (key: string): string => translations[locale]?.[key] ?? translations.en[key] ?? key,
    [locale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();

  return (
    <select
      className="language-switcher"
      value={locale}
      onChange={(e) => setLocale(e.target.value as Locale)}
      aria-label="Select language"
    >
      <option value="en">English</option>
      <option value="ny">Chichewa</option>
    </select>
  );
}
