import { describe, it, expect } from "bun:test";
import { renderToString } from "react-dom/server";
import { ExerciseHistorySection } from "./ExerciseHistorySection";

describe("ExerciseHistorySection", () => {
  it("affiche l'état vide avec le titre et le message", () => {
    const html = renderToString(<ExerciseHistorySection history={[]} />);
    expect(html).toContain("Historique par exercice");
    expect(html).toContain("Aucune session");
  });

  it("affiche un groupe avec lien vers la session", () => {
    const history = [
      {
        exerciseId: "e1",
        exerciseName: "Squat",
        sessionCount: 1,
        sessions: [
          {
            sessionId: "s1",
            sessionDate: "2024-06-01",
            mode: "single" as const,
            oneRM: "100",
            oneRMRounded: "100.00",
            variationKg: null,
            variationPct: null,
          },
        ],
      },
    ];
    const html = renderToString(<ExerciseHistorySection history={history} />);
    expect(html).toContain("Squat");
    expect(html).toContain("/sessions/s1");
    expect(html).toContain("Voir le détail");
  });
});
