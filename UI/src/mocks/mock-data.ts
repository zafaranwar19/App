/**
 * Mock fixtures used EXCLUSIVELY by the opt-in MSW network-boundary layer
 * during local development (VITE_ENABLE_MOCK_API=true) and automated tests.
 * Zero React components import from this file.
 */

export const MOCK_USER = {
  id: "USR-101",
  username: "dairy.analyst",
  displayName: "Priya Nair",
  role: "Senior Category Manager",
  permissions: ["discoveries:read", "discoveries:write", "jobs:submit", "results:read"],
};

export interface MockDiscoveryRecord {
  discoveryId: string;
  name: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  status: "DRAFT" | "QUEUED" | "ACCEPTED" | "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED";
  markets: string[];
  businessObjectives: string[];
  latestJobId?: string;
}

export interface MockJobRecord {
  jobId: string;
  discoveryId: string;
  discoveryName: string;
  status: "QUEUED" | "ACCEPTED" | "RUNNING" | "COMPLETED" | "FAILED" | "CANCELLED";
  message: string;
  progressPercent: number | null;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  errorCode?: string;
  errorMessage?: string;
  pollCount: number;
}

const INITIAL_DISCOVERIES: MockDiscoveryRecord[] = [
  {
    discoveryId: "DISC-1001",
    name: "Q4 Fresh Milk Growth — Northeast",
    createdBy: "Priya Nair",
    createdAt: "2026-12-10T09:15:00Z",
    updatedAt: "2026-12-20T14:32:00Z",
    status: "COMPLETED",
    markets: ["Northeast US"],
    businessObjectives: ["Grow Category Share"],
    latestJobId: "JOB-9001",
  },
  {
    discoveryId: "DISC-1002",
    name: "High-Protein Greek Yogurt Assortment",
    createdBy: "Daniel Brooks",
    createdAt: "2026-12-12T11:00:00Z",
    updatedAt: "2026-12-19T16:45:00Z",
    status: "COMPLETED",
    markets: ["Midwest US", "Northeast US"],
    businessObjectives: ["Optimize Assortment", "Launch New SKUs"],
    latestJobId: "JOB-9002",
  },
  {
    discoveryId: "DISC-1003",
    name: "Holiday Artisan Cheese Stock Risk",
    createdBy: "Elena Martinez",
    createdAt: "2026-12-14T08:30:00Z",
    updatedAt: "2026-12-21T09:10:00Z",
    status: "RUNNING",
    markets: ["West Coast US"],
    businessObjectives: ["Reduce Out-of-Stock Risk"],
    latestJobId: "JOB-9003",
  },
  {
    discoveryId: "DISC-1004",
    name: "Plant-Based Oat Milk Pricing Review",
    createdBy: "Marcus Chen",
    createdAt: "2026-12-08T15:20:00Z",
    updatedAt: "2026-12-11T17:05:00Z",
    status: "FAILED",
    markets: ["Southeast US"],
    businessObjectives: ["Defend Margin"],
    latestJobId: "JOB-9004",
  },
  {
    discoveryId: "DISC-1005",
    name: "Organic Butter Seasonal Replenishment",
    createdBy: "Priya Nair",
    createdAt: "2026-12-03T10:00:00Z",
    updatedAt: "2026-12-15T12:20:00Z",
    status: "COMPLETED",
    markets: ["Southwest US"],
    businessObjectives: ["Reduce Overstock", "Improve Shelf Velocity"],
    latestJobId: "JOB-9005",
  },
  {
    discoveryId: "DISC-1006",
    name: "Lactose-Free Dairy Expansion — Urban",
    createdBy: "Hannah Abbott",
    createdAt: "2026-12-01T13:15:00Z",
    updatedAt: "2026-12-09T10:40:00Z",
    status: "COMPLETED",
    markets: ["Northeast US", "West Coast US"],
    businessObjectives: ["Grow Category Share", "Launch New SKUs"],
    latestJobId: "JOB-9006",
  },
];

const INITIAL_JOBS: Record<string, MockJobRecord> = {
  "JOB-9001": {
    jobId: "JOB-9001",
    discoveryId: "DISC-1001",
    discoveryName: "Q4 Fresh Milk Growth — Northeast",
    status: "COMPLETED",
    message: "Market sensing completed successfully. Results are ready.",
    progressPercent: 100,
    createdAt: "2026-12-20T14:25:00Z",
    updatedAt: "2026-12-20T14:32:00Z",
    completedAt: "2026-12-20T14:32:00Z",
    pollCount: 4,
  },
  "JOB-9003": {
    jobId: "JOB-9003",
    discoveryId: "DISC-1003",
    discoveryName: "Holiday Artisan Cheese Stock Risk",
    status: "RUNNING",
    message: "Evaluating store-network replenishment velocity and holiday demand spikes…",
    progressPercent: 52,
    createdAt: "2026-12-21T09:05:00Z",
    updatedAt: "2026-12-21T09:10:00Z",
    pollCount: 1,
  },
  "JOB-9004": {
    jobId: "JOB-9004",
    discoveryId: "DISC-1004",
    discoveryName: "Plant-Based Oat Milk Pricing Review",
    status: "FAILED",
    message: "Upstream POS feed timed out while aggregating regional promo pricing.",
    progressPercent: 38,
    createdAt: "2026-12-11T16:58:00Z",
    updatedAt: "2026-12-11T17:05:00Z",
    errorCode: "SOURCE_FEED_TIMEOUT",
    errorMessage: "Regional POS feed did not respond within the processing window. Please retry the discovery job.",
    pollCount: 3,
  },
};

export const DISCOVERY_OPTIONS_PAYLOAD = {
  markets: [
    { id: "MKT-NE", label: "Northeast US", description: "NY, MA, PA, NJ, CT" },
    { id: "MKT-MW", label: "Midwest US", description: "IL, OH, MI, MN, WI" },
    { id: "MKT-SE", label: "Southeast US", description: "FL, GA, NC, VA, TN" },
    { id: "MKT-SW", label: "Southwest US", description: "TX, AZ, CO, NM" },
    { id: "MKT-WC", label: "West Coast US", description: "CA, WA, OR" },
  ],
  categories: [
    { id: "CAT-MILK", label: "Fluid Milk", description: "Whole, 2%, skim, lactose-free, organic" },
    { id: "CAT-YOGURT", label: "Yogurt & Cultured", description: "Greek, skyr, kefir, drinkable" },
    { id: "CAT-CHEESE", label: "Cheese", description: "Artisan, cheddar, mozzarella, specialty" },
    { id: "CAT-BUTTER", label: "Butter & Spreads", description: "Cultured, grass-fed, whipped" },
    { id: "CAT-ALT", label: "Plant-Based Dairy", description: "Oat, almond, soy, cultured alternatives" },
  ],
  subCategories: [
    { id: "SUB-WHOLE", label: "Whole & Pasture-Raised Milk", parentCategoryId: "CAT-MILK" },
    { id: "SUB-LACTOSE", label: "Lactose-Free Milk", parentCategoryId: "CAT-MILK" },
    { id: "SUB-FLAVORED", label: "Flavored & Protein Milk", parentCategoryId: "CAT-MILK" },
    { id: "SUB-GREEK", label: "High-Protein Greek Yogurt", parentCategoryId: "CAT-YOGURT" },
    { id: "SUB-KEFIR", label: "Kefir & Probiotic Drinks", parentCategoryId: "CAT-YOGURT" },
    { id: "SUB-SKYR", label: "Icelandic Skyr", parentCategoryId: "CAT-YOGURT" },
    { id: "SUB-ARTISAN", label: "Artisan & Farmstead Cheese", parentCategoryId: "CAT-CHEESE" },
    { id: "SUB-SHREDDED", label: "Everyday Shredded & Sliced", parentCategoryId: "CAT-CHEESE" },
    { id: "SUB-SNACK", label: "Snacking Cheese Packs", parentCategoryId: "CAT-CHEESE" },
    { id: "SUB-GRASSFED", label: "Grass-Fed Block Butter", parentCategoryId: "CAT-BUTTER" },
    { id: "SUB-SPREAD", label: "Spreadables & Blends", parentCategoryId: "CAT-BUTTER" },
    { id: "SUB-OAT", label: "Oat Milk & Barista Blends", parentCategoryId: "CAT-ALT" },
    { id: "SUB-ALMOND", label: "Almond & Nut Beverages", parentCategoryId: "CAT-ALT" },
  ],
  storeNetworks: [
    { id: "NET-FLAGSHIP", label: "Flagship Urban Grocers", description: "42 high-footfall stores" },
    { id: "NET-SUBURB", label: "Suburban Supermarkets", description: "128 full-format stores" },
    { id: "NET-EXPRESS", label: "Express Convenience", description: "96 compact dairy coolers" },
    { id: "NET-CLUB", label: "Bulk & Cold-Chain Club", description: "18 multi-pack locations" },
  ],
  timeFrames: [
    { id: "LAST_30_DAYS", label: "Last 30 Days", description: "Short-term demand pulse" },
    { id: "LAST_26_WEEKS", label: "Last 26 Weeks", description: "Semi-annual seasonal trend" },
    { id: "LAST_52_WEEKS", label: "Last 52 Weeks", description: "Full annual baseline" },
  ],
  businessObjectives: [
    { id: "OBJ-SHARE", label: "Grow Category Share" },
    { id: "OBJ-ASSORTMENT", label: "Optimize Assortment" },
    { id: "OBJ-OOS", label: "Reduce Out-of-Stock Risk" },
    { id: "OBJ-OVERSTOCK", label: "Reduce Overstock" },
    { id: "OBJ-MARGIN", label: "Defend Margin" },
    { id: "OBJ-LAUNCH", label: "Launch New SKUs" },
    { id: "OBJ-VELOCITY", label: "Improve Shelf Velocity" },
  ],
  brands: [
    { id: "BRD-MEADOW", label: "MeadowPure Farms" },
    { id: "BRD-ALPINE", label: "Alpine Peak Creamery" },
    { id: "BRD-VALLEY", label: "Green Valley Organic" },
    { id: "BRD-NORDIC", label: "Nordic Spoon" },
    { id: "BRD-HERITAGE", label: "Heritage Pasture" },
    { id: "BRD-OATLYNE", label: "OatLyne Naturals" },
    { id: "BRD-PRIVATE", label: "Store Private Label" },
  ],
  keywords: [
    { id: "KW-PROTEIN", label: "high-protein" },
    { id: "KW-LACTOSE", label: "lactose-free" },
    { id: "KW-GRASSFED", label: "grass-fed" },
    { id: "KW-LOWSUGAR", label: "low-sugar" },
    { id: "KW-PROBIOTIC", label: "probiotic" },
    { id: "KW-A2", label: "A2 milk" },
    { id: "KW-BARISTA", label: "barista oat" },
    { id: "KW-ORGANIC", label: "USDA organic" },
  ],
  dataSources: [
    { id: "DS-POS", label: "Point-of-Sale Scanner Feed", description: "Daily SKU transactions" },
    { id: "DS-INV", label: "Cold-Chain Inventory Ledger", description: "Store DC on-hand & shrink" },
    { id: "DS-LOYALTY", label: "Loyalty Basket Analytics", description: "Repeat & substitution rates" },
    { id: "DS-PRICE", label: "Competitive Price Tracker", description: "Weekly regional shelf audits" },
    { id: "DS-SOCIAL", label: "Consumer Trend & Search Signals", description: "Emerging dietary attributes" },
  ],
  searchLocations: [
    { id: "LOC-REGIONAL", label: "All Selected Markets (Regional)" },
    { id: "LOC-BOSTON", label: "Greater Boston Metro" },
    { id: "LOC-NYC", label: "New York Tri-State" },
    { id: "LOC-CHICAGO", label: "Chicagoland Corridor" },
    { id: "LOC-SFBAY", label: "San Francisco Bay Area" },
    { id: "LOC-AUSTIN", label: "Austin & Central Texas" },
    { id: "LOC-ATLANTA", label: "Metro Atlanta" },
  ],
  constraints: {
    allowCustomKeywords: true,
    maxFileSizeBytes: 10 * 1024 * 1024,
    maxFiles: 10,
    allowedExtensions: [".xlsx", ".json", ".csv"],
  },
};

export let mockAuthenticated = false;
export let mockDiscoveries: MockDiscoveryRecord[] = [];
export let mockJobs: Record<string, MockJobRecord> = {};
let nextSeq = 1007;
let nextJobSeq = 9007;

export function setMockAuthenticated(value: boolean): void {
  mockAuthenticated = value;
}

export function allocateDiscoveryId(): string {
  return `DISC-${nextSeq++}`;
}

export function allocateJobId(): string {
  return `JOB-${nextJobSeq++}`;
}

export function resetMockState(): void {
  mockAuthenticated = false;
  mockDiscoveries = INITIAL_DISCOVERIES.map((d) => ({ ...d, markets: [...d.markets], businessObjectives: [...d.businessObjectives] }));
  mockJobs = Object.fromEntries(Object.entries(INITIAL_JOBS).map(([k, v]) => [k, { ...v }]));
  nextSeq = 1007;
  nextJobSeq = 9007;
}

resetMockState();

export function buildMockResultsTrends(discoveryId: string) {
  return {
    discoveryId,
    generatedAt: "2026-12-23T12:00:00Z",
    summary: {
      totalCategoryGrowthPct: 11.4,
      fastestGrowingSubCategory: "High-Protein Greek Yogurt",
      avgWeeklyRevenueUsd: 284500,
      topStoreNetwork: "Flagship Urban Grocers",
    },
    timeSeries: [
      { period: "W1", fluidMilk: 118000, yogurt: 84000, cheese: 62000, plantBased: 34000 },
      { period: "W2", fluidMilk: 120500, yogurt: 86500, cheese: 63200, plantBased: 35800 },
      { period: "W3", fluidMilk: 119200, yogurt: 91000, cheese: 61800, plantBased: 38200 },
      { period: "W4", fluidMilk: 123400, yogurt: 95200, cheese: 65000, plantBased: 40500 },
      { period: "W5", fluidMilk: 125800, yogurt: 99400, cheese: 67800, plantBased: 42100 },
      { period: "W6", fluidMilk: 128100, yogurt: 103800, cheese: 71200, plantBased: 44600 },
    ],
    categoryTrends: [
      { category: "Yogurt & Cultured", subCategory: "High-Protein Greek Yogurt", growthPct: 18.6, revenueSharePct: 26.4, trendDirection: "UP" },
      { category: "Fluid Milk", subCategory: "Lactose-Free Milk", growthPct: 14.2, revenueSharePct: 21.8, trendDirection: "UP" },
      { category: "Plant-Based Dairy", subCategory: "Oat Milk & Barista Blends", growthPct: 12.9, revenueSharePct: 15.1, trendDirection: "UP" },
      { category: "Cheese", subCategory: "Artisan & Farmstead Cheese", growthPct: 7.4, revenueSharePct: 19.3, trendDirection: "UP" },
      { category: "Butter & Spreads", subCategory: "Grass-Fed Block Butter", growthPct: 4.1, revenueSharePct: 11.2, trendDirection: "FLAT" },
      { category: "Fluid Milk", subCategory: "Conventional Skim Milk", growthPct: -5.3, revenueSharePct: 6.2, trendDirection: "DOWN" },
    ],
    brandComparisons: [
      { brand: "Nordic Spoon", growthPct: 22.4, marginPct: 31.2, storePenetrationPct: 76 },
      { brand: "Alpine Peak Creamery", growthPct: 15.1, marginPct: 29.8, storePenetrationPct: 88 },
      { brand: "MeadowPure Farms", growthPct: 9.8, marginPct: 27.5, storePenetrationPct: 95 },
      { brand: "Green Valley Organic", growthPct: 12.3, marginPct: 33.4, storePenetrationPct: 68 },
      { brand: "Store Private Label", growthPct: 6.2, marginPct: 35.1, storePenetrationPct: 100 },
    ],
    storeNetworkComparisons: [
      { storeNetwork: "Flagship Urban Grocers", growthPct: 16.4, avgBasketUsd: 19.8, velocityIndex: 118 },
      { storeNetwork: "Suburban Supermarkets", growthPct: 10.2, avgBasketUsd: 24.5, velocityIndex: 104 },
      { storeNetwork: "Express Convenience", growthPct: 13.7, avgBasketUsd: 9.4, velocityIndex: 112 },
      { storeNetwork: "Bulk & Cold-Chain Club", growthPct: 7.8, avgBasketUsd: 38.2, velocityIndex: 98 },
    ],
  };
}

export function buildMockResultsSignals(discoveryId: string) {
  return {
    discoveryId,
    generatedAt: "2026-12-23T12:00:00Z",
    signals: [
      {
        signalId: "SIG-201",
        title: "Accelerating Demand for 20g+ Protein Single-Serve Cups",
        classification: "DEMAND_SURGE",
        strength: "HIGH",
        confidenceScore: 0.92,
        description: "Repeat basket frequency rose 27% in Flagship Urban and Express Convenience formats for low-sugar, high-protein cultured cups.",
        relatedCategories: ["Yogurt & Cultured"],
        relatedBrands: ["Nordic Spoon", "Alpine Peak Creamery"],
        timePeriod: "Last 12 Weeks",
      },
      {
        signalId: "SIG-202",
        title: "Lactose-Free Whole Milk Substitution Outpacing Standard Milk",
        classification: "CATEGORY_SHIFT",
        strength: "HIGH",
        confidenceScore: 0.89,
        description: "Loyalty card tracking indicates 14% of conventional whole-milk households shifted at least one weekly trip to lactose-free alternatives.",
        relatedCategories: ["Fluid Milk"],
        relatedBrands: ["MeadowPure Farms", "Green Valley Organic"],
        timePeriod: "Last 26 Weeks",
      },
      {
        signalId: "SIG-203",
        title: "Weekend Out-of-Stock Pattern in Grass-Fed Block Butter",
        classification: "SUPPLY_RISK",
        strength: "MEDIUM",
        confidenceScore: 0.81,
        description: "Zero-inventory shelf scans peak between Friday 16:00 and Sunday 14:00 across 19 Suburban Supermarket stores.",
        relatedCategories: ["Butter & Spreads"],
        relatedBrands: ["Heritage Pasture"],
        timePeriod: "Last 30 Days",
      },
      {
        signalId: "SIG-204",
        title: "Barista Oat Milk Price Sensitivity Threshold",
        classification: "PRICE_ELASTICITY",
        strength: "MEDIUM",
        confidenceScore: 0.77,
        description: "Promotions above $4.49 per 32oz carton produced an immediate 18% drop in trial conversion against Private Label.",
        relatedCategories: ["Plant-Based Dairy"],
        relatedBrands: ["OatLyne Naturals", "Store Private Label"],
        timePeriod: "Last 26 Weeks",
      },
    ],
  };
}

export function buildMockResultsRootCauses(discoveryId: string) {
  return {
    discoveryId,
    generatedAt: "2026-12-23T12:00:00Z",
    rootCauses: [
      {
        rootCauseId: "RC-301",
        title: "Under-allocated Shelf Facings for High-Velocity Protein Yogurt",
        classification: "ASSORTMENT_GAP",
        impactSeverity: "HIGH",
        explanation: "Planogram facings were calibrated to prior-year volume, leaving high-protein single-serve SKUs with only 2.1 days of cover compared to 4.8 days for slow-turning sweetened tubs.",
        supportingEvidence: [
          "68% of stockout alerts occur within 36 hours of mid-week delivery.",
          "Velocity per linear inch is 1.9x higher than category average.",
        ],
        relatedSignalIds: ["SIG-201"],
        categories: ["Yogurt & Cultured"],
        subCategories: ["High-Protein Greek Yogurt", "Icelandic Skyr"],
        storeNetworks: ["Flagship Urban Grocers", "Express Convenience"],
      },
      {
        rootCauseId: "RC-302",
        title: "Household Dietary Switching Driven by Digestive Wellness Trends",
        classification: "CONSUMER_BEHAVIOR",
        impactSeverity: "MEDIUM",
        explanation: "Sustained search growth around lactose-free and A2 protein milk coincides with multi-week loyalty retention once households switch.",
        supportingEvidence: [
          "72% 8-week retention rate among first-time lactose-free milk buyers.",
          "Minimal promo dependence: 84% of units sold at full everyday price.",
        ],
        relatedSignalIds: ["SIG-202"],
        categories: ["Fluid Milk"],
        subCategories: ["Lactose-Free Milk"],
        storeNetworks: ["Flagship Urban Grocers", "Suburban Supermarkets"],
      },
      {
        rootCauseId: "RC-303",
        title: "Static Safety Stock Buffers During Seasonal Baking Peaks",
        classification: "REPLENISHMENT_LAG",
        impactSeverity: "HIGH",
        explanation: "Automated replenishment rules failed to lift weekend safety stock thresholds for grass-fed butter when baking basket penetration jumped.",
        supportingEvidence: [
          "19 stores recorded 2+ consecutive zero-stock weekend snapshots.",
          "Supplier lead time averaged 3.2 days vs planned 2.0 days.",
        ],
        relatedSignalIds: ["SIG-203"],
        categories: ["Butter & Spreads"],
        subCategories: ["Grass-Fed Block Butter"],
        storeNetworks: ["Suburban Supermarkets"],
      },
    ],
  };
}

export function buildMockResultsStockActions(discoveryId: string) {
  return {
    discoveryId,
    generatedAt: "2026-12-23T12:00:00Z",
    actions: [
      {
        actionId: "ACT-401",
        skuCode: "SKU-YG-204",
        skuName: "Nordic Spoon Vanilla Skyr 20g Protein (150g)",
        storeNetwork: "Flagship Urban Grocers",
        riskType: "OUT_OF_STOCK_RISK",
        priority: "HIGH",
        recommendedAction: "Increase order quantity by 35% and add 2 cooler facings",
        currentDaysOfCover: 2.1,
        targetDaysOfCover: 4.5,
        suggestedUnitsDelta: 4200,
        rationale: "Sustained 22.4% brand growth with peak weekday stockouts in urban lunch hours.",
      },
      {
        actionId: "ACT-402",
        skuCode: "SKU-BT-118",
        skuName: "Heritage Pasture Unsalted Grass-Fed Butter (8oz)",
        storeNetwork: "Suburban Supermarkets",
        riskType: "OUT_OF_STOCK_RISK",
        priority: "HIGH",
        recommendedAction: "Raise Thursday pre-weekend safety stock buffer by 28%",
        currentDaysOfCover: 1.8,
        targetDaysOfCover: 5.0,
        suggestedUnitsDelta: 2850,
        rationale: "Supplier lead-time drift combined with elevated weekend baking demand.",
      },
      {
        actionId: "ACT-403",
        skuCode: "SKU-MK-044",
        skuName: "MeadowPure Lactose-Free Whole Milk (64oz)",
        storeNetwork: "Suburban Supermarkets",
        riskType: "REPLENISHMENT",
        priority: "MEDIUM",
        recommendedAction: "Shift delivery cadence from 2x to 3x per week in top 35 stores",
        currentDaysOfCover: 3.1,
        targetDaysOfCover: 4.5,
        suggestedUnitsDelta: 1900,
        rationale: "Household substitution is driving consistent mid-week depletion.",
      },
      {
        actionId: "ACT-404",
        skuCode: "SKU-MK-019",
        skuName: "Conventional Skim Milk Gallon",
        storeNetwork: "Express Convenience",
        riskType: "OVERSTOCK_RISK",
        priority: "MEDIUM",
        recommendedAction: "Trim standing replenishment order by 18% to reduce shrink",
        currentDaysOfCover: 8.6,
        targetDaysOfCover: 5.0,
        suggestedUnitsDelta: -1150,
        rationale: "Category velocity declined 5.3% YoY with elevated expiration markdowns.",
      },
    ],
  };
}

export function buildMockResultsAssortmentPlan(discoveryId: string) {
  return {
    discoveryId,
    generatedAt: "2026-12-23T12:00:00Z",
    projectedRevenueLiftUsd: 486000,
    projectedMarginDeltaBps: 115,
    recommendations: [
      {
        planId: "PLN-501",
        action: "ADD",
        skuCode: "SKU-YG-512",
        skuName: "Nordic Spoon Plain High-Protein Cup (150g)",
        category: "Yogurt & Cultured",
        subCategory: "Icelandic Skyr",
        brand: "Nordic Spoon",
        storeNetwork: "Flagship Urban Grocers",
        projectedImpactUsd: 195000,
        justification: "Closes the unsweetened high-protein gap driving 27% higher repeat purchase rates.",
      },
      {
        planId: "PLN-502",
        action: "EXPAND",
        skuCode: "SKU-MK-044",
        skuName: "MeadowPure Lactose-Free Whole Milk (64oz)",
        category: "Fluid Milk",
        subCategory: "Lactose-Free Milk",
        brand: "MeadowPure Farms",
        storeNetwork: "Suburban Supermarkets",
        projectedImpactUsd: 142000,
        justification: "Expand distribution to remaining 24 suburban locations showing above-average wellness basket share.",
      },
      {
        planId: "PLN-503",
        action: "ADD",
        skuCode: "SKU-ALT-309",
        skuName: "OatLyne Barista Half-Gallon Value Pack",
        category: "Plant-Based Dairy",
        subCategory: "Oat Milk & Barista Blends",
        brand: "OatLyne Naturals",
        storeNetwork: "Bulk & Cold-Chain Club",
        projectedImpactUsd: 118000,
        justification: "Preserves price competitiveness below the $4.49 elastic threshold while protecting unit margin.",
      },
      {
        planId: "PLN-504",
        action: "RATIONALIZE",
        skuCode: "SKU-YG-088",
        skuName: "Legacy Sweetened Berry Multi-Pack (4ct)",
        category: "Yogurt & Cultured",
        subCategory: "High-Protein Greek Yogurt",
        brand: "Alpine Peak Creamery",
        storeNetwork: "Express Convenience",
        projectedImpactUsd: 31000,
        justification: "Reallocate 2 facings from lowest-velocity sweetened pack to top-performing low-sugar SKUs.",
      },
    ],
  };
}
