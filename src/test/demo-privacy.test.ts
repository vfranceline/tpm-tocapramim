import { describe, expect, it } from "vitest";
import {
  addClubShare,
  createSeed,
  evaluateAlert,
  hasClinicalCycleConsent,
  hasNutritionCycleConsent,
  publishNutritionPlan,
  saveClinicalRecord,
  revokeClubShare,
  selectForProfile,
  updateCycleConsent,
} from "@/data/demo";

describe("athlete privacy controls", () => {
  it("only exposes cycle records to health professionals after athlete consent", () => {
    const seed = createSeed();
    seed.checkIns[0]!.cycle = "Cólica";
    seed.checkIns[0]!.cyclePhase = "Menstrual";
    seed.checkIns[0]!.cycleSymptoms = ["Cólicas"];

    const denied = selectForProfile(seed, "health");
    expect(denied.checkIns?.[0]?.cycle).toBe("");
    expect(denied.checkIns?.[0]?.cyclePhase).toBeUndefined();
    expect(denied.checkIns?.[0]?.cycleSymptoms).toBeUndefined();

    const allowed = selectForProfile(updateCycleConsent(seed, "camila", true), "health");
    expect(allowed.checkIns?.[0]?.cycle).toBe("Cólica");
    expect(allowed.checkIns?.[0]?.cyclePhase).toBe("Menstrual");

    const coach = selectForProfile(updateCycleConsent(seed, "camila", true), "coach");
    expect("checkIns" in coach).toBe(false);
  });

  it("records club access grants and revocations in the access history", () => {
    const seed = createSeed();
    const share = {
      id: "club-share-1",
      athleteId: "camila",
      club: "Atlântico FC",
      professionals: ["Fisioterapeuta"],
      sections: {
        injuries: true,
        treatments: true,
        evaluations: true,
        recommendations: true,
        cycle: false,
      },
      validUntil: "2027-01-05T12:00:00.000Z",
      createdAt: "2026-12-06T12:00:00.000Z",
    };

    const granted = addClubShare(seed, share);
    expect(granted.clubShares).toHaveLength(1);
    expect(granted.accessLog[0]?.event).toBe("granted");
    expect(granted.accessLog[0]?.viewer).toBe("Atlântico FC");

    const revoked = revokeClubShare(granted, share.id, "2026-12-07T12:00:00.000Z");
    expect(revoked.clubShares[0]?.revokedAt).toBe("2026-12-07T12:00:00.000Z");
    expect(revoked.accessLog.at(-1)?.event).toBe("revoked");
    expect(revokeClubShare(revoked, share.id, "2026-12-08T12:00:00.000Z")).toBe(revoked);
  });

  it("finds a recurring painful region when check-ins include multiple regions", () => {
    const seed = createSeed();
    const lastThree = seed.checkIns.slice(-3);
    for (const check of lastThree) {
      check.regions = ["joelho", "coxa direita"];
      check.pains = { joelho: 0, "coxa direita": 4 };
      check.region = "joelho";
      check.pain = 2;
    }

    expect(evaluateAlert(seed, "camila")?.region).toBe("coxa direita");

    lastThree[2]!.regions = ["joelho"];
    lastThree[2]!.pains = { joelho: 2 };
    expect(evaluateAlert(seed, "camila")).toBeNull();
  });

  it("saves clinician-entered records and updates the athlete without exposing notes to coaches", () => {
    const seed = createSeed();
    const next = saveClinicalRecord(
      seed,
      {
        id: "clinical-1",
        athleteId: "camila",
        kind: "Avaliação funcional",
        date: "2026-12-06",
        title: "Avaliação de mobilidade",
        region: "coxa direita",
        details: "Mobilidade em acompanhamento.",
        treatment: "Reavaliar em sete dias.",
      },
      {
        status: "Em acompanhamento",
        availability: "Treino adaptado",
        load: 110,
        functional: "Evitar sprints até a reavaliação.",
      },
    );

    expect(next.athletes.find((item) => item.id === "camila")?.status).toBe("Em acompanhamento");
    expect(selectForProfile(next, "health").clinicalRecords?.[0]?.details).toBe(
      "Mobilidade em acompanhamento.",
    );
    expect(selectForProfile(next, "athlete").clinicalRecords?.[0]?.treatment).toBe(
      "Reavaliar em sete dias.",
    );
    expect("clinicalRecords" in selectForProfile(next, "coach")).toBe(false);
    expect(next.providencias).toHaveLength(seed.providencias.length);
  });

  it("isolates menstrual cycle consent between clinical and nutrition views", () => {
    const seed = createSeed();
    // beatriz: cycle true, nutrition false (seed) -> clinical can access, nutrition cannot
    expect(hasClinicalCycleConsent(seed, "beatriz")).toBe(true);
    expect(hasNutritionCycleConsent(seed, "beatriz")).toBe(false);

    // camila: cycle false, nutrition true -> nutrition can access, clinical cannot
    expect(hasClinicalCycleConsent(seed, "camila")).toBe(false);
    expect(hasNutritionCycleConsent(seed, "camila")).toBe(true);

    // Clinical profile still sanitizes cycle when clinical consent is false (camila)
    seed.checkIns[0]!.cycle = "Cólica";
    seed.checkIns[0]!.cyclePhase = "Menstrual";
    const clinical = selectForProfile(seed, "health");
    const camilaCheck = clinical.checkIns?.find((c) => c.id === seed.checkIns[0]!.id);
    expect(camilaCheck?.cycle).toBe("");
    expect(camilaCheck?.cyclePhase).toBeUndefined();

    // But nutrition consent for camila remains true (independent gate)
    expect(hasNutritionCycleConsent(seed, "camila")).toBe(true);
    // And beatriz keeps clinical access even though nutrition is blocked
    expect(hasClinicalCycleConsent(seed, "beatriz")).toBe(true);
    expect(hasNutritionCycleConsent(seed, "beatriz")).toBe(false);
  });

  it("publishes nutrition plan to athlete in real time without leaking clinical/cycle data in logistic note", () => {
    const seed = createSeed();
    const next = publishNutritionPlan(seed, "camila", {
      hydrationTargetMl: 2950,
      activePhase: "pre_jogo",
      publishedText: "Foco: energia disponível e recuperação. Pré-treino: banana + pão. Pós-treino: refeição completa.",
      approvedByAI: true,
      logisticNoteForStaff: "Reforçar pausa de hidratação e oferta de carboidrato + proteína após o treino intenso.",
    });

    const athlete = selectForProfile(next, "athlete", "camila");
    const plan = athlete.nutritionPlans.find((p) => p.athleteId === "camila");
    expect(plan?.hydrationTargetMl).toBe(2950);
    expect(plan?.activePhase).toBe("pre_jogo");
    expect(plan?.publishedBy).toBe("Nut. Sofia Ribeiro");
    expect(plan?.approvedByAI).toBe(true);
    expect(plan?.publishedText).toContain("energia disponível");

    const coach = selectForProfile(next, "coach", "camila");
    const logistic = coach.functional.find((item) => item.action === "Orientação logística de nutrição");
    expect(logistic?.guidance).toContain("hidratação");
    expect(logistic?.guidance.toLowerCase()).not.toContain("cólica");
    expect(logistic?.guidance.toLowerCase()).not.toContain("menstrual");
    expect(logistic?.guidance.toLowerCase()).not.toContain("ciclo");
    expect(logistic?.guidance.toLowerCase()).not.toContain("dor");
    expect(logistic?.guidance.toLowerCase()).not.toContain("lesão");
    expect(logistic?.guidance.toLowerCase()).not.toContain("red-s");
  });
});
