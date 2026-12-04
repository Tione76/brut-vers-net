import { describe, expect, it } from "vitest";
import { getGuideBySlug, getGuidePublicPath, guides } from "@/site/guides/registry";
import { buildGuideTocH2 } from "@/site/guides/utils";
import { buildGuideJsonLd } from "@/site/schema";
import {
  formatCoverCredit,
  getCoverLicenseUrl,
  getGuideCoverByHref,
  PEXELS_LICENSE_URL,
  resolveGuideCover,
} from "@/site/guides/covers";
import { getGuideHubTeaser } from "@/site/guides/guides-hub-data";
import { getPlanDuSiteSections, getSitemapEntries, isPathIndexable } from "@/site/public-pages";
import {
  SMIC_HOURS_FRESHNESS_LINE,
  SMIC_HOURS_H1,
  SMIC_HOURS_META_DESCRIPTION,
  SMIC_HOURS_PATH,
  SMIC_HOURS_PUBLISHED_AT,
  SMIC_HOURS_SEO_TITLE,
  SMIC_HOURS_SLUG,
  SMIC_HOURS_UPDATED_AT,
  SMIC_HOURS_WEEKLY_MONEY_ROUNDING_NOTE,
  SMIC_HOURS_OVERTIME_QUALIFICATION_NOTE,
  SMIC_HOURS_COMPENSATORY_REST_NOTE,
} from "@/site/smic-heures/data";
import {
  calculateSmicForWeeklyHours,
  formatEuro,
  weeklyToMonthlyHours,
} from "@/site/smic-heures";
import { roundCent } from "@/site/salary-calculator";
import { SMIC_CURRENT, SMIC_LABELS, SMIC_SOURCES } from "@/site/smic/data";

describe("page SMIC selon le nombre d'heures", () => {
  const slug = SMIC_HOURS_SLUG;
  const path = SMIC_HOURS_PATH;

  it("est enregistrée avec le chemin public dédié", () => {
    const guide = getGuideBySlug(slug);
    expect(guide).toBeTruthy();
    expect(getGuidePublicPath(guide!)).toBe(path);
    expect(guides.some((item) => item.slug === slug)).toBe(true);
  });

  it("attache la cover Alena Darmel au registre, OG et Schema", () => {
    const guide = getGuideBySlug(slug)!;
    const cover = resolveGuideCover(guide);
    expect(cover?.src).toBe("/images/covers/guides/SMIC-selon-nombre-heures.webp");
    expect(guide.coverImage?.src).toBe(cover?.src);
    expect(getGuideCoverByHref(path)?.src).toBe(cover?.src);
    expect(formatCoverCredit(cover!.credit)).toBe("Photo de Alena Darmel via Pexels");
    expect(getCoverLicenseUrl(cover!.credit)).toBe(PEXELS_LICENSE_URL);
    expect(cover!.width).toBe(1200);
    expect(cover!.height).toBe(800);
    expect(cover!.alt).toBe(
      "Équipe en réunion autour d'une table examinant des documents et des graphiques dans un bureau",
    );

    const graph = buildGuideJsonLd(guide)["@graph"] as Record<string, unknown>[];
    const image = graph.find(
      (node) => node["@id"] === `https://www.brut-vers-net.fr${path}#primaryimage`,
    ) as Record<string, unknown>;
    const webpage = graph.find((node) => node["@type"] === "WebPage") as Record<string, unknown>;
    const article = graph.find((node) => node["@type"] === "Article") as Record<string, unknown>;
    expect(image?.["@type"]).toBe("ImageObject");
    expect(image?.url).toBe(
      "https://www.brut-vers-net.fr/images/covers/guides/SMIC-selon-nombre-heures.webp",
    );
    expect(image?.contentUrl).toBe(image?.url);
    expect(image?.width).toBe(1200);
    expect(image?.height).toBe(800);
    expect(image?.creditText).toBe("Photo de Alena Darmel via Pexels");
    expect(image?.license).toBe(PEXELS_LICENSE_URL);
    expect((image?.creator as { name: string })?.name).toBe("Alena Darmel");
    expect(webpage?.primaryImageOfPage).toEqual({
      "@id": `https://www.brut-vers-net.fr${path}#primaryimage`,
    });
    expect(article?.image).toEqual({
      "@id": `https://www.brut-vers-net.fr${path}#primaryimage`,
    });
  });

  it("est indexable et présente dans sitemap, plan du site et hub guides", () => {
    expect(isPathIndexable(path)).toBe(true);
    expect(getSitemapEntries().some((entry) => entry.path === path)).toBe(true);
    const planBlob = JSON.stringify(getPlanDuSiteSections());
    expect(planBlob).toContain(path);
    expect(getGuideHubTeaser(slug)).toBeTruthy();
  });

  it("expose H1, title et description distincts de /smic", () => {
    const guide = getGuideBySlug(slug)!;
    const smic = getGuideBySlug("smic")!;
    expect(guide.title).toBe(SMIC_HOURS_H1);
    expect(guide.seoTitle).toBe(SMIC_HOURS_SEO_TITLE);
    expect(guide.description).toBe(SMIC_HOURS_META_DESCRIPTION);
    expect(guide.title).not.toBe(smic.title);
    expect(guide.seoTitle).not.toBe(smic.seoTitle);
    expect(guide.description).not.toBe(smic.description);
    expect(JSON.stringify(guide)).not.toContain("\u2014");
    expect(guide.publishedAt).toBe(SMIC_HOURS_PUBLISHED_AT);
    expect(guide.updatedAt).toBe(SMIC_HOURS_UPDATED_AT);
    expect(guide.introSummary?.items.some((item) => item.includes(SMIC_HOURS_FRESHNESS_LINE))).toBe(
      true,
    );
  });

  it("expose une FAQ HTML visible avec Schema FAQPage aligné", () => {
    const guide = getGuideBySlug(slug)!;
    expect(guide.faq.length).toBeGreaterThanOrEqual(10);
    expect(guide.includeFaqSchema).not.toBe(false);
    expect(guide.faqSectionId).toBe("questions-frequentes");

    const graph = buildGuideJsonLd(guide)["@graph"] as Record<string, unknown>[];
    const faqPage = graph.find((node) => node["@type"] === "FAQPage") as {
      mainEntity?: { name: string; acceptedAnswer?: { text: string } }[];
    };
    expect(faqPage).toBeTruthy();
    const names = (faqPage.mainEntity ?? []).map((item) => item.name);
    expect(names).toEqual(guide.faq.map((item) => item.question));
    const article = graph.find((node) => node["@type"] === "Article");
    expect(article).toBeTruthy();
    const breadcrumb = graph.find((node) => node["@type"] === "BreadcrumbList");
    expect(breadcrumb).toBeTruthy();
  });

  it("canonicalise vers elle-même et non vers /smic", () => {
    const guide = getGuideBySlug(slug)!;
    const graph = buildGuideJsonLd(guide)["@graph"] as Record<string, unknown>[];
    const webpage = graph.find((node) => node["@type"] === "WebPage") as {
      url: string;
      "@id": string;
      datePublished: string;
      dateModified: string;
    };
    expect(webpage.url).toBe(`https://www.brut-vers-net.fr${path}`);
    expect(String(webpage["@id"])).toContain(path);
    expect(webpage.datePublished).toContain("2026-09-18");
    expect(webpage.dateModified).toContain("2026-12-04");
  });

  it("expose les ancres recherchées et les sources officielles à jour", () => {
    const guide = getGuideBySlug(slug)!;
    const ids = [
      "tableau-smic",
      "methode-calcul",
      "smic-20-heures",
      "smic-24-heures",
      "smic-25-heures",
      "smic-28-heures",
      "smic-30-heures",
      "smic-32-heures",
      "smic-35-heures",
      "smic-39-heures",
      "heures-supplementaires-smic",
      "smic-36-a-44-heures",
      "smic-40-heures",
      "smic-44-heures",
    ];
    for (const id of ids) {
      const found =
        guide.sections.some((s) => s.id === id) ||
        guide.sections.some((s) => s.subsections?.some((sub) => sub.id === id));
      expect(found).toBe(true);
    }
    const blob = JSON.stringify(guide);
    expect(blob).toContain(SMIC_SOURCES.tempsPartiel.href);
    expect(blob).toContain(SMIC_SOURCES.arreteMai2026.href);
    expect(blob).toContain(
      "https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006072050/LEGISCTA000006189631/",
    );
    expect(blob).toContain("https://www.service-public.fr/particuliers/vosdroits/F2391");
    expect(blob).toContain(
      "https://www.urssaf.fr/accueil/employeur/cotisations/liste-cotisations/heures-supplementaires.html",
    );
    expect(blob).toContain("36e à la 43e heure");
    expect(blob).toContain("ni travaillées ni rémunérées");
    expect(blob).toContain("durée considérée comme équivalente");
    expect(blob).toContain("CDD d'une durée maximale de sept jours");
    expect(blob).not.toContain("F2460");
    expect(blob).not.toContain("plus recherchées");
    expect(blob).not.toContain("fréquemment recherchée");
    expect(blob).not.toContain("accord collectif plus favorable");
    expect(blob).not.toContain("cas général métropolitain");
    expect(blob).not.toContain("quatre premières heures supplémentaires");
    expect(blob).not.toContain("Le net n'est jamais un montant légal");
    expect(blob).not.toContain("CDD très courts");
  });

  it("aligne FAQ, tableau et moteur sur les mêmes montants", () => {
    const guide = getGuideBySlug(slug)!;
    const r20 = calculateSmicForWeeklyHours(20)!;
    const r32 = calculateSmicForWeeklyHours(32)!;
    const r35 = calculateSmicForWeeklyHours(35)!;
    const r39 = calculateSmicForWeeklyHours(39)!;
    const r40 = calculateSmicForWeeklyHours(40)!;
    const r44 = calculateSmicForWeeklyHours(44)!;
    expect(guide.faq.some((item) => item.answer.includes(formatEuro(r20.monthlyNetEstimated)))).toBe(
      true,
    );
    expect(guide.faq.some((item) => item.answer.includes(formatEuro(r39.monthlyNetEstimated)))).toBe(
      true,
    );
    expect(guide.faq.some((item) => item.answer.includes(formatEuro(r40.monthlyGross)))).toBe(true);
    expect(guide.faq.some((item) => item.answer.includes(formatEuro(r44.monthlyGross)))).toBe(true);
    expect(guide.faq.some((item) => item.answer.includes("ni travaillées ni rémunérées"))).toBe(
      true,
    );
    expect(r32.monthlyGross).toBe(
      roundCent(weeklyToMonthlyHours(32) * SMIC_CURRENT.hourlyGross),
    );
    expect(r35.monthlyGross).toBe(SMIC_CURRENT.monthlyGross);
    expect(r35.monthlyNetEstimated).toBe(SMIC_CURRENT.monthlyNetIndicative);
    expect(r39.monthlyGross).toBe(2168.4);
    expect(guide.introSummary?.items.some((item) => item.includes(SMIC_LABELS.hourlyGross))).toBe(
      true,
    );
    expect(guide.seoTitle).toBe(SMIC_HOURS_SEO_TITLE);
    expect(SMIC_HOURS_SEO_TITLE).not.toContain("2026");
    expect(SMIC_HOURS_SEO_TITLE.endsWith("(mis à jour)")).toBe(true);
    expect(guide.description).not.toContain("2026");
    expect(guide.title).toContain("2026");
    expect(guide.title).toBe(SMIC_HOURS_H1);
    expect(guide.title).toContain("44 h");
  });

  it("est liée depuis la page /smic", () => {
    const smic = getGuideBySlug("smic")!;
    const blob = JSON.stringify(smic.sections);
    expect(blob).toContain(path);
    expect(blob).toContain(
      "voir le SMIC brut et net selon le nombre d'heures travaillées",
    );
  });

  it("conserve les intentions historiques 20–39 h et étend 40–44 h", () => {
    const guide = getGuideBySlug(slug)!;
    const blob = JSON.stringify(guide);
    expect(blob).toContain("temps partiel");
    expect(blob).toContain("heures complémentaires");
    expect(blob).toContain("heures supplémentaires");
    expect(blob).toContain("durée minimale de 24 h applicable");
    expect(blob).not.toContain("durée contractuelle de 10 h à 44 h");
    expect(blob).toContain("durée hebdomadaire de 10 h à 44 h");
    expect(blob).not.toContain("une dérogation est en principe nécessaire");
    expect(blob).toContain(SMIC_HOURS_OVERTIME_QUALIFICATION_NOTE);
    expect(
      blob.split("sont traitées comme des heures supplémentaires").length - 1,
    ).toBe(1);
    expect(blob).toContain(SMIC_HOURS_COMPENSATORY_REST_NOTE);
    expect(blob).toContain("fiche de paie");
    expect(blob).toContain("minimum conventionnel");
    expect(blob).toContain("Cas non couverts");
    expect(blob).toContain("10 h à 44 h");
    expect(blob).toContain("169");
    expect(blob).toContain("10 h à 23 h");
    expect(blob).toContain("48 h");
    expect(blob).toContain("44 h en moyenne");
    expect(blob).toContain("+20 %");
    expect(blob).toContain("KALIARTI000005826386");
    expect(blob).toContain("F1911");
    expect(blob).toContain("D241-21");
    expect(blob).toContain("47,666");
    expect(blob).toContain(SMIC_HOURS_WEEKLY_MONEY_ROUNDING_NOTE);
    expect(
      blob.split("Les montants hebdomadaires affichés sont arrondis au centime").length - 1,
    ).toBe(1);
    expect(blob).toContain(formatEuro(roundCent(SMIC_CURRENT.monthlyGross * 12)));
    expect(blob).toContain("taux constant");
    expect(blob).toContain("projections du calculateur");
    expect(blob).not.toContain("Service-Public publie un SMIC annuel");
    expect(blob).not.toContain("Service-Public ne publie pas de montant annuel");
    expect(blob).toContain("L3123-27");
    expect(blob).toContain("L3123-20");
    expect(blob).toContain("L3123-28");
    expect(blob).toContain("L3123-29");
    expect(blob).toContain("F2617");
    expect(blob).toContain("n'est pas intégrée au calcul du net avant impôt");
    expect(blob).not.toContain("plafond Urssaf retenu");
    expect(blob).not.toContain("Retrouvez également");
    expect(blob).not.toContain("cités ci-dessous");
    expect(guide.sections.some((s) => s.id === "smic-39-heures")).toBe(true);
    expect(guide.sections.some((s) => s.id === "moins-de-24h")).toBe(true);
    expect(guide.sections.some((s) => s.id === "differences-heures")).toBe(true);
    expect(guide.sections.some((s) => s.id === "methodologie-sources")).toBe(false);
    expect(guide.bibliography?.id).toBe("methodologie-sources");
    expect(guide.bibliographyPlacement).toBe("after-faq");

    const toc = buildGuideTocH2(guide);
    const faqIdx = toc.findIndex((entry) => entry.id === "questions-frequentes");
    const methodoIdx = toc.findIndex((entry) => entry.id === "methodologie-sources");
    const conclusionIdx = toc.findIndex((entry) => entry.id === "conclusion");
    expect(methodoIdx).toBe(faqIdx + 1);
    expect(conclusionIdx).toBe(methodoIdx + 1);
  });
});
