import { createFileRoute } from "@tanstack/react-router";
import { HealthWorkspace } from "@/features/tpm/health";
import { pageHead } from "@/features/tpm/shared";
export const Route = createFileRoute("/saude")({
  head: () =>
    pageHead(
      "Central de cuidado",
      "Alertas explicáveis, histórico e providências para o cuidado das atletas.",
    ),
  component: HealthWorkspace,
});
