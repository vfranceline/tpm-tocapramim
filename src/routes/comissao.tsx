import { createFileRoute } from "@tanstack/react-router";
import { CoachWorkspace } from "@/features/tpm/coach";
import { pageHead } from "@/features/tpm/shared";
export const Route = createFileRoute("/comissao")({
  head: () =>
    pageHead(
      "Visão do elenco",
      "Disponibilidade esportiva, carga e orientações funcionais para a comissão técnica.",
    ),
  component: CoachWorkspace,
});
