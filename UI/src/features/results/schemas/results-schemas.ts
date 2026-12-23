import { z } from "zod";

export const trendsResponseSchema = z.object({
  discoveryId: z.string(),
  generatedAt: z.string(),
  summary: z.object({
    totalCategoryGrowthPct: z.number(),
    fastestGrowingSubCategory: z.string(),
    avgWeeklyRevenueUsd: z.number(),
    topStoreNetwork: z.string(),
  }),
  timeSeries: z.array(
    z.object({
      period: z.string(),
      fluidMilk: z.number(),
      yogurt: z.number(),
      cheese: z.number(),
      plantBased: z.number(),
    }),
  ),
  categoryTrends: z.array(
    z.object({
      category: z.string(),
      subCategory: z.string(),
      growthPct: z.number(),
      revenueSharePct: z.number(),
      trendDirection: z.enum(["UP", "DOWN", "FLAT"]),
    }),
  ),
  brandComparisons: z.array(
    z.object({
      brand: z.string(),
      growthPct: z.number(),
      marginPct: z.number(),
      storePenetrationPct: z.number(),
    }),
  ),
  storeNetworkComparisons: z.array(
    z.object({
      storeNetwork: z.string(),
      growthPct: z.number(),
      avgBasketUsd: z.number(),
      velocityIndex: z.number(),
    }),
  ),
});
export type TrendsResponse = z.infer<typeof trendsResponseSchema>;

export const signalsResponseSchema = z.object({
  discoveryId: z.string(),
  generatedAt: z.string(),
  signals: z.array(
    z.object({
      signalId: z.string(),
      title: z.string(),
      classification: z.string(),
      strength: z.enum(["HIGH", "MEDIUM", "LOW"]),
      confidenceScore: z.number().min(0).max(1),
      description: z.string(),
      relatedCategories: z.array(z.string()),
      relatedBrands: z.array(z.string()),
      timePeriod: z.string(),
    }),
  ),
});
export type SignalsResponse = z.infer<typeof signalsResponseSchema>;

export const rootCauseResponseSchema = z.object({
  discoveryId: z.string(),
  generatedAt: z.string(),
  rootCauses: z.array(
    z.object({
      rootCauseId: z.string(),
      title: z.string(),
      classification: z.string(),
      impactSeverity: z.enum(["HIGH", "MEDIUM", "LOW"]),
      explanation: z.string(),
      supportingEvidence: z.array(z.string()),
      relatedSignalIds: z.array(z.string()),
      categories: z.array(z.string()),
      subCategories: z.array(z.string()),
      storeNetworks: z.array(z.string()),
    }),
  ),
});
export type RootCauseResponse = z.infer<typeof rootCauseResponseSchema>;

export const stockActionResponseSchema = z.object({
  discoveryId: z.string(),
  generatedAt: z.string(),
  actions: z.array(
    z.object({
      actionId: z.string(),
      skuCode: z.string(),
      skuName: z.string(),
      storeNetwork: z.string(),
      riskType: z.enum(["OUT_OF_STOCK_RISK", "OVERSTOCK_RISK", "REPLENISHMENT"]),
      priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
      recommendedAction: z.string(),
      currentDaysOfCover: z.number(),
      targetDaysOfCover: z.number(),
      suggestedUnitsDelta: z.number(),
      rationale: z.string(),
    }),
  ),
});
export type StockActionResponse = z.infer<typeof stockActionResponseSchema>;

export const assortmentPlanResponseSchema = z.object({
  discoveryId: z.string(),
  generatedAt: z.string(),
  projectedRevenueLiftUsd: z.number(),
  projectedMarginDeltaBps: z.number(),
  recommendations: z.array(
    z.object({
      planId: z.string(),
      action: z.enum(["ADD", "EXPAND", "RATIONALIZE", "HOLD"]),
      skuCode: z.string(),
      skuName: z.string(),
      category: z.string(),
      subCategory: z.string(),
      brand: z.string(),
      storeNetwork: z.string(),
      projectedImpactUsd: z.number(),
      justification: z.string(),
    }),
  ),
});
export type AssortmentPlanResponse = z.infer<typeof assortmentPlanResponseSchema>;

export type ResultsTabKey =
  | "trends"
  | "signals"
  | "root-cause"
  | "stock-action"
  | "assortment-plan";
