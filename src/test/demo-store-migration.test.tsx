import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DemoProvider, useDemo } from "@/features/tpm/store";
import { createSeed, migrateDemoState, selectForProfile } from "@/data/demo";

function StateProbe() {
  const { state } = useDemo();
  return <output data-testid="state-probe">{JSON.stringify(state)}</output>;
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("DemoState v2 persistence", () => {
  it("automatically migrates the v1 localStorage key without losing athlete data", async () => {
    const seed = createSeed();
    const {
      schemaVersion: _schemaVersion,
      psychologyRecords: _psychologyRecords,
      nutritionPlans: _nutritionPlans,
      hydrationLogs: _hydrationLogs,
      foodLogs: _foodLogs,
      ...legacyState
    } = seed;
    localStorage.setItem(
      "tpm-demo-v1",
      JSON.stringify({
        ...legacyState,
        consents: [{ athleteId: "camila", cycle: true }],
        grants: [{ athleteId: "camila", profile: "health", functional: true }],
        providencias: legacyState.providencias.map(
          ({ authorRole: _authorRole, authorName: _authorName, ...item }) => item,
        ),
      }),
    );

    render(
      <DemoProvider>
        <StateProbe />
      </DemoProvider>,
    );

    await waitFor(() => expect(localStorage.getItem("tpm-demo-v2")).not.toBeNull());
    const migrated = JSON.parse(localStorage.getItem("tpm-demo-v2") ?? "{}") as {
      schemaVersion: number;
      checkIns: unknown[];
      injuries: unknown[];
      consents: Array<{
        cycle: { medicalPhysio: boolean; psychology: boolean; nutrition: boolean };
      }>;
      grants: Array<{ profile: string }>;
      providencias: Array<{ authorRole: string; authorName: string }>;
      foodLogs: unknown[];
    };
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.checkIns).toHaveLength(seed.checkIns.length);
    expect(migrated.injuries).toHaveLength(seed.injuries.length);
    expect(migrated.consents[0]?.cycle).toEqual({
      medicalPhysio: true,
      psychology: false,
      nutrition: false,
    });
    expect(migrated.grants[0]?.profile).toBe("medical-physio");
    expect(migrated.providencias[0]?.authorName).toBe("Profissional de saúde");
    expect(migrated.foodLogs).toEqual([]);
    expect(localStorage.getItem("tpm-demo-v1")).toBeNull();
  });

  it("preserves food logs for the athlete and nutritionist, but not the coach", () => {
    const seed = createSeed();
    const migrated = migrateDemoState(
      {
        ...seed,
        foodLogs: [
          {
            id: "food-camila",
            athleteId: "camila",
            date: "2026-12-07",
            window: "pre-training",
            foodIds: ["banana"],
          },
          {
            id: "food-lunch",
            athleteId: "camila",
            date: "2026-12-07",
            window: "daily",
            foodIds: ["rice-beans"],
          },
          {
            id: "food-recovery",
            athleteId: "camila",
            date: "2026-12-07",
            window: "post-training",
            foodIds: ["yogurt-oats"],
          },
        ],
      },
      2,
    );
    expect(migrated).not.toBeNull();
    if (!migrated) return;

    const migratedFoodLogs = [
      {
        id: "food-camila",
        athleteId: "camila",
        date: "2026-12-07",
        window: "pre-training",
        items: [{ foodId: "banana", unit: "unidade" }],
      },
      {
        id: "food-lunch",
        athleteId: "camila",
        date: "2026-12-07",
        window: "daily",
        items: [
          { foodId: "rice", unit: "g" },
          { foodId: "beans", unit: "g" },
        ],
      },
      {
        id: "food-recovery",
        athleteId: "camila",
        date: "2026-12-07",
        window: "post-training",
        items: [
          { foodId: "yogurt", unit: "g" },
          { foodId: "oats", unit: "g" },
        ],
      },
    ];
    expect(selectForProfile(migrated, "athlete", "camila").foodLogs).toEqual(migratedFoodLogs);
    expect(
      selectForProfile(migrated, "health", {
        specialty: "nutrition",
        athleteId: "camila",
      }).foodLogs,
    ).toEqual(migratedFoodLogs);
    expect(selectForProfile(migrated, "coach")).not.toHaveProperty("foodLogs");
    expect(selectForProfile(migrated, "athlete", "beatriz").foodLogs).toEqual([]);
  });

  it("falls back to the seed and persists v2 after corrupted JSON", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    localStorage.setItem("tpm-demo-v1", "{invalid");

    render(
      <DemoProvider>
        <StateProbe />
      </DemoProvider>,
    );

    await waitFor(() => expect(localStorage.getItem("tpm-demo-v2")).not.toBeNull());
    const state = JSON.parse(screen.getByTestId("state-probe").textContent ?? "{}") as {
      schemaVersion: number;
      athletes: Array<{ id: string }>;
    };
    expect(state.schemaVersion).toBe(2);
    expect(state.athletes.map(({ id }) => id)).toEqual(createSeed().athletes.map(({ id }) => id));
    expect(consoleError).toHaveBeenCalled();
  });
});
