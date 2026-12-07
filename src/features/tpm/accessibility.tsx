import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Accessibility, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useTheme } from "./theme-toggle";

export const A11Y_STORAGE_KEY = "tpm-a11y-v1";

export type FontScale = "100" | "112.5" | "125";

export type AccessibilityPreferences = {
  fontScale: FontScale;
  highContrast: boolean;
  cleanReadingFont: boolean;
  reduceMotion: boolean;
};

export const DEFAULT_ACCESSIBILITY_PREFERENCES: AccessibilityPreferences = {
  fontScale: "100",
  highContrast: false,
  cleanReadingFont: false,
  reduceMotion: false,
};

const FONT_SCALE_OPTIONS: ReadonlyArray<{ value: FontScale; label: string; hint: string }> = [
  { value: "100", label: "100%", hint: "Padrão" },
  { value: "112.5", label: "112.5%", hint: "Médio" },
  { value: "125", label: "125%", hint: "Grande" },
];

type AccessibilityContextValue = {
  preferences: AccessibilityPreferences;
  setFontScale: (fontScale: FontScale) => void;
  setHighContrast: (highContrast: boolean) => void;
  setCleanReadingFont: (cleanReadingFont: boolean) => void;
  setReduceMotion: (reduceMotion: boolean) => void;
  resetPreferences: () => void;
};

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function isFontScale(value: unknown): value is FontScale {
  return value === "100" || value === "112.5" || value === "125";
}

function parseStoredPreferences(raw: string | null): AccessibilityPreferences {
  if (!raw) return DEFAULT_ACCESSIBILITY_PREFERENCES;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return DEFAULT_ACCESSIBILITY_PREFERENCES;
    }
    const record = parsed as Record<string, unknown>;
    return {
      fontScale: isFontScale(record["fontScale"])
        ? record["fontScale"]
        : DEFAULT_ACCESSIBILITY_PREFERENCES.fontScale,
      highContrast:
        typeof record["highContrast"] === "boolean"
          ? record["highContrast"]
          : DEFAULT_ACCESSIBILITY_PREFERENCES.highContrast,
      cleanReadingFont:
        typeof record["cleanReadingFont"] === "boolean"
          ? record["cleanReadingFont"]
          : DEFAULT_ACCESSIBILITY_PREFERENCES.cleanReadingFont,
      reduceMotion:
        typeof record["reduceMotion"] === "boolean"
          ? record["reduceMotion"]
          : DEFAULT_ACCESSIBILITY_PREFERENCES.reduceMotion,
    };
  } catch {
    return DEFAULT_ACCESSIBILITY_PREFERENCES;
  }
}

/**
 * Applies accessibility preferences to the root `<html>` element using bracket
 * `dataset[...]` indexing and `--a11y-font-scale` CSS custom property.
 */
export function applyAccessibilityToDocument(preferences: AccessibilityPreferences) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset["fontScale"] = preferences.fontScale;
  root.dataset["contrast"] = preferences.highContrast ? "high" : "normal";
  root.dataset["readingFont"] = preferences.cleanReadingFont ? "clean" : "default";
  root.dataset["reduceMotion"] = preferences.reduceMotion ? "true" : "false";
  root.style.setProperty("--a11y-font-scale", String(Number(preferences.fontScale) / 100));
}

/**
 * Provides global accessibility preferences with SSR-safe `localStorage`
 * persistence and `document.documentElement` synchronization.
 */
export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(
    DEFAULT_ACCESSIBILITY_PREFERENCES,
  );
  const hydratedRef = useRef(false);

  useEffect(() => {
    let loaded = DEFAULT_ACCESSIBILITY_PREFERENCES;
    try {
      loaded = parseStoredPreferences(localStorage.getItem(A11Y_STORAGE_KEY));
    } catch (error) {
      console.error("Não foi possível carregar as preferências de acessibilidade.", error);
    }
    hydratedRef.current = true;
    setPreferences(loaded);
    applyAccessibilityToDocument(loaded);
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    applyAccessibilityToDocument(preferences);
    try {
      localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(preferences));
    } catch (error) {
      console.error("Não foi possível salvar as preferências de acessibilidade.", error);
    }
  }, [preferences]);

  const setFontScale = useCallback((fontScale: FontScale) => {
    setPreferences((prev) => ({ ...prev, fontScale }));
  }, []);

  const setHighContrast = useCallback((highContrast: boolean) => {
    setPreferences((prev) => ({ ...prev, highContrast }));
  }, []);

  const setCleanReadingFont = useCallback((cleanReadingFont: boolean) => {
    setPreferences((prev) => ({ ...prev, cleanReadingFont }));
  }, []);

  const setReduceMotion = useCallback((reduceMotion: boolean) => {
    setPreferences((prev) => ({ ...prev, reduceMotion }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_ACCESSIBILITY_PREFERENCES);
  }, []);

  return (
    <AccessibilityContext.Provider
      value={{
        preferences,
        setFontScale,
        setHighContrast,
        setCleanReadingFont,
        setReduceMotion,
        resetPreferences,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

const FALLBACK_CONTEXT: AccessibilityContextValue = {
  preferences: DEFAULT_ACCESSIBILITY_PREFERENCES,
  setFontScale: () => {},
  setHighContrast: () => {},
  setCleanReadingFont: () => {},
  setReduceMotion: () => {},
  resetPreferences: () => {},
};

/**
 * Returns the global accessibility preferences and mutators.
 * Falls back safely to defaults when rendered outside `AccessibilityProvider`.
 */
export function useAccessibility(): AccessibilityContextValue {
  return useContext(AccessibilityContext) ?? FALLBACK_CONTEXT;
}

/**
 * Accessible trigger and slide-over panel for configuring text scale,
 * high contrast (AAA), clean reading font, and reduced motion.
 */
export function AccessibilityMenu({ compact = false }: { compact?: boolean }) {
  const {
    preferences,
    setFontScale,
    setHighContrast,
    setCleanReadingFont,
    setReduceMotion,
    resetPreferences,
  } = useAccessibility();
  const { theme, setTheme } = useTheme();

  const [open, setOpen] = useState(false);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);

  const setTriggerRef = useCallback(
    (element: HTMLButtonElement | null) => {
      if (compact && element) {
        setPortalContainer(element.closest<HTMLElement>(".phone"));
      }
    },
    [compact],
  );

  const hasCustomizations =
    preferences.fontScale !== DEFAULT_ACCESSIBILITY_PREFERENCES.fontScale ||
    preferences.highContrast !== DEFAULT_ACCESSIBILITY_PREFERENCES.highContrast ||
    preferences.cleanReadingFont !== DEFAULT_ACCESSIBILITY_PREFERENCES.cleanReadingFont ||
    preferences.reduceMotion !== DEFAULT_ACCESSIBILITY_PREFERENCES.reduceMotion;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="quiet"
          size="icon"
          ref={setTriggerRef}
          aria-label="Acessibilidade"
          title="Acessibilidade"
          className={cn("relative min-h-11 min-w-11", compact && "h-11 w-11")}
        >
          <Accessibility aria-hidden="true" />
          {hasCustomizations && (
            <span
              aria-hidden="true"
              className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary"
            />
          )}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        portalContainer={compact ? portalContainer : null}
        {...(compact ? { overlayClassName: "absolute inset-x-0 bottom-0 top-[39px]" } : {})}
        className={
          compact
            ? "absolute inset-x-0 bottom-0 top-[39px] flex h-auto max-h-none w-full max-w-none min-w-0 flex-col gap-5 overflow-y-auto overscroll-contain border-0 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            : "inset-x-0 bottom-0 top-0 flex h-auto max-h-dvh w-screen max-w-none min-w-0 flex-col gap-5 overflow-y-auto overscroll-contain border-l-0 p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:inset-y-0 sm:left-auto sm:h-dvh sm:w-[min(100vw,28rem)] sm:max-w-md sm:gap-6 sm:border-l sm:p-6"
        }
      >
        <SheetHeader className="text-left">
          <SheetTitle className="flex items-center gap-2 text-xl">
            <Accessibility className="h-5 w-5 text-primary" aria-hidden="true" />
            Acessibilidade
          </SheetTitle>
          <SheetDescription>
            Ajuste leitura, contraste e movimento. As preferências ficam salvas neste dispositivo.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6">
          <fieldset className="flex flex-col gap-2.5 border-0 p-0">
            <legend className="text-sm font-semibold text-foreground">Tamanho do texto</legend>
            <div role="group" aria-label="Tamanho do texto" className="grid grid-cols-3 gap-2">
              {FONT_SCALE_OPTIONS.map((option) => {
                const selected = preferences.fontScale === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFontScale(option.value)}
                    className={cn(
                      "flex min-h-11 flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                      selected
                        ? "border-primary bg-primary/10 font-semibold text-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span className="text-sm leading-tight">{option.label}</span>
                    <span className="text-xs leading-tight opacity-80">{option.hint}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="a11y-dark-mode" className="text-sm font-semibold text-foreground">
                Modo escuro
              </Label>
              <span className="text-xs text-muted-foreground">
                Reduz o brilho da tela para maior conforto visual.
              </span>
            </div>
            <Switch
              id="a11y-dark-mode"
              checked={theme === "dark"}
              onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="a11y-high-contrast" className="text-sm font-semibold text-foreground">
                Alto contraste (AAA)
              </Label>
              <span className="text-xs text-muted-foreground">
                Reforça bordas, textos e foco para máxima legibilidade.
              </span>
            </div>
            <Switch
              id="a11y-high-contrast"
              checked={preferences.highContrast}
              onCheckedChange={setHighContrast}
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="a11y-reading-font" className="text-sm font-semibold text-foreground">
                Fonte de leitura limpa
              </Label>
              <span className="text-xs text-muted-foreground">
                Substitui Fraunces por DM Sans nos títulos.
              </span>
            </div>
            <Switch
              id="a11y-reading-font"
              checked={preferences.cleanReadingFont}
              onCheckedChange={setCleanReadingFont}
            />
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-col gap-1">
              <Label htmlFor="a11y-reduce-motion" className="text-sm font-semibold text-foreground">
                Reduzir movimento
              </Label>
              <span className="text-xs text-muted-foreground">
                Desativa transições e animações, complementando o sistema.
              </span>
            </div>
            <Switch
              id="a11y-reduce-motion"
              checked={preferences.reduceMotion}
              onCheckedChange={setReduceMotion}
            />
          </div>
        </div>

        <div className="mt-auto border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={resetPreferences}
            disabled={!hasCustomizations}
          >
            <RotateCcw aria-hidden="true" />
            Restaurar padrões
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
