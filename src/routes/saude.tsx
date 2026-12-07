import { createFileRoute } from "@tanstack/react-router";
import type { HealthSpecialtyKey } from "@/data/demo";
import { HealthWorkspace } from "@/features/tpm/health";
import { pageHead } from "@/features/tpm/shared";

const HEALTH_SPECIALTY_KEYS = new Set<HealthSpecialtyKey>([
  "physio",
  "medical",
  "psychology",
  "nutrition",
]);

export function parseHealthSpecialty(value: unknown): HealthSpecialtyKey {
  if (typeof value === "string" && HEALTH_SPECIALTY_KEYS.has(value as HealthSpecialtyKey)) {
    return value as HealthSpecialtyKey;
  }
  return "physio";
}

function SaudeRouteComponent() {
  const { ["especialidade"]: especialidade } = Route.useSearch();
  return <HealthWorkspace initialSpecialty={parseHealthSpecialty(especialidade)} />;
}

export const Route = createFileRoute("/saude")({
  validateSearch: (search: Record<string, unknown>): { especialidade?: HealthSpecialtyKey } => {
    const raw = search["especialidade"];
    if (typeof raw === "string" && HEALTH_SPECIALTY_KEYS.has(raw as HealthSpecialtyKey)) {
      return { especialidade: raw as HealthSpecialtyKey };
    }
    return {};
  },
  head: () =>
    pageHead(
      "Central de cuidado",
      "Alertas explicáveis, histórico e providências para o cuidado das atletas.",
    ),
  component: SaudeRouteComponent,
});
