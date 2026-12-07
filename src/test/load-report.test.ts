import { describe, expect, it } from "vitest";
import { createSeed } from "@/data/demo";
import { buildLoadReportHtml, computeAthleteAcwr } from "@/lib/load-report";

describe("load review report", () => {
  it("computes deterministic ACWR zones from load and recent fatigue", () => {
    const seed = createSeed();
    const camila = seed.athletes.find((a) => a.id === "camila")!;
    const beatriz = seed.athletes.find((a) => a.id === "beatriz")!;
    const larissa = seed.athletes.find((a) => a.id === "larissa")!;

    const camilaAcwr = computeAthleteAcwr(
      camila,
      seed.checkIns.filter((c) => c.athleteId === "camila"),
    );
    const beatrizAcwr = computeAthleteAcwr(
      beatriz,
      seed.checkIns.filter((c) => c.athleteId === "beatriz"),
    );
    const larissaAcwr = computeAthleteAcwr(
      larissa,
      seed.checkIns.filter((c) => c.athleteId === "larissa"),
    );

    expect(camilaAcwr.ratio).toBeGreaterThan(1.3);
    expect(camilaAcwr.zone).toBe("overload");
    expect(beatrizAcwr.zone).toBe("balanced");
    expect(larissaAcwr.zone).toBe("underload");
  });

  it("includes ACWR, injury history, and check-in evidence without private cycle or psychology data", () => {
    const seed = createSeed();
    const athlete = seed.athletes[0]!;
    const alert = {
      id: "alert-1",
      athleteId: athlete.id,
      region: "coxa direita",
      consecutive: 3,
      loadIncrease: 24,
      sleepAverage: 5.67,
      isNew: true,
      resolved: false,
    };
    seed.checkIns[0]!.cycle = "Cólica";
    seed.checkIns[0]!.cyclePhase = "Menstrual";
    seed.checkIns[0]!.cycleSymptoms = ["Cólicas intensas"];
    seed.checkIns[0]!.emotionalState = "Ansiedade sigilosa pré-jogo";

    const html = buildLoadReportHtml({
      athlete,
      alert,
      checkIns: seed.checkIns.filter((c) => c.athleteId === athlete.id),
      injuries: seed.injuries.filter((i) => i.athleteId === athlete.id),
      generatedAt: "06/12/2026, 11:00",
    });

    expect(html).toContain("Relatório de carga e recuperação");
    expect(html).toContain("124%");
    expect(html).toContain("+24%");
    expect(html).toContain("ACWR (Aguda / Crônica)");
    expect(html).toContain("1.47");
    expect(html).toContain("Histórico de lesões");
    expect(html).toContain("Lesão muscular na coxa direita");
    expect(html).toContain("coxa direita");
    expect(html).not.toContain("Cólica");
    expect(html).not.toContain("Menstrual");
    expect(html).not.toContain("Ansiedade sigilosa pré-jogo");
    expect(html).toContain("window.print()");
  });

  it("supports generating a report without an active alert and escapes untrusted HTML", () => {
    const seed = createSeed();
    const athlete = { ...seed.athletes[1]!, name: '<img src=x onerror="alert(1)">' };

    const html = buildLoadReportHtml({
      athlete,
      alert: null,
      checkIns: [],
      injuries: [
        {
          id: "inj-xss",
          athleteId: athlete.id,
          date: "01 dez 2026",
          region: "<script>bad()</script>",
          description: "Entorse leve",
          treatment: "Fisioterapia",
        },
      ],
      generatedAt: "06/12/2026",
    });

    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).not.toContain('<img src=x onerror="alert(1)">');
    expect(html).toContain("&lt;script&gt;bad()&lt;/script&gt;");
    expect(html).not.toContain("<script>bad()</script>");
    expect(html).toContain("0.92");
  });
});
