import { useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Status } from "@/data/demo";

type SquadAthlete = {
  id: string;
  name: string;
  initials: string;
  number: string;
  position: string;
  status: Status;
  availability: string;
  load: number;
};

type Parameter = "load" | "status" | "availability";

const parameters: Array<{ value: Parameter; label: string }> = [
  { value: "load", label: "Carga da semana (%)" },
  { value: "status", label: "Status funcional" },
  { value: "availability", label: "Disponibilidade esportiva" },
];

const statuses: Status[] = ["Estável", "Atenção", "Em acompanhamento", "Avaliação necessária"];
const availabilities = ["Disponível", "Treino adaptado", "Em avaliação"];

const categoryColors: Record<string, string> = {
  Estável: "var(--readiness)",
  Atenção: "var(--primary)",
  "Em acompanhamento": "var(--data)",
  "Avaliação necessária": "var(--foreground)",
  Disponível: "var(--readiness)",
  "Treino adaptado": "var(--data)",
  "Em avaliação": "var(--primary)",
};

export function SquadParametersChart({
  athletes,
  totalAthletes,
  onSelectAthlete,
}: {
  athletes: SquadAthlete[];
  totalAthletes: number;
  onSelectAthlete: (athlete: SquadAthlete) => void;
}) {
  const [parameter, setParameter] = useState<Parameter>("load");
  const [showTable, setShowTable] = useState(false);
  const parameterLabel = parameters.find((item) => item.value === parameter)!.label;
  const counts =
    parameter === "status"
      ? statuses.map((label) => ({
          label,
          count: athletes.filter((athlete) => athlete.status === label).length,
        }))
      : availabilities.map((label) => ({
          label,
          count: athletes.filter((athlete) => athlete.availability === label).length,
        }));
  const chartData =
    parameter === "load"
      ? athletes.map((athlete) => ({
          ...athlete,
          label: `${athlete.initials} #${athlete.number}`,
          value: athlete.load,
        }))
      : counts.map(({ label, count }) => ({
          label,
          value: count,
          percentage: athletes.length ? Math.round((count / athletes.length) * 100) : 0,
        }));

  return (
    <section className="panel squad-chart-panel" aria-label="Parâmetros funcionais do elenco">
      <div className="squad-chart-heading">
        <div>
          <span className="small-muted">Visão comparativa</span>
          <h2>Parâmetros funcionais do elenco</h2>
        </div>
        <button
          type="button"
          className="squad-table-toggle"
          aria-pressed={showTable}
          onClick={() => setShowTable((visible) => !visible)}
        >
          {showTable ? "Ocultar resumo em tabela" : "Ver resumo em tabela"}
        </button>
      </div>
      <div className="squad-chart-controls" role="group" aria-label="Parâmetro funcional">
        {parameters.map(({ value, label }) => (
          <button
            type="button"
            key={value}
            aria-pressed={parameter === value}
            onClick={() => setParameter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="small-muted" aria-live="polite">
        {parameterLabel} · Exibindo {athletes.length} de {totalAthletes} atletas
      </p>
      {athletes.length === 0 ? (
        <div className="empty-state squad-chart-empty">
          <p>Nenhuma atleta com este status.</p>
        </div>
      ) : (
        <>
          <div className="squad-chart" role="img" aria-label={`Gráfico: ${parameterLabel}`}>
            <ClientOnly fallback={<div className="squad-chart-fallback" />}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 16, right: 12, left: -18, bottom: 8 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value: number) =>
                      parameter === "load" ? `${value}%` : String(value)
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      color: "var(--foreground)",
                    }}
                    formatter={(value: number, _name: string, item) => {
                      const payload = item.payload as (typeof chartData)[number];
                      if ("percentage" in payload) {
                        return [`${value} (${payload.percentage}%)`, payload.label];
                      }
                      return [
                        `${value}% · ${payload.status} · ${payload.availability}`,
                        `${payload.name} · ${payload.position}`,
                      ];
                    }}
                    labelFormatter={(label) => (parameter === "load" ? "" : label)}
                  />
                  {parameter === "load" && (
                    <ReferenceLine
                      y={100}
                      stroke="var(--foreground)"
                      strokeDasharray="4 4"
                      label={{ value: "100%", fill: "var(--foreground)", fontSize: 11 }}
                    />
                  )}
                  <Bar
                    dataKey="value"
                    name={parameterLabel}
                    radius={[5, 5, 0, 0]}
                    onClick={(entry) => {
                      const payload = entry.payload as { id?: string } | undefined;
                      if (parameter === "load" && payload?.id) {
                        const athlete = athletes.find((item) => item.id === payload.id);
                        if (athlete) onSelectAthlete(athlete);
                      }
                    }}
                    cursor={parameter === "load" ? "pointer" : undefined}
                  >
                    <LabelList
                      dataKey="value"
                      position="top"
                      fill="var(--foreground)"
                      fontSize={11}
                      formatter={(value: number) =>
                        parameter === "load" ? `${value}%` : String(value)
                      }
                    />
                    {chartData.map((item) => (
                      <Cell
                        key={"id" in item ? item.id : item.label}
                        fill={
                          parameter === "load"
                            ? item.value > 110
                              ? "var(--primary)"
                              : "var(--data)"
                            : categoryColors[item.label]
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ClientOnly>
          </div>
          {parameter === "load" && (
            <p className="squad-chart-legend">
              <span className="squad-chart-legend-swatch" />
              Carga acima de 110% · linha pontilhada: referência de 100%
            </p>
          )}
          {showTable && (
            <div className="table-wrap squad-summary-wrap">
              {parameter === "load" ? (
                <table className="squad-summary-table">
                  <caption>Resumo da carga da semana por atleta</caption>
                  <thead>
                    <tr>
                      <th scope="col">Atleta</th>
                      <th scope="col">Posição</th>
                      <th scope="col">Status</th>
                      <th scope="col">Disponibilidade</th>
                      <th scope="col">Carga da semana</th>
                    </tr>
                  </thead>
                  <tbody>
                    {athletes.map((athlete) => (
                      <tr key={athlete.id}>
                        <th scope="row">
                          <button
                            type="button"
                            className="squad-athlete-link"
                            onClick={() => onSelectAthlete(athlete)}
                          >
                            {athlete.name} · #{athlete.number}
                          </button>
                        </th>
                        <td>{athlete.position}</td>
                        <td>{athlete.status}</td>
                        <td>{athlete.availability}</td>
                        <td>{athlete.load}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="squad-summary-table">
                  <caption>{parameterLabel} no elenco exibido</caption>
                  <thead>
                    <tr>
                      <th scope="col">Categoria</th>
                      <th scope="col">Atletas</th>
                      <th scope="col">Percentual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {counts.map(({ label, count }) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        <td>{count}</td>
                        <td>
                          {athletes.length ? Math.round((count / athletes.length) * 100) : 0}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
