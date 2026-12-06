import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DemoProvider, useDemo } from "@/features/tpm/store";
import { createSeed } from "@/data/demo";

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
    expect(localStorage.getItem("tpm-demo-v1")).toBeNull();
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
