import { describe, expect, it } from "vitest";
import {
  ALTERNANCE_H1,
  ALTERNANCE_LABELS,
  ALTERNANCE_META_DESCRIPTION,
  ALTERNANCE_PUBLISHED_AT,
  ALTERNANCE_SEO_TITLE,
  ALTERNANCE_SMIC_MONTHLY_GROSS,
  ALTERNANCE_SOURCES,
  ALTERNANCE_UPDATED_AT,
  APPRENTICESHIP_AMOUNTS,
  APPRENTICESHIP_EXEMPTION_THRESHOLD_GROSS,
  APPRENTICESHIP_INCOME_TAX_EXEMPTION_LIMIT_2025,
  APPRENTICESHIP_RATES,
  APPRENTICESHIP_SHORT_CONTRACT_RATE_BONUS_POINTS,
  computeApprenticeshipAmountFromRate,
  getApprenticeshipAgeBandCards,
  getApprenticeshipTableRows,
  PROFESSIONNALISATION_AMOUNTS,
} from "./data";
import { SMIC_CURRENT } from "@/site/smic/data";

describe("salaire-alternance/data", () => {
  it("réutilise le SMIC central et fixe le seuil d'exonération à 50 %", () => {
    expect(ALTERNANCE_SMIC_MONTHLY_GROSS).toBe(SMIC_CURRENT.monthlyGross);
    expect(ALTERNANCE_SMIC_MONTHLY_GROSS).toBe(1897.35);
    expect(APPRENTICESHIP_EXEMPTION_THRESHOLD_GROSS).toBe(948.68);
    expect(APPRENTICESHIP_INCOME_TAX_EXEMPTION_LIMIT_2025).toBe(21622);
  });

  it("expose le Title evergreen et le H1 daté distincts", () => {
    expect(ALTERNANCE_SEO_TITLE).toBe(
      "Salaire en alternance : combien gagne un apprenti ou un alternant ?",
    );
    expect(ALTERNANCE_SEO_TITLE).not.toMatch(/20\d{2}/);
    expect(ALTERNANCE_H1).toContain("2026");
    expect(ALTERNANCE_H1).not.toBe(ALTERNANCE_SEO_TITLE);
    expect(ALTERNANCE_META_DESCRIPTION.length).toBeGreaterThan(110);
    expect(ALTERNANCE_META_DESCRIPTION.length).toBeLessThan(170);
    expect(ALTERNANCE_PUBLISHED_AT).toBe("2026-09-13");
    expect(ALTERNANCE_UPDATED_AT).toBe("2026-12-04");
  });

  it("fixe la grille d'apprentissage Service-Public (pourcentages et montants)", () => {
    expect(APPRENTICESHIP_RATES[1]).toEqual({
      "16-17": 27,
      "18-20": 43,
      "21-25": 53,
      "26+": 100,
    });
    expect(APPRENTICESHIP_RATES[2]).toEqual({
      "16-17": 39,
      "18-20": 51,
      "21-25": 61,
      "26+": 100,
    });
    expect(APPRENTICESHIP_RATES[3]).toEqual({
      "16-17": 55,
      "18-20": 67,
      "21-25": 78,
      "26+": 100,
    });

    expect(APPRENTICESHIP_AMOUNTS[1]["16-17"]).toBe(512.28);
    expect(APPRENTICESHIP_AMOUNTS[1]["18-20"]).toBe(815.86);
    expect(APPRENTICESHIP_AMOUNTS[1]["21-25"]).toBe(1005.6);
    expect(APPRENTICESHIP_AMOUNTS[1]["26+"]).toBe(1897.35);
    expect(APPRENTICESHIP_AMOUNTS[2]["16-17"]).toBe(739.97);
    expect(APPRENTICESHIP_AMOUNTS[2]["18-20"]).toBe(967.65);
    expect(APPRENTICESHIP_AMOUNTS[2]["21-25"]).toBe(1157.38);
    expect(APPRENTICESHIP_AMOUNTS[3]["16-17"]).toBe(1043.54);
    expect(APPRENTICESHIP_AMOUNTS[3]["18-20"]).toBe(1271.22);
    expect(APPRENTICESHIP_AMOUNTS[3]["21-25"]).toBe(1479.93);
    expect(APPRENTICESHIP_AMOUNTS[3]["26+"]).toBe(1897.35);
  });

  it("fixe les minima de professionnalisation Service-Public", () => {
    expect(PROFESSIONNALISATION_AMOUNTS["under-21"]["below-bac-pro"].amount).toBe(1043.54);
    expect(PROFESSIONNALISATION_AMOUNTS["under-21"]["bac-pro-or-equivalent"].amount).toBe(1233.28);
    expect(PROFESSIONNALISATION_AMOUNTS["21-25"]["below-bac-pro"].amount).toBe(1328.15);
    expect(PROFESSIONNALISATION_AMOUNTS["21-25"]["bac-pro-or-equivalent"].amount).toBe(1517.88);
    expect(PROFESSIONNALISATION_AMOUNTS["26+"]["below-bac-pro"].amount).toBe(1897.35);
  });

  it("génère un tableau apprentissage cohérent et des libellés non vides", () => {
    const rows = getApprenticeshipTableRows();
    expect(rows).toHaveLength(4);
    expect(rows[0][0]).toContain("16");
    expect(ALTERNANCE_LABELS.y1_16).toContain("512");
    expect(ALTERNANCE_LABELS.exemptionThreshold).toContain("948");
    expect(ALTERNANCE_SOURCES.servicePublicApprentissage.href).toContain("service-public");
  });

  it("expose des cartes d'âge verticales et une majoration de 15 points", () => {
    const cards = getApprenticeshipAgeBandCards();
    expect(cards).toHaveLength(4);
    expect(cards[0].details).toHaveLength(3);
    expect(cards[3].details).toHaveLength(1);
    expect(APPRENTICESHIP_SHORT_CONTRACT_RATE_BONUS_POINTS).toBe(15);
    expect(APPRENTICESHIP_AMOUNTS[1]["26+"]).toBe(1897.35);
    expect(computeApprenticeshipAmountFromRate(27)).toBe(512.28);
    expect(computeApprenticeshipAmountFromRate(43)).toBe(815.86);
    expect(computeApprenticeshipAmountFromRate(53)).toBe(1005.6);
    expect(
      Math.abs(computeApprenticeshipAmountFromRate(100) - APPRENTICESHIP_AMOUNTS[1]["26+"]),
    ).toBeLessThanOrEqual(0.01);
    expect(APPRENTICESHIP_EXEMPTION_THRESHOLD_GROSS).toBe(
      Math.round(ALTERNANCE_SMIC_MONTHLY_GROSS * 0.5 * 100) / 100,
    );
  });
});
