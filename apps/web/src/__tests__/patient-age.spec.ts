import { describe, it, expect } from "bun:test";
import { computeAge } from "@/lib/patient-age";

/**
 * Référence : date « aujourd’hui » alignée sur l’environnement CI / spec (avril 2026).
 */
describe("computeAge", () => {
  it("retourne 26 ans pour une naissance en janvier 2000", () => {
    expect(computeAge("2000-01-01")).toBe(26);
  });

  it("décrémente si l’anniversaire n’est pas encore passé cette année", () => {
    expect(computeAge("2000-08-15")).toBe(25);
  });
});
