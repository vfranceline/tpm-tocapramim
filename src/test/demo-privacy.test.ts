import { describe, expect, it } from "vitest";
import {
  addClubShare,
  createSeed,
  evaluateAlert,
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
});
