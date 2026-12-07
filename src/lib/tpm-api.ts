export type TpmCheckIn = {
  atleta: string;
  horas_sono: number;
  dor_muscular: number;
  fase_ciclo: string;
};

export type TpmNutritionDraft = {
  id: number;
  atleta: string;
  risco: "Baixo" | "Atenção" | "Alto";
  confianca_pct: number;
  rascunho_ia: string;
  status: "pendente" | "aprovado";
};

const apiBaseUrl =
  import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "") || "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new Error(
      `Não foi possível conectar à API TPM em ${apiBaseUrl}. Verifique a URL pública e o CORS.`,
      { cause: error },
    );
  }

  if (!response.ok) {
    throw new Error(`A API TPM respondeu com HTTP ${response.status}.`);
  }

  return (await response.json()) as T;
}

export function analyzeTpmCheckIn(input: TpmCheckIn, options?: { signal?: AbortSignal }) {
  return request<TpmNutritionDraft>("/analisar-checkin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: options?.signal,
  });
}

export function approveTpmNutritionDraft(
  draftId: number,
  input: { texto_final: string; nutricionista: string },
) {
  return request<TpmNutritionDraft>(`/aprovar-rascunho/${draftId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}
