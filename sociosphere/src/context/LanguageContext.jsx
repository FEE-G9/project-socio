import React, { createContext, useContext, useEffect } from "react";
import { createInstance } from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";
import { TRANSLATIONS } from "./translations";

export const LANGUAGES = [
  { code: "en", name: "English", uppercase: "ENGLISH", nativeName: "English", flag: "🇬🇧" },
  { code: "hi", name: "Hindi", uppercase: "HINDI", nativeName: "हिन्दी", flag: "🇮🇳" },
  { code: "fr", name: "French", uppercase: "FRANÇAIS", nativeName: "Français", flag: "🇫🇷" },
  { code: "mr", name: "Marathi", uppercase: "MARATHI", nativeName: "मराठी", flag: "🇮🇳" },
  { code: "es", name: "Spanish", uppercase: "ESPAÑOL", nativeName: "Español", flag: "🇪🇸" },
  { code: "it", name: "Italian", uppercase: "ITALIANO", nativeName: "Italiano", flag: "🇮🇹" },
  { code: "pa", name: "Punjabi", uppercase: "PUNJABI", nativeName: "ਪੰਜਾਬੀ", flag: "🇮🇳" },
  { code: "de", name: "German", uppercase: "DEUTSCH", nativeName: "Deutsch", flag: "🇩🇪" },
  { code: "bn", name: "Bengali", uppercase: "BENGALI", nativeName: "বাংলা", flag: "🇮🇳" },
  { code: "ta", name: "Tamil", uppercase: "TAMIL", nativeName: "தமிழ்", flag: "🇮🇳" },
  { code: "te", name: "Telugu", uppercase: "TELUGU", nativeName: "తెలుగు", flag: "🇮🇳" },
  { code: "gu", name: "Gujarati", uppercase: "GUJARATI", nativeName: "ગુજરાતી", flag: "🇮🇳" },
  { code: "ur", name: "Urdu", uppercase: "URDU", nativeName: "اردو", flag: "🇵🇰" },
  { code: "ar", name: "Arabic", uppercase: "ARABIC", nativeName: "العربية", flag: "🇸🇦" },
  { code: "zh", name: "Chinese", uppercase: "CHINESE", nativeName: "中文", flag: "🇨🇳" },
  { code: "ja", name: "Japanese", uppercase: "JAPANESE", nativeName: "日本語", flag: "🇯🇵" },
  { code: "ru", name: "Russian", uppercase: "RUSSIAN", nativeName: "Русский", flag: "🇷🇺" },
  { code: "pt", name: "Portuguese", uppercase: "PORTUGUÊS", nativeName: "Português", flag: "🇧🇷" },
];

const LanguageContext = createContext(null);

// Keep the existing preference and translations while screens migrate to i18next.
const initialLanguage = (() => {
  try {
    const saved = localStorage.getItem("sociosphere_language");
    return LANGUAGES.some((language) => language.code === saved) ? saved : "en";
  } catch {
    return "en";
  }
})();

const i18n = createInstance();
i18n.use(initReactI18next).init({
  resources: Object.fromEntries(
    Object.entries(TRANSLATIONS).map(([code, translation]) => [code, { common: translation }])
  ),
  lng: initialLanguage,
  fallbackLng: "en",
  defaultNS: "common",
  initAsync: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

export const clearGoogtransCookies = () => {
  try {
    const hostname = window.location.hostname;
    const paths = ["/", window.location.pathname];
    const hostVariants = [
      "",
      hostname,
      "." + hostname,
      ...hostname.split(".").map((_, i, arr) => "." + arr.slice(i).join(".")).filter((d) => d.includes(".")),
    ];

    hostVariants.forEach((domain) => {
      paths.forEach((path) => {
        document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path};${
          domain ? ` domain=${domain};` : ""
        }`;
      });
    });
  } catch {
    // Ignore sandbox / restricted environments
  }
};

export function LanguageProvider({ children }) {
  const { t: translate, i18n: languageService } = useTranslation("common", { i18n });
  const currentLanguage = languageService.language;

  const applyGoogleTranslate = (langCode) => {
    try {
      const hostname = window.location.hostname;
      const paths = ["/", window.location.pathname];
      const hostVariants = [
        "",
        hostname,
        "." + hostname,
        ...hostname.split(".").map((_, i, arr) => "." + arr.slice(i).join(".")).filter((d) => d.includes(".")),
      ];

      if (langCode === "en") {
        // Clear all googtrans cookies so the site renders cleanly in default English
        clearGoogtransCookies();

        const select = document.querySelector(".goog-te-combo");
        if (select && select.value && select.value !== "en") {
          select.value = "en";
          select.dispatchEvent(new Event("change"));
        }
        return;
      }

      // Set target language cookie for Google Translate
      const target = `/auto/${langCode}`;
      hostVariants.forEach((domain) => {
        paths.forEach((path) => {
          document.cookie = `googtrans=${target}; path=${path};${domain ? ` domain=${domain};` : ""}`;
        });
      });

      const select = document.querySelector(".goog-te-combo");
      if (select) {
        select.value = langCode;
        select.dispatchEvent(new Event("change"));
      }
    } catch {
      // Ignore in sandbox or restricted cookie environment
    }
  };

  const changeLanguage = (code) => {
    if (!LANGUAGES.some((language) => language.code === code) || code === currentLanguage) return;
    const previous = currentLanguage;
    languageService.changeLanguage(code);
    try {
      localStorage.setItem("sociosphere_language", code);
    } catch {
      // ignore
    }
    // Clear the cookie before reloading so Google does not reapply the old language.
    if (code === "en" && previous !== "en") {
      clearGoogtransCookies();
      window.location.reload();
    }
  };

  useEffect(() => {
    applyGoogleTranslate(currentLanguage);
    document.documentElement.lang = currentLanguage;

    // The Google widget loads asynchronously and its language selector may not
    // exist yet when the user selects a language.
    const widget = document.getElementById("google_translate_element");
    if (!widget || currentLanguage === "en") return;
    const select = widget.querySelector(".goog-te-combo");
    if (select && [...select.options].some((option) => option.value === currentLanguage)) return;

    const observer = new MutationObserver(() => {
      const combo = widget.querySelector(".goog-te-combo");
      if (!combo || ![...combo.options].some((option) => option.value === currentLanguage)) return;
      observer.disconnect();
      combo.value = currentLanguage;
      combo.dispatchEvent(new Event("change"));
    });
    observer.observe(widget, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [currentLanguage]);

  // Translation helper function
  const t = (key, fallback = "") => {
    return translate(key, { defaultValue: fallback || key });
  };

  const activeLanguageObj =
    LANGUAGES.find((l) => l.code === currentLanguage) || LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        language: currentLanguage,
        setLanguage: changeLanguage,
        changeLanguage,
        currentLanguageObj: activeLanguageObj,
        languages: LANGUAGES,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      language: "en",
      setLanguage: () => {},
      changeLanguage: () => {},
      currentLanguageObj: LANGUAGES[0],
      languages: LANGUAGES,
      t: (key, fallback = "") => fallback || key,
    };
  }
  return context;
}
