import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";

const THEME_STORAGE_KEY = "tpm-theme";
type Theme = "light" | "dark";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    let savedTheme: string | null = null;
    try {
      savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    } catch (error) {
      console.error("Não foi possível carregar a preferência de tema.", error);
    }

    const initialTheme: Theme = savedTheme === "dark" ? "dark" : "light";
    document.documentElement.dataset["theme"] = initialTheme;
    setTheme(initialTheme);
  }, []);

  function toggleTheme() {
    const nextTheme: Theme = theme === "light" ? "dark" : "light";
    document.documentElement.dataset["theme"] = nextTheme;
    setTheme(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.error("Não foi possível salvar a preferência de tema.", error);
    }
  }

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
