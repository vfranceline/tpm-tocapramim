import { describe, expect, it } from "vitest";
import {
  addAccessLog,
  addClubShare,
  createSeed,
  evaluateAlert,
  evaluateHormonalFatigueSignal,
  evaluatePsychologySignals,
  hasClinicalCycleConsent,
  hasNutritionCycleConsent,
  migrateDemoState,
  addHydrationLog,
  logAthleteHydration,
  publishNutritionPlan,
  saveNutritionPlan,
  sendNutritionQuestion,
  replyToNutritionQuestion,
  toggleMealAdherence,
  savePsychologyGuidance,
  savePsychologyRecord,
  saveClinicalRecord,
  revokeClubShare,
  selectForProfile,
  updateCycleConsent,
} from "@/data/demo";
import { buildLoadReportHtml } from "@/lib/load-report";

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

  it("limits the coach profile to the sanitized roster and functional data", () => {
    const coach = selectForProfile(createSeed(), "coach");
    expect(Object.keys(coach).sort()).toEqual(["alerts", "athletes", "functional"]);
    expect(coach.athletes[0]).toMatchObject({
      name: expect.any(String),
      initials: expect.any(String),
      number: expect.any(String),
      position: expect.any(String),
      status: expect.any(String),
      availability: expect.any(String),
      load: expect.any(Number),
    });
    for (const forbidden of [
      "checkIns",
      "clinicalRecords",
      "psychologyRecords",
      "nutritionPlans",
      "hydrationLogs",
    ]) {
      expect(forbidden in coach).toBe(false);
    }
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
    const lastThree = seed.checkIns.filter((c) => c.athleteId === "camila").slice(-3);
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

  it("isolates menstrual cycle consent between clinical and nutrition views", () => {
    const seed = createSeed();
    // beatriz: clinical true, nutrition false
    seed.consents = seed.consents.map((c) =>
      c.athleteId === "beatriz"
        ? { ...c, cycle: { ...c.cycle, medicalPhysio: true, nutrition: false } }
        : c.athleteId === "camila"
          ? { ...c, cycle: { ...c.cycle, medicalPhysio: false, nutrition: true } }
          : c,
    );
    expect(hasClinicalCycleConsent(seed, "beatriz")).toBe(true);
    expect(hasNutritionCycleConsent(seed, "beatriz")).toBe(false);

    // camila: nutrition true, clinical false
    expect(hasClinicalCycleConsent(seed, "camila")).toBe(false);
    expect(hasNutritionCycleConsent(seed, "camila")).toBe(true);

    // Clinical profile still sanitizes cycle when clinical consent is false (camila)
    seed.checkIns[0]!.cycle = "Cólica";
    seed.checkIns[0]!.cyclePhase = "Menstrual";
    const clinical = selectForProfile(seed, "medical-physio");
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
      publishedText:
        "Foco: energia disponível e recuperação. Pré-treino: banana + pão. Pós-treino: refeição completa.",
      approvedByAI: true,
      logisticNoteForStaff:
        "Reforçar pausa de hidratação e oferta de carboidrato + proteína após o treino intenso.",
    });

    const athlete = selectForProfile(next, "athlete", "camila");
    const plan = (athlete.nutritionWeekPlans ?? []).find((p) => p.athleteId === "camila");
    expect(plan?.hydrationTargetMl).toBe(2950);
    expect(plan?.activePhase).toBe("pre_jogo");
    expect(plan?.publishedBy).toBe("Nut. Sofia Ribeiro");
    expect(plan?.approvedByAI).toBe(true);
    expect(plan?.publishedText).toContain("energia disponível");

    const coach = selectForProfile(next, "coach", "camila");
    const logistic = coach.functional.find(
      (item) => item.action === "Orientação logística de nutrição",
    );
    expect(logistic?.guidance).toContain("hidratação");
    expect(logistic?.guidance.toLowerCase()).not.toContain("cólica");
    expect(logistic?.guidance.toLowerCase()).not.toContain("menstrual");
    expect(logistic?.guidance.toLowerCase()).not.toContain("ciclo");
    expect(logistic?.guidance.toLowerCase()).not.toContain("dor");
    expect(logistic?.guidance.toLowerCase()).not.toContain("lesão");
    expect(logistic?.guidance.toLowerCase()).not.toContain("red-s");
  });

  it("initializes coherent alerts, check-ins and consents for all athletes in createSeed()", () => {
    const seed = createSeed();

    expect(seed.alerts.length).toBeGreaterThanOrEqual(2);
    expect(seed.alerts.some((a) => a.athleteId === "camila" && a.isNew && !a.resolved)).toBe(true);
    expect(seed.alerts.some((a) => a.athleteId === "dandara" && a.isNew && !a.resolved)).toBe(true);
    expect(evaluateAlert(seed, "camila")?.region).toBe("coxa direita");

    expect(seed.athletes).toHaveLength(15);
    expect(seed.athletes.slice(0, 4).map((a) => a.id)).toEqual([
      "camila",
      "beatriz",
      "larissa",
      "dandara",
    ]);
    expect(new Set(seed.athletes.map((a) => a.id)).size).toBe(15);
    expect(new Set(seed.athletes.map((a) => a.number)).size).toBe(15);
    expect(new Set(seed.athletes.map((a) => a.initials)).size).toBe(15);
    expect(seed.checkIns).toHaveLength(210);
    expect(seed.consents).toHaveLength(15);
    expect(seed.grants).toHaveLength(15);
    expect(seed.nutritionWeekPlans).toHaveLength(15);

    for (const { id } of seed.athletes) {
      expect(seed.checkIns.filter((c) => c.athleteId === id)).toHaveLength(14);
      expect(seed.consents.find((c) => c.athleteId === id)?.cycle).toEqual({
        medicalPhysio: false,
        psychology: false,
        nutrition: false,
      });
      expect(seed.grants.some((g) => g.athleteId === id && g.profile === "coach")).toBe(true);
      expect(seed.nutritionWeekPlans?.some((p) => p.athleteId === id)).toBe(true);
    }
  });

  it("keeps coach, medical-physio, psychology and nutrition views of the 15-athlete seed strictly isolated (LGPD)", () => {
    const seed = createSeed();
    const coach = selectForProfile(seed, "coach");
    expect(coach.athletes).toHaveLength(15);
    expect(coach).not.toHaveProperty("checkIns");
    expect(coach).not.toHaveProperty("injuries");
    expect(coach).not.toHaveProperty("clinicalRecords");
    expect(coach).not.toHaveProperty("psychologyRecords");
    expect(coach).not.toHaveProperty("nutritionPlans");
    expect(coach).not.toHaveProperty("hydrationLogs");
    expect(JSON.stringify(coach).toLowerCase()).not.toContain("cyclephase");

    const medicalPhysio = selectForProfile(seed, "medical-physio");
    expect(medicalPhysio.athletes).toHaveLength(15);
    expect(medicalPhysio).not.toHaveProperty("psychologyRecords");
    expect(medicalPhysio.checkIns.every((c) => c.cycle === "" && !c.cyclePhase)).toBe(true);

    const psychology = selectForProfile(seed, "psychology");
    expect(psychology.athletes).toHaveLength(15);
    expect(psychology).not.toHaveProperty("injuries");
    expect(psychology).not.toHaveProperty("clinicalRecords");
    expect(psychology.checkIns.every((c) => c.cycle === "" && !c.cyclePhase)).toBe(true);

    const nutrition = selectForProfile(seed, "nutrition");
    expect(nutrition.athletes).toHaveLength(15);
    expect(nutrition.nutritionWeekPlans).toHaveLength(15);
    expect(nutrition).not.toHaveProperty("psychologyRecords");
    expect(nutrition).not.toHaveProperty("injuries");
    expect(nutrition.checkIns.every((c) => c.cycle === "" && !c.cyclePhase)).toBe(true);
  });

  it("supports saveClinicalRecord, selectForProfile and addAccessLog for beatriz, larissa and dandara", () => {
    let state = createSeed();

    state = saveClinicalRecord(
      state,
      {
        id: "rec-beatriz",
        athleteId: "beatriz",
        kind: "Avaliação funcional",
        date: "2026-12-06",
        title: "Controle preventivo",
        region: "joelho",
        details: "Sem dor à palpação.",
        treatment: "Manter rotina normal.",
      },
      {
        status: "Estável",
        availability: "Disponível",
        load: 95,
        functional: "Liberada para treinos completos.",
      },
    );

    state = saveClinicalRecord(
      state,
      {
        id: "rec-larissa",
        athleteId: "larissa",
        kind: "Tratamento/recuperação",
        date: "2026-12-06",
        title: "Evolução tornozelo",
        region: "tornozelo",
        details: "Boa resposta ao fortalecimento.",
        treatment: "Seguir treino adaptado.",
      },
      {
        status: "Em acompanhamento",
        availability: "Treino adaptado",
        load: 72,
        functional: "Progressão de campo sem contato.",
      },
    );

    state = addAccessLog(state, {
      id: "access-dandara",
      athleteId: "dandara",
      viewer: "Dra. Helena Duarte · Profissional de saúde",
      dataViewed: "Ficha clínico-esportiva de Dandara L.",
      accessedAt: "2026-12-06T12:00:00.000Z",
      event: "viewed",
    });

    const healthView = selectForProfile(state, "medical-physio");
    expect(healthView.clinicalRecords.map((r) => r.athleteId)).toEqual(["beatriz", "larissa"]);

    const beatrizView = selectForProfile(state, "athlete", "beatriz");
    expect(beatrizView.athletes).toHaveLength(1);
    expect(beatrizView.athletes[0]?.id).toBe("beatriz");
    expect(beatrizView.clinicalRecords).toHaveLength(1);
    expect(beatrizView.clinicalRecords[0]?.id).toBe("rec-beatriz");

    const larissaView = selectForProfile(state, "athlete", "larissa");
    expect(larissaView.clinicalRecords).toHaveLength(1);
    expect(larissaView.clinicalRecords[0]?.id).toBe("rec-larissa");

    expect(state.accessLog.some((entry) => entry.athleteId === "dandara")).toBe(true);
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

  it("records athlete hydration, recovery adherence, and nutrition questions for the selected athlete", () => {
    const seed = createSeed();
    const hydrated = logAthleteHydration(seed, {
      id: "hydration-beatriz",
      athleteId: "beatriz",
      date: "2026-12-06T12:00:00.000Z",
      amountMl: 250,
    });
    const completed = toggleMealAdherence(hydrated, {
      id: "recovery-beatriz",
      athleteId: "beatriz",
      date: "2026-12-06",
      window: "recovery",
    });
    const unchecked = toggleMealAdherence(completed, {
      id: "recovery-toggle",
      athleteId: "beatriz",
      date: "2026-12-06",
      window: "recovery",
    });
    const asked = sendNutritionQuestion(completed, {
      id: "question-beatriz",
      athleteId: "beatriz",
      date: "2026-12-06T12:05:00.000Z",
      message: "Senti desconforto leve após o lanche.",
    });
    const answered = replyToNutritionQuestion(
      asked,
      "question-beatriz",
      "beatriz",
      "Obrigada por contar. Vamos conversar sobre uma opção mais confortável.",
      "2026-12-06T12:10:00.000Z",
      "Nut. Sofia Ribeiro",
    );

    expect(hydrated.hydrationLogs.at(-1)).toMatchObject({
      athleteId: "beatriz",
      amountMl: 250,
    });
    expect(completed.nutritionAdherence).toContainEqual(
      expect.objectContaining({ athleteId: "beatriz", completed: true }),
    );
    expect(unchecked.nutritionAdherence).toContainEqual(
      expect.objectContaining({ athleteId: "beatriz", completed: false }),
    );
    expect(selectForProfile(answered, "athlete", "beatriz").nutritionQuestions[0]?.reply).toContain(
      "Vamos conversar",
    );
    expect(selectForProfile(answered, "nutrition").nutritionQuestions[0]?.message).toContain(
      "desconforto leve",
    );
  });

  it("keeps athlete nutrition questions and adherence private from coaches and psychology", () => {
    const state = sendNutritionQuestion(createSeed(), {
      id: "private-nutrition-question",
      athleteId: "camila",
      date: "2026-12-06T12:00:00.000Z",
      message: "PRIVATE_NUTRITION_GI_NOTE",
    });
    state.nutritionAdherence.push({
      id: "private-nutrition-adherence",
      athleteId: "camila",
      date: "2026-12-06",
      window: "recovery",
      completed: true,
    });

    const coach = selectForProfile(state, "coach");
    const psychology = selectForProfile(state, "health", { specialty: "psychology" });

    for (const profile of [coach, psychology]) {
      expect(JSON.stringify(profile)).not.toContain("PRIVATE_NUTRITION_GI_NOTE");
      expect("nutritionQuestions" in profile).toBe(false);
      expect("nutritionAdherence" in profile).toBe(false);
      expect("hydrationLogs" in profile).toBe(false);
    }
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

    expect(
      selectForProfile(state, "psychology").psychologyRecords.some(
        (record) => record.confidentialNotes === "Conteúdo reservado",
      ),
    ).toBe(true);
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

  it("supports selectForProfile(state, 'health', { specialty }) with strict LGPD isolation", () => {
    let state = createSeed();
    state.checkIns[0]!.cycle = "Cólica leve";
    state.checkIns[0]!.emotionalState = "Foco positivo";
    state.checkIns[0]!.hydrationMl = 2100;
    state = savePsychologyRecord(state, {
      id: "psych-health-1",
      athleteId: "camila",
      date: "2026-12-06",
      authorName: "Psi. Mariana Costa",
      emotionalIndicators: ["Confiança"],
      confidentialNotes: "Sigilo absoluto da psicologia",
    });
    state = saveNutritionPlan(state, {
      id: "nut-health-1",
      athleteId: "camila",
      date: "2026-12-06",
      authorName: "Nut. Sofia Ribeiro",
      title: "Hidratação pós-jogo",
      plan: "Reposição com eletrólitos",
    });
    state = updateCycleConsent(state, "camila", "medicalPhysio", true);

    const physioView = selectForProfile(state, "health", { specialty: "physio" });
    const medicalView = selectForProfile(state, "health", { specialty: "medical" });
    const psychologyView = selectForProfile(state, "health", { specialty: "psychology" });
    const nutritionView = selectForProfile(state, "health", { specialty: "nutrition" });

    expect(physioView.checkIns[0]?.cycle).toBe("Cólica leve");
    expect(medicalView.checkIns[0]?.cycle).toBe("Cólica leve");
    expect("psychologyRecords" in physioView).toBe(false);
    expect("nutritionPlans" in medicalView).toBe(false);
    expect("emotionalState" in medicalView.checkIns[0]!).toBe(false);

    expect(psychologyView.checkIns[0]?.cycle).toBe("");
    expect(
      psychologyView.psychologyRecords.some(
        (record) => record.confidentialNotes === "Sigilo absoluto da psicologia",
      ),
    ).toBe(true);
    expect("clinicalRecords" in psychologyView).toBe(false);

    expect(nutritionView.checkIns[0]?.cycle).toBe("");
    expect(nutritionView.checkIns[0]?.hydrationMl).toBe(2100);
    expect(nutritionView.nutritionPlans[0]?.title).toBe("Hidratação pós-jogo");
    expect("psychologyRecords" in nutritionView).toBe(false);
  });

  it("exposes psychologyRecords only to health psychology and keeps exported load reports free of confidential notes", () => {
    const seed = createSeed();
    const withPrivateNote = savePsychologyRecord(seed, {
      id: "psych-secret-1",
      athleteId: "camila",
      date: "2026-12-06",
      authorName: "Psi. Mariana Costa",
      emotionalIndicators: ["Ansiedade pré-jogo"],
      preGameStress: 5,
      confidentialNotes: "SEGREDO_CLINICO_PSICOLOGIA",
    });
    const withSanitizedGuidance = savePsychologyGuidance(withPrivateNote, {
      id: "guid-psych-1",
      athleteId: "camila",
      action: "Orientação socioemocional da Psicologia Esportiva",
      note: "Orientação socioemocional sanitizada.",
      guidance: "Manter previsibilidade de rotina e reduzir estímulos táticos longos.",
      published: true,
      date: "Hoje · agora",
      authorRole: "psychology",
      authorName: "Psi. Mariana Costa",
      authorSpecialty: "Psicologia esportiva",
    });

    const psychHealth = selectForProfile(withSanitizedGuidance, "health", {
      specialty: "psychology",
    });
    const physioHealth = selectForProfile(withSanitizedGuidance, "health", {
      specialty: "physio",
    });
    const medicalHealth = selectForProfile(withSanitizedGuidance, "health", {
      specialty: "medical",
    });
    const nutritionHealth = selectForProfile(withSanitizedGuidance, "health", {
      specialty: "nutrition",
    });
    const coachView = selectForProfile(withSanitizedGuidance, "coach");

    expect(
      psychHealth.psychologyRecords.some(
        (record) => record.confidentialNotes === "SEGREDO_CLINICO_PSICOLOGIA",
      ),
    ).toBe(true);
    expect("psychologyRecords" in physioHealth).toBe(false);
    expect("psychologyRecords" in medicalHealth).toBe(false);
    expect("psychologyRecords" in nutritionHealth).toBe(false);
    expect("psychologyRecords" in coachView).toBe(false);

    expect(coachView.functional.at(-1)?.guidance).toBe(
      "Manter previsibilidade de rotina e reduzir estímulos táticos longos.",
    );
    expect(JSON.stringify(coachView)).not.toContain("SEGREDO_CLINICO_PSICOLOGIA");

    const camila = physioHealth.athletes.find((a) => a.id === "camila")!;
    const camilaAlert = physioHealth.alerts.find((a) => a.athleteId === "camila")!;
    const reportHtml = buildLoadReportHtml({
      athlete: camila,
      alert: camilaAlert,
      checkIns: withSanitizedGuidance.checkIns.filter((c) => c.athleteId === "camila"),
      generatedAt: "06/12/2026",
    });
    expect(reportHtml).not.toContain("SEGREDO_CLINICO_PSICOLOGIA");

    const camilaSignal = evaluatePsychologySignals(psychHealth.checkIns, "camila");
    expect(camilaSignal).not.toBeNull();
    expect(camilaSignal?.criteria.length).toBeGreaterThanOrEqual(2);
  });

  it("evaluates recurring hormonal fatigue signals descriptively without medical diagnosis", () => {
    const seed = createSeed();
    expect(evaluateHormonalFatigueSignal(seed.checkIns, "camila")).toBeNull();
    expect(evaluateHormonalFatigueSignal(seed.checkIns, "beatriz")).toBeNull();

    const dandaraSignal = evaluateHormonalFatigueSignal(seed.checkIns, "dandara");
    expect(dandaraSignal).not.toBeNull();
    expect(dandaraSignal?.occurrences).toBeGreaterThanOrEqual(2);
    expect(dandaraSignal?.latestImpactLabel).toBe("Intenso");
    expect(dandaraSignal?.disclaimer).toMatch(/não constitui diagnóstico médico/i);
    expect(dandaraSignal?.criteria.some((item) => item.includes("Lútea"))).toBe(true);

    // Explicit "Nenhum" (0) impact suppresses hormonal attribution even in sensitive phase
    const suppressed = seed.checkIns.map((check) =>
      check.athleteId === "dandara" ? { ...check, hormonalFatigueImpact: 0 as const } : check,
    );
    expect(evaluateHormonalFatigueSignal(suppressed, "dandara")).toBeNull();

    // Isolated single day without sustained fatigue does not trigger
    const isolated = [
      {
        athleteId: "beatriz",
        cycle: "Fase: Menstrual",
        cyclePhase: "Menstrual",
        fatigue: 5,
        recovery: 1,
        sleep: 5,
        hormonalFatigueImpact: 3 as const,
      },
    ];
    expect(evaluateHormonalFatigueSignal(isolated, "beatriz")).toBeNull();
  });

  it("isolates hormonal fatigue data and signals from coach and gates health specialties by explicit consent", () => {
    let state = createSeed();

    // Without consent, health profiles receive no hormonal fatigue signal or impact field
    for (const specialty of ["physio", "medical", "psychology", "nutrition"] as const) {
      const view = selectForProfile(state, "health", { specialty, athleteId: "dandara" });
      expect(view.hormonalFatigueSignals).toEqual([]);
      const dandaraCheck = view.checkIns.filter((c) => c.athleteId === "dandara").at(-1);
      expect(dandaraCheck?.hormonalFatigueImpact).toBeUndefined();
      expect(dandaraCheck?.cyclePhase).toBeUndefined();
    }

    // Grant consent only to medicalPhysio and nutrition
    state = updateCycleConsent(state, "dandara", "medicalPhysio", true);
    state = updateCycleConsent(state, "dandara", "nutrition", true);

    const physioAllowed = selectForProfile(state, "health", {
      specialty: "physio",
      athleteId: "dandara",
    });
    expect(physioAllowed.hormonalFatigueSignals).toHaveLength(1);
    expect(physioAllowed.hormonalFatigueSignals[0]?.athleteId).toBe("dandara");
    expect(
      physioAllowed.checkIns.filter((c) => c.athleteId === "dandara").at(-1)?.hormonalFatigueImpact,
    ).toBe(3);

    const nutritionAllowed = selectForProfile(state, "health", {
      specialty: "nutrition",
      athleteId: "dandara",
    });
    expect(nutritionAllowed.hormonalFatigueSignals).toHaveLength(1);
    expect(
      nutritionAllowed.checkIns.filter((c) => c.athleteId === "dandara").at(-1)
        ?.hormonalFatigueImpact,
    ).toBe(3);

    const psychDenied = selectForProfile(state, "health", {
      specialty: "psychology",
      athleteId: "dandara",
    });
    expect(psychDenied.hormonalFatigueSignals).toEqual([]);
    expect(
      psychDenied.checkIns.filter((c) => c.athleteId === "dandara").at(-1)?.hormonalFatigueImpact,
    ).toBeUndefined();

    // Coach NEVER sees hormonal fatigue signals or cycle fields even with all health consents active
    const allHealthConsented = updateCycleConsent(state, "dandara", "psychology", true);
    const coach = selectForProfile(allHealthConsented, "coach");
    expect("hormonalFatigueSignals" in coach).toBe(false);
    expect("checkIns" in coach).toBe(false);
    expect(JSON.stringify(coach)).not.toContain("hormonalFatigueImpact");
    expect(JSON.stringify(coach)).not.toContain("Lútea");

    // Revoking medicalPhysio consent removes the signal immediately without affecting nutrition
    const physioRevoked = updateCycleConsent(allHealthConsented, "dandara", "medicalPhysio", false);
    const physioAfterRevoke = selectForProfile(physioRevoked, "health", {
      specialty: "physio",
      athleteId: "dandara",
    });
    expect(physioAfterRevoke.hormonalFatigueSignals).toEqual([]);
    expect(
      physioAfterRevoke.checkIns.filter((c) => c.athleteId === "dandara").at(-1)
        ?.hormonalFatigueImpact,
    ).toBeUndefined();
    expect(
      selectForProfile(physioRevoked, "health", { specialty: "nutrition", athleteId: "dandara" })
        .hormonalFatigueSignals,
    ).toHaveLength(1);
  });
});
