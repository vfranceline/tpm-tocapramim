import { useCallback, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";

export const THEME_STORAGE_KEY = "tpm-theme";
export type Theme = "light" | "dark";

export function readTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset["theme"] === "dark" ? "dark" : "light";
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    let savedTheme: string | null = null;
    try {
      savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    } catch (error) {
      console.error("Não foi possível carregar a preferência de tema.", error);
    }

    const initialTheme: Theme = savedTheme === "dark" ? "dark" : "light";
    document.documentElement.dataset["theme"] = initialTheme;
    setThemeState(initialTheme);

    const onThemeChange = (event: Event) => {
      const detail = (event as CustomEvent<{ theme?: Theme }>).detail;
      if (detail?.theme === "dark" || detail?.theme === "light") {
        setThemeState(detail.theme);
      }
    };
    window.addEventListener("tpm-theme-change", onThemeChange);
    return () => window.removeEventListener("tpm-theme-change", onThemeChange);
  }, []);

  const setTheme = useCallback((nextTheme: Theme) => {
    document.documentElement.dataset["theme"] = nextTheme;
    setThemeState(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.error("Não foi possível salvar a preferência de tema.", error);
    }
    window.dispatchEvent(new CustomEvent("tpm-theme-change", { detail: { theme: nextTheme } }));
  }, []);

  const toggleTheme = useCallback(() => {
    const current = document.documentElement.dataset["theme"] === "dark" ? "dark" : "light";
    const nextTheme: Theme = current === "light" ? "dark" : "light";
    document.documentElement.dataset["theme"] = nextTheme;
    setThemeState(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.error("Não foi possível salvar a preferência de tema.", error);
    }
    window.dispatchEvent(new CustomEvent("tpm-theme-change", { detail: { theme: nextTheme } }));
  }, []);

  return { theme, setTheme, toggleTheme };
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  const Icon = theme === "light" ? Moon : Sun;
  const actionLabel = theme === "light" ? "Ativar tema escuro" : "Ativar tema claro";

  return (
    <Button
      type="button"
      variant="quiet"
      size="icon"
      aria-label={actionLabel}
      aria-pressed={theme === "dark"}
      title={actionLabel}
      onClick={toggleTheme}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}
