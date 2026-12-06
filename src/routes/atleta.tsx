import { createFileRoute } from "@tanstack/react-router";
import { AthleteApp } from "@/features/tpm/athlete";
import { pageHead } from "@/features/tpm/shared";
export const Route = createFileRoute("/atleta")({
  head: () =>
    pageHead("Meu cuidado", "Check-in, recomendações e trajetória de Camila no futebol feminino."),
  component: AthleteApp,
});
