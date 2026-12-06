import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { parseHealthSpecialty } from "@/routes/saude";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches the four primary routes instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const path of ["/", "/atleta", "/comissao", "/saude"]) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    }
  });

  it("matches /saude with ?especialidade= and falls back safely to physio on invalid values", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const specialty of ["physio", "medical", "psychology", "nutrition"] as const) {
      const matches = router.matchRoutes("/saude", { especialidade: specialty });
      expect(matches.at(-1)?.routeId).toBe("/saude");
      expect(parseHealthSpecialty(specialty)).toBe(specialty);
    }

    expect(parseHealthSpecialty("invalid-role")).toBe("physio");
    expect(parseHealthSpecialty(undefined)).toBe("physio");
    expect(parseHealthSpecialty(123)).toBe("physio");
  });
});
