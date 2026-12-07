import { describe, expect, it } from "vitest";
import { createSeed } from "@/data/demo";
import { buildLoadReportHtml } from "@/lib/load-report";

describe("load review report", () => {
  it("includes load and check-in evidence without including private cycle data", () => {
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

    const html = buildLoadReportHtml({
      athlete,
      alert,
      checkIns: seed.checkIns.filter((c) => c.athleteId === athlete.id),
      generatedAt: "06/12/2026, 11:00",
    });

    expect(html).toContain("Relatório de carga e recuperação");
    expect(html).toContain("124%");
    expect(html).toContain("+24%");
    expect(html).toContain("coxa direita");
    expect(html).not.toContain("Cólica");
    expect(html).toContain("window.print()");
  });

  it("escapes user-provided values in the generated report", () => {
    const seed = createSeed();
    const athlete = { ...seed.athletes[0]!, name: '<img src=x onerror="alert(1)">' };

    const html = buildLoadReportHtml({
      athlete,
      alert: {
        id: "alert-1",
        athleteId: athlete.id,
        region: "coxa",
        consecutive: 3,
        loadIncrease: 24,
        sleepAverage: 5.67,
        isNew: true,
        resolved: false,
      },
      checkIns: [],
      generatedAt: "06/12/2026",
    });

    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).not.toContain('<img src=x onerror="alert(1)">');
  });
});
