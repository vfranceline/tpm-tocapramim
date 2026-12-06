import type { Athlete, Alert, CheckIn } from "@/data/demo";
import { sleepLabel } from "@/data/demo";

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
  generatedAt,
}: {
  athlete: Athlete;
  alert: Alert;
  checkIns: CheckIn[];
  generatedAt: string;
}) {
  const rows = checkIns
    .slice(-14)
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
  const currentLoad = Math.max(0, Math.min(athlete.load, 200));
  const baselineLoad = Math.max(0, Math.min(100, 200));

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
    .summary{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:18px 0}
    .metric{background:#fff;border:.5px solid rgba(24,24,27,.2);border-radius:16px;padding:18px}
    .metric span{display:block;color:#5f5f66;font-size:13px}
    .metric strong{display:block;margin-top:8px;font-size:26px}
    .blue{color:#2e7da6}.pink{color:#c84673}.green{color:#1d7a5f}
    .chart{display:grid;gap:13px}
    .bar-row{display:grid;grid-template-columns:130px 1fr 54px;gap:12px;align-items:center;font-size:14px}
    .track{height:14px;background:#faf8f5;border:1px solid rgba(24,24,27,.12);border-radius:99px;overflow:hidden}
    .bar{height:100%;border-radius:99px;background:#2e7da6}
    .bar.current{background:#c84673}
    .chart-note{font-size:12px}
    table{width:100%;border-collapse:collapse;font-size:13px}
    th,td{padding:11px 9px;border-bottom:.5px solid rgba(24,24,27,.2);text-align:left}
    th{color:#5f5f66;font-weight:600}
    .section{margin-top:18px}
    .disclaimer{border-left:3px solid #2e7da6;padding-left:13px;margin-top:18px}
    .disclaimer strong{color:#18181b}
    @media(max-width:600px){body{padding:16px 10px}header{display:block}.date{text-align:left;margin-top:12px}.summary{grid-template-columns:1fr}.bar-row{grid-template-columns:100px 1fr 44px}table{font-size:11px}th,td{padding:8px 5px}}
    @media print{body{padding:0;background:#fff}.actions{display:none}header,.panel,.metric{break-inside:avoid;box-shadow:none}.section{break-inside:avoid}}
  </style>
</head>
<body>
  <main>
    <header>
      <div>
        <div class="eyebrow">TPM · Toca Pra Mim · Clube Exemplo FC · Sub-20</div>
        <h1>Relatório de carga e recuperação</h1>
        <p>${escapeHtml(athlete.name)} · ${escapeHtml(athlete.position)}</p>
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
      <article class="metric"><span>Variação sobre a média de 4 semanas</span><strong class="blue">+${alert.loadIncrease}%</strong></article>
      <article class="metric"><span>Sono médio · últimos 14 check-ins</span><strong class="blue">${sleepLabel(alert.sleepAverage)}</strong></article>
    </section>
    <section class="panel section">
      <h2>Carga relativa</h2>
      <div class="chart">
        <div class="bar-row"><span>Média de referência</span><div class="track"><div class="bar" style="width:${baselineLoad / 2}%"></div></div><strong>100%</strong></div>
        <div class="bar-row"><span>Semana atual</span><div class="track"><div class="bar current" style="width:${currentLoad / 2}%"></div></div><strong>${athlete.load}%</strong></div>
      </div>
      <p class="chart-note">A referência corresponde à média das quatro semanas anteriores. A carga é exibida como índice relativo.</p>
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
    <p class="disclaimer"><strong>Leitura de apoio:</strong> carga aumentada, sono e relatos são informações de acompanhamento. Este relatório não faz diagnóstico e não substitui avaliação profissional.</p>
  </main>
</body>
</html>`;
}
