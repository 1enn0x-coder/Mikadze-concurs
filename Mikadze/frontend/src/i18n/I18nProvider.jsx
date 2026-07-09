import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import en from "./en";
import ka from "./ka";

const STORAGE_KEY = "storeLanguage";
const DEFAULT_LANGUAGE = "ka";

const translations = {
  en,
  ka,
};

const I18nContext = createContext(null);

function getInitialLanguage() {
  try {
    const savedLanguage = localStorage.getItem(STORAGE_KEY);

    if (savedLanguage === "ka" || savedLanguage === "en") {
      return savedLanguage;
    }
  } catch {
    // localStorage can fail in private browsing or restricted environments.
  }

  return DEFAULT_LANGUAGE;
}

function readTranslation(language, key) {
  return key.split(".").reduce((current, part) => {
    if (!current || typeof current !== "object") {
      return undefined;
    }

    return current[part];
  }, translations[language]);
}

function interpolate(template, params = {}) {
  return String(template).replace(/\{\{(\w+)\}\}/g, (_, key) => {
    return params[key] ?? "";
  });
}

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  const setLanguage = useCallback((nextLanguage) => {
    if (nextLanguage !== "ka" && nextLanguage !== "en") {
      return;
    }

    setLanguageState(nextLanguage);

    try {
      localStorage.setItem(STORAGE_KEY, nextLanguage);
    } catch {
      // Ignore storage write failures.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback(
    (key, params) => {
      const translatedValue =
        readTranslation(language, key) ||
        readTranslation(DEFAULT_LANGUAGE, key) ||
        key;

      return interpolate(translatedValue, params);
    },
    [language],
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t,
    }),
    [language, setLanguage, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);

  if (!context) {
    throw new Error("useI18n must be used inside I18nProvider.");
  }

  return context;
}
