import type { Athlete, Alert, CheckIn, Injury } from "@/data/demo";
import { sleepLabel } from "@/data/demo";

export type AcwrZone = "underload" | "balanced" | "overload";

export type AcwrSummary = {
  ratio: number;
  acuteLoad: number;
  chronicLoad: number;
  zone: AcwrZone;
  label: string;
};

export function computeAthleteAcwr(
  athlete: Pick<Athlete, "load">,
  checkIns: Array<Pick<CheckIn, "fatigue">>,
): AcwrSummary {
  const chronicLoad = 100;
  const recent14 = checkIns.slice(-14);
  const recent7 = recent14.slice(-7);
  const avgChronicFatigue =
    recent14.length > 0
      ? recent14.reduce((sum, item) => sum + item.fatigue, 0) / recent14.length
      : 0;
  const avgAcuteFatigue =
    recent7.length > 0 ? recent7.reduce((sum, item) => sum + item.fatigue, 0) / recent7.length : 0;
  const fatigueFactor =
    avgChronicFatigue > 0 && avgAcuteFatigue > 0 ? avgAcuteFatigue / avgChronicFatigue : 1;
  const rawRatio = (athlete.load / chronicLoad) * fatigueFactor;
  const ratio = Number(rawRatio.toFixed(2));
  const acuteLoad = Math.round(ratio * chronicLoad);
  const zone: AcwrZone = ratio > 1.3 ? "overload" : ratio < 0.8 ? "underload" : "balanced";
  const label =
    zone === "overload"
      ? "Atenção de sobrecarga"
      : zone === "underload"
        ? "Subcarga / retorno gradual"
        : "Zona de equilíbrio";

  return { ratio, acuteLoad, chronicLoad, zone, label };
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });

export function buildLoadReportHtml({
  athlete,
  alert,
  checkIns,
  injuries = [],
  generatedAt,
}: {
  athlete: Athlete;
  alert?: Alert | null;
  checkIns: CheckIn[];
  injuries?: Injury[];
  generatedAt: string;
}) {
  const recentChecks = checkIns.slice(-14);
  const acwr = computeAthleteAcwr(athlete, recentChecks);
  const loadIncrease = alert ? alert.loadIncrease : athlete.load - 100;
  const loadIncreaseText = loadIncrease >= 0 ? `+${loadIncrease}%` : `${loadIncrease}%`;
  const sleepAverage = alert
    ? alert.sleepAverage
    : recentChecks.length > 0
      ? recentChecks.reduce((sum, item) => sum + item.sleep, 0) / recentChecks.length
      : 0;
  const sleepText = sleepAverage > 0 ? sleepLabel(sleepAverage) : "Sem registros";

  const rows = recentChecks
    .map((check) => {
      const regions = check.regions ?? (check.region ? [check.region] : []);
      const discomfort = regions
        .map((region) => `${region} (${check.pains?.[region] ?? check.pain}/10)`)
        .join(", ");
      return `<tr>
        <td>${escapeHtml(check.day)}</td>
        <td>${sleepLabel(check.sleep)}</td>
        <td>${check.fatigue}/5</td>
        <td>${check.recovery}/5</td>
        <td>${escapeHtml(discomfort || "Sem relato")}</td>
      </tr>`;
    })
    .join("");

  const injuryRows = injuries
    .map(
      (injury) => `<tr>
        <td>${escapeHtml(injury.date)}</td>
        <td>${escapeHtml(injury.region)}</td>
        <td>${escapeHtml(injury.description)}</td>
        <td>${escapeHtml(injury.treatment)}</td>
      </tr>`,
    )
    .join("");

  const currentLoad = Math.max(0, Math.min(athlete.load, 200));
  const acuteLoadBar = Math.max(0, Math.min(acwr.acuteLoad, 200));
  const baselineLoad = Math.max(0, Math.min(acwr.chronicLoad, 200));
  const acwrToneClass =
    acwr.zone === "overload" ? "pink" : acwr.zone === "balanced" ? "green" : "blue";

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Relatório de carga e recuperação · ${escapeHtml(athlete.name)}</title>
  <style>
    :root{font-family:"DM Sans",Arial,sans-serif;color:#18181b;background:#faf8f5}
    *{box-sizing:border-box}
    body{margin:0;padding:36px 20px}
    main{max-width:920px;margin:0 auto}
    header,.panel{background:#fff;border:.5px solid rgba(24,24,27,.2);border-radius:20px;padding:24px}
    header{display:flex;justify-content:space-between;align-items:flex-start;gap:20px}
    .eyebrow{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#5f5f66}
    h1{font-size:clamp(26px,4vw,38px);line-height:1.1;margin:8px 0}
    h2{font-size:21px;margin:0 0 16px}
    p{margin:7px 0;color:#5f5f66;line-height:1.55}
    .date{font-size:13px;color:#5f5f66;text-align:right}
    .actions{display:flex;gap:10px}
    button{border:0;border-radius:999px;padding:12px 18px;font:600 14px Arial,sans-serif;cursor:pointer}
    .print{background:#c84673;color:#fff}
    .back{background:#fff;color:#18181b;border:1px solid rgba(24,24,27,.2)}
    .summary{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:18px 0}
    .metric{background:#fff;border:.5px solid rgba(24,24,27,.2);border-radius:16px;padding:18px}
    .metric span{display:block;color:#5f5f66;font-size:13px}
    .metric strong{display:block;margin-top:8px;font-size:26px}
    .metric small{display:block;margin-top:6px;font-size:12px;color:#5f5f66}
    .blue{color:#2e7da6}.pink{color:#c84673}.green{color:#1d7a5f}
    .chart{display:grid;gap:13px}
    .bar-row{display:grid;grid-template-columns:160px 1fr 64px;gap:12px;align-items:center;font-size:14px}
    .track{height:14px;background:#faf8f5;border:1px solid rgba(24,24,27,.12);border-radius:99px;overflow:hidden}
    .bar{height:100%;border-radius:99px;background:#2e7da6}
    .bar.current{background:#c84673}
    .bar.acute{background:#1d7a5f}
    .bar.acute.overload{background:#c84673}
    .chart-note{font-size:12px}
    table{width:100%;border-collapse:collapse;font-size:13px}
    th,td{padding:11px 9px;border-bottom:.5px solid rgba(24,24,27,.2);text-align:left}
    th{color:#5f5f66;font-weight:600}
    .section{margin-top:18px}
    .disclaimer{border-left:3px solid #2e7da6;padding-left:13px;margin-top:18px}
    .disclaimer strong{color:#18181b}
    @media(max-width:720px){.summary{grid-template-columns:repeat(2,1fr)}}
    @media(max-width:600px){body{padding:16px 10px}header{display:block}.date{text-align:left;margin-top:12px}.summary{grid-template-columns:1fr}.bar-row{grid-template-columns:110px 1fr 48px}table{font-size:11px}th,td{padding:8px 5px}}
    @media print{body{padding:0;background:#fff}.actions{display:none}header,.panel,.metric{break-inside:avoid;box-shadow:none}.section{break-inside:avoid}}
  </style>
</head>
<body>
  <main>
    <header>
      <div>
        <div class="eyebrow">TPM · Toca Pra Mim · Clube Exemplo FC · Sub-20</div>
        <h1>Relatório de carga e recuperação</h1>
        <p>${escapeHtml(athlete.name)} · #${escapeHtml(athlete.number)} · ${escapeHtml(athlete.position)}</p>
      </div>
      <div>
        <p class="date">Gerado em ${escapeHtml(generatedAt)}</p>
        <div class="actions">
          <button class="print" onclick="window.print()">Imprimir / salvar PDF</button>
          <button class="back" onclick="window.close()">Fechar relatório</button>
        </div>
      </div>
    </header>
    <section class="summary">
      <article class="metric"><span>Carga semanal relativa</span><strong class="pink">${athlete.load}%</strong></article>
      <article class="metric"><span>Variação sobre a média de 4 semanas</span><strong class="blue">${loadIncreaseText}</strong></article>
      <article class="metric"><span>ACWR (Aguda / Crônica)</span><strong class="${acwrToneClass}">${acwr.ratio.toFixed(2)}</strong><small>${escapeHtml(acwr.label)}</small></article>
      <article class="metric"><span>Sono médio · últimos 14 check-ins</span><strong class="blue">${sleepText}</strong></article>
    </section>
    <section class="panel section">
      <h2>Carga relativa e ACWR (Aguda vs. Crônica)</h2>
      <div class="chart">
        <div class="bar-row"><span>Carga crônica (4 sem.)</span><div class="track"><div class="bar" style="width:${baselineLoad / 2}%"></div></div><strong>${acwr.chronicLoad}%</strong></div>
        <div class="bar-row"><span>Semana atual</span><div class="track"><div class="bar current" style="width:${currentLoad / 2}%"></div></div><strong>${athlete.load}%</strong></div>
        <div class="bar-row"><span>Carga aguda estimada</span><div class="track"><div class="bar acute ${acwr.zone === "overload" ? "overload" : ""}" style="width:${acuteLoadBar / 2}%"></div></div><strong>${acwr.acuteLoad}%</strong></div>
      </div>
      <p class="chart-note">A referência crônica corresponde à média das quatro semanas anteriores (100%). ACWR acima de 1,30 sinaliza atenção para possível sobrecarga.</p>
    </section>
    <section class="panel section">
      <h2>Histórico de lesões</h2>
      <div style="overflow-x:auto">
        <table>
          <thead><tr><th>Data</th><th>Região</th><th>Descrição</th><th>Tratamento</th></tr></thead>
          <tbody>${injuryRows || '<tr><td colspan="4">Nenhuma lesão prévia registrada.</td></tr>'}</tbody>
        </table>
      </div>
    </section>
    <section class="panel section">
      <h2>Últimos check-ins · sono, fadiga, recuperação e desconforto</h2>
      <div style="overflow-x:auto">
        <table>
          <thead><tr><th>Data</th><th>Sono</th><th>Fadiga</th><th>Recuperação</th><th>Desconforto relatado</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="5">Sem check-ins registrados.</td></tr>'}</tbody>
        </table>
      </div>
    </section>
    <p class="disclaimer"><strong>Leitura de apoio:</strong> carga aumentada, ACWR, sono, histórico de lesões e relatos são informações de acompanhamento. Este relatório não faz diagnóstico, não inclui dados de ciclo menstrual nem notas sigilosas de psicologia, e não substitui avaliação profissional.</p>
  </main>
</body>
</html>`;
}
