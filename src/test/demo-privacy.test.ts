import { describe, expect, it } from "vitest";
import {
  addClubShare,
  createSeed,
  evaluateAlert,
  migrateDemoState,
  addHydrationLog,
  saveNutritionPlan,
  savePsychologyRecord,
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

    const denied = selectForProfile(seed, "medical-physio");
    expect(denied.checkIns?.[0]?.cycle).toBe("");
    expect(denied.checkIns?.[0]?.cyclePhase).toBeUndefined();
    expect(denied.checkIns?.[0]?.cycleSymptoms).toBeUndefined();

    const allowed = selectForProfile(
      updateCycleConsent(seed, "camila", "medicalPhysio", true),
      "medical-physio",
    );
    expect(allowed.checkIns?.[0]?.cycle).toBe("Cólica");
    expect(allowed.checkIns?.[0]?.cyclePhase).toBe("Menstrual");

    const coach = selectForProfile(
      updateCycleConsent(seed, "camila", "medicalPhysio", true),
      "coach",
    );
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
    expect(selectForProfile(next, "medical-physio").clinicalRecords?.[0]?.details).toBe(
      "Mobilidade em acompanhamento.",
    );
    expect(selectForProfile(next, "athlete").clinicalRecords?.[0]?.treatment).toBe(
      "Reavaliar em sete dias.",
    );
    expect("clinicalRecords" in selectForProfile(next, "coach")).toBe(false);
    expect(next.providencias).toHaveLength(seed.providencias.length);
  });

  it("isolates each profile to its approved health data", () => {
    let state = createSeed();
    state.checkIns[0]!.cycle = "Cólicas";
    state.checkIns[0]!.cyclePhase = "Menstrual";
    state.checkIns[0]!.emotionalState = "Ansiedade antes da partida";
    state.checkIns[0]!.mentalFatigue = 4;
    state.checkIns[0]!.preGameStress = 5;
    state.checkIns[0]!.hydrationMl = 1800;
    state.checkIns[0]!.nutritionQuestion = "O que comer antes do jogo?";
    state.psychologyRecords = [
      {
        id: "psych-1",
        athleteId: "camila",
        date: "2026-12-06",
        authorName: "Dra. Psicóloga",
        emotionalIndicators: ["Ansiedade"],
        preGameStress: 5,
        confidentialNotes: "Nota sigilosa de acolhimento",
      },
    ];
    state = saveNutritionPlan(state, {
      id: "nutrition-1",
      athleteId: "camila",
      date: "2026-12-06",
      authorName: "Nutricionista",
      title: "Plano pré-jogo",
      plan: "Hidratação distribuída ao longo do dia",
    });
    state = addHydrationLog(state, {
      id: "hydration-1",
      athleteId: "camila",
      date: "2026-12-06",
      amountMl: 1800,
    });
    const medical = selectForProfile(state, "medical-physio");
    const psychology = selectForProfile(state, "psychology");
    const nutrition = selectForProfile(state, "nutrition");
    const coach = selectForProfile(state, "coach");

    expect(medical.checkIns[0]?.cycle).toBe("");
    expect("emotionalState" in medical.checkIns[0]!).toBe(false);
    expect("psychologyRecords" in medical).toBe(false);
    expect(psychology.checkIns[0]?.preGameStress).toBe(5);
    expect(psychology.psychologyRecords[0]?.confidentialNotes).toBe("Nota sigilosa de acolhimento");
    expect("injuries" in psychology).toBe(false);
    expect("functional" in psychology).toBe(false);
    expect("load" in psychology.athletes[0]!).toBe(false);
    expect(nutrition.checkIns[0]?.energy).toBe(3);
    expect(nutrition.checkIns[0]?.hydrationMl).toBe(1800);
    expect(nutrition.checkIns[0]?.cycle).toBe("");
    expect(nutrition.nutritionPlans[0]?.plan).toContain("Hidratação");
    expect("psychologyRecords" in nutrition).toBe(false);
    expect("functional" in nutrition).toBe(false);
    expect("load" in nutrition.athletes[0]!).toBe(false);
    expect("checkIns" in coach).toBe(false);
    expect("psychologyRecords" in coach).toBe(false);
    expect("nutritionPlans" in coach).toBe(false);
    expect("hydrationLogs" in coach).toBe(false);
  });

  it("grants cycle visibility only to the explicitly consented specialty", () => {
    const state = createSeed();
    state.checkIns[0]!.cycle = "Cólicas";
    const nutritionConsent = updateCycleConsent(state, "camila", "nutrition", true);

    expect(selectForProfile(nutritionConsent, "nutrition").checkIns[0]?.cycle).toBe("Cólicas");
    expect(selectForProfile(nutritionConsent, "medical-physio").checkIns[0]?.cycle).toBe("");
    expect(selectForProfile(nutritionConsent, "psychology").checkIns[0]?.cycle).toBe("");
    expect("checkIns" in selectForProfile(nutritionConsent, "coach")).toBe(false);

    const psychologyConsent = updateCycleConsent(nutritionConsent, "camila", "psychology", true);
    expect(selectForProfile(psychologyConsent, "psychology").checkIns[0]?.cycle).toBe("Cólicas");
    expect(selectForProfile(psychologyConsent, "medical-physio").checkIns[0]?.cycle).toBe("");
  });

  it("keeps psychology notes confidential from every other profile", () => {
    const state = savePsychologyRecord(createSeed(), {
      id: "psych-private",
      athleteId: "camila",
      date: "2026-12-06",
      authorName: "Psicóloga",
      emotionalIndicators: ["Estresse"],
      confidentialNotes: "Conteúdo reservado",
    });

    expect(selectForProfile(state, "psychology").psychologyRecords[0]?.confidentialNotes).toBe(
      "Conteúdo reservado",
    );
    expect("psychologyRecords" in selectForProfile(state, "medical-physio")).toBe(false);
    expect("psychologyRecords" in selectForProfile(state, "nutrition")).toBe(false);
    expect("psychologyRecords" in selectForProfile(state, "coach")).toBe(false);
    expect("emotionalState" in selectForProfile(state, "medical-physio").checkIns[0]!).toBe(false);
  });

  it("migrates valid v1 data and resets invalid payloads safely", () => {
    const seed = createSeed();
    const { schemaVersion: _schemaVersion, ...legacySeed } = seed;
    const legacy = {
      ...legacySeed,
      consents: [{ athleteId: "camila", cycle: true }],
      grants: [{ athleteId: "camila", profile: "health", functional: true }],
      clubShares: [
        {
          id: "legacy-share",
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
          validUntil: "2027-01-05",
          createdAt: "2026-12-06",
        },
      ],
      accessLog: [
        {
          id: "legacy-access",
          athleteId: "camila",
          viewer: "Atlântico FC",
          dataViewed: "Identidade esportiva",
          accessedAt: "2026-12-06",
          event: "granted" as const,
        },
      ],
    };

    const migrated = migrateDemoState(legacy, 1);
    expect(migrated?.schemaVersion).toBe(2);
    expect(migrated?.consents[0]?.cycle).toEqual({
      medicalPhysio: true,
      psychology: false,
      nutrition: false,
    });
    expect(migrated?.checkIns).toHaveLength(seed.checkIns.length);
    expect(migrated?.injuries).toHaveLength(seed.injuries.length);
    expect(migrated?.clubShares[0]?.id).toBe("legacy-share");
    expect(migrated?.accessLog[0]?.id).toBe("legacy-access");
    expect(migrated?.grants[0]?.profile).toBe("medical-physio");
    expect(migrateDemoState("not valid json", 1)).toBeNull();
    expect(migrateDemoState({ athletes: [], checkIns: [] }, 1)).toBeNull();
  });
});
