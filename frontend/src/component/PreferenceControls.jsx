import { Languages, Moon, Sun } from "lucide-react";
import { useApp } from "../context/AppContext.jsx";

export default function PreferenceControls() {
  const { lang, setLang, darkMode, setDarkMode, t } = useApp();
  const switchLanguage = () => setLang(lang === "en" ? "am" : "en");
  const switchTheme = () => setDarkMode((current) => !current);

  return (
    <div className="inline-flex shrink-0 items-center gap-1.5" role="group" aria-label="Display preferences">
      <button
        type="button"
        onClick={switchLanguage}
        aria-label={t.ui.controls.switchLanguage}
        title={t.ui.controls.switchLanguage}
        className="inline-flex h-9 min-w-11 items-center justify-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2 text-xs font-bold text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
      >
        <Languages size={15} aria-hidden="true" />
        <span>{lang === "en" ? "አማ" : "EN"}</span>
      </button>
      <button
        type="button"
        onClick={switchTheme}
        aria-label={darkMode ? t.ui.controls.switchThemeToLight : t.ui.controls.switchThemeToDark}
        title={darkMode ? t.ui.controls.switchThemeToLight : t.ui.controls.switchThemeToDark}
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2 text-xs font-semibold text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
      >
        {darkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
        <span className="hidden lg:inline">
          {darkMode ? t.ui.controls.light : t.ui.controls.dark}
        </span>
      </button>
    </div>
  );
}
