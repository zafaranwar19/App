import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TARGET = 100;

function csvCell(val) {
  const s = String(val ?? "");
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function writeCsv(filename, headers, rows, keyCol = 0, nameCol = 1) {
  const uniqueCheck = new Set();
  const nameCheck = new Set();
  if (rows.length !== TARGET) {
    throw new Error(`${filename}: expected ${TARGET} rows, got ${rows.length}`);
  }
  for (const r of rows) {
    if (uniqueCheck.has(r[keyCol])) {
      throw new Error(`${filename}: duplicate key ${r[keyCol]}`);
    }
    uniqueCheck.add(r[keyCol]);
    if (nameCol >= 0) {
      if (nameCheck.has(r[nameCol])) {
        throw new Error(`${filename}: duplicate name/label ${r[nameCol]}`);
      }
      nameCheck.add(r[nameCol]);
    }
  }
  const lines = [headers.join(",")];
  for (const r of rows) {
    lines.push(r.map(csvCell).join(","));
  }
  fs.writeFileSync(path.join(__dirname, filename), `${lines.join("\n")}\n`, "utf8");
  console.log(`Wrote ${filename}: ${rows.length} rows`);
}

function pad(n) {
  return String(n).padStart(3, "0");
}

// 1. Markets (100)
const baseMarkets = [
  ["MKT-NE", "Northeast US", "NY, MA, PA, NJ, CT", true],
  ["MKT-MW", "Midwest US", "IL, OH, MI, MN, WI", true],
  ["MKT-SE", "Southeast US", "FL, GA, NC, VA, TN", true],
  ["MKT-SW", "Southwest US", "TX, AZ, CO, NM", true],
  ["MKT-WC", "West Coast US", "CA, WA, OR", true],
];
const marketAreas = [
  "Greater Los Angeles", "Orange County", "San Diego Basin", "Inland Empire", "Ventura Coast",
  "Santa Barbara", "Central Valley North", "Central Valley South", "Bay Area East", "Silicon Valley",
  "North Bay Wine Country", "Sacramento Valley", "Monterey Peninsula", "Puget Sound", "Willamette Valley",
  "Spokane Basin", "Boise Treasure Valley", "Salt Lake Metro", "Front Range Denver", "Boulder Foothills",
  "Colorado Springs", "Phoenix Valley", "Tucson Basin", "Albuquerque Metro", "El Paso Borderland",
  "Dallas-Fort Worth", "Houston Gulf Coast", "Austin Hill Country", "San Antonio Metro", "Rio Grande Valley",
  "Oklahoma City", "Tulsa Green Country", "Kansas City Metro", "St. Louis Gateway", "Omaha Plains",
  "Des Moines Heartland", "Twin Cities Metro", "Milwaukee Lakefront", "Madison Driftless", "Green Bay Fox Valley",
  "Chicagoland North", "Chicagoland South", "Indianapolis Metro", "Louisville Riverfront", "Cincinnati Tri-State",
  "Columbus Central", "Cleveland Northeast", "Detroit Metro", "Grand Rapids West", "Ann Arbor Corridor",
  "Pittsburgh Three Rivers", "Philadelphia Main Line", "Lehigh Valley", "Central PA", "Buffalo Niagara",
  "Rochester Finger Lakes", "Syracuse Upstate", "Albany Capital Region", "Hudson Valley", "Long Island",
  "Brooklyn-Queens Urban", "Manhattan Core", "Westchester County", "Fairfield County", "Hartford Metro",
  "New Haven Coast", "Providence Bay", "Greater Boston North", "Greater Boston South", "Worcester Hills",
  "Southern NH", "Portland Maine Coast", "Burlington Champlain", "Baltimore Harbor", "DC Metro North",
  "Northern Virginia", "Richmond Central", "Hampton Roads", "Raleigh-Durham Triangle", "Charlotte Piedmont",
  "Greenville Upstate", "Charleston Lowcountry", "Savannah Coastal", "Metro Atlanta North", "Metro Atlanta South",
  "Birmingham Magic City", "Nashville Music City", "Memphis River", "Knoxville Smokies", "New Orleans Gulf",
  "Baton Rouge", "Jacksonville First Coast", "Orlando Central", "Tampa Bay", "Southwest Florida",
];
const markets = [...baseMarkets];
for (let i = 0; markets.length < TARGET; i++) {
  const name = marketAreas[i];
  const zone = ["West", "Mountain", "Central", "East", "South"][i % 5];
  markets.push([`MKT-${pad(i + 1)}`, `${name} Market`, `${zone} regional dairy cluster ${i + 1}`, true]);
}
writeCsv("market.csv", ["code", "name", "region_summary", "is_active"], markets);

// 2. Store Networks (100)
const baseNetworks = [
  ["NET-FLAGSHIP", "Flagship Urban Grocers", "42 high-footfall stores", true],
  ["NET-SUBURB", "Suburban Supermarkets", "128 full-format stores", true],
  ["NET-EXPRESS", "Express Convenience", "96 compact dairy coolers", true],
  ["NET-CLUB", "Bulk & Cold-Chain Club", "18 multi-pack locations", true],
];
const netAdjectives = [
  "Coastal", "Heritage", "Organic", "Neighborhood", "Artisan",
  "Metro", "Valley", "Highland", "FreshLink", "Premier",
];
const netFormats = [
  "Market", "Grocers", "Co-op", "Superstore", "Pantry",
  "Bodega", "Warehouse", "Farmstand", "Provisions", "Marketplace",
];
const storeNetworks = [...baseNetworks];
for (let i = 0; storeNetworks.length < TARGET; i++) {
  const adj = netAdjectives[Math.floor(i / 10)];
  const fmt = netFormats[i % 10];
  const count = 8 + ((i * 7) % 140);
  storeNetworks.push([`NET-${pad(i + 1)}`, `${adj} ${fmt} Network`, `${count} active dairy doors`, true]);
}
writeCsv("store_network.csv", ["code", "name", "store_count_label", "is_active"], storeNetworks);

// 3. Search Locations (100)
const baseLocations = [
  ["LOC-REGIONAL", "All Selected Markets (Regional)", true, true],
  ["LOC-BOSTON", "Greater Boston Metro", false, true],
  ["LOC-NYC", "New York Tri-State", false, true],
  ["LOC-CHICAGO", "Chicagoland Corridor", false, true],
  ["LOC-SFBAY", "San Francisco Bay Area", false, true],
  ["LOC-SOCAL", "Southern California (LA, OC, SD)", false, true],
  ["LOC-AUSTIN", "Austin & Central Texas", false, true],
  ["LOC-ATLANTA", "Metro Atlanta", false, true],
];
const cities = [
  "Pasadena", "Irvine", "Santa Monica", "Long Beach", "Burbank", "Glendale", "Torrance", "Carlsbad",
  "La Jolla", "Anaheim", "Newport Beach", "Huntington Beach", "Riverside", "Ontario", "Oxnard",
  "Fresno", "Bakersfield", "Modesto", "Stockton", "San Jose", "Oakland", "Berkeley", "Palo Alto",
  "Walnut Creek", "Marin County", "Santa Rosa", "Portland", "Eugene", "Salem", "Seattle",
  "Bellevue", "Tacoma", "Olympia", "Boise", "Salt Lake City", "Provo", "Denver", "Aurora",
  "Boulder", "Fort Collins", "Scottsdale", "Mesa", "Tempe", "Tucson", "Las Vegas", "Henderson",
  "Reno", "Albuquerque", "Santa Fe", "Dallas", "Plano", "Frisco", "Fort Worth", "Houston",
  "The Woodlands", "San Antonio", "El Paso", "Oklahoma City", "Tulsa", "Kansas City", "Overland Park",
  "St. Louis", "Des Moines", "Omaha", "Minneapolis", "St. Paul", "Madison", "Milwaukee", "Naperville",
  "Evanston", "Indianapolis", "Columbus", "Cleveland", "Cincinnati", "Pittsburgh", "Detroit",
  "Grand Rapids", "Philadelphia", "King of Prussia", "Newark", "Jersey City", "Hoboken", "White Plains",
  "Stamford", "Hartford", "Providence", "Cambridge", "Brookline", "Baltimore", "Bethesda",
  "Arlington", "Alexandria",
];
const searchLocations = [...baseLocations];
for (let i = 0; searchLocations.length < TARGET; i++) {
  const city = cities[i];
  const isRoll = i % 15 === 0;
  searchLocations.push([`LOC-${pad(i + 1)}`, `${city} Trade Area`, isRoll, true]);
}
writeCsv("search_location.csv", ["code", "name", "is_regional_roll", "is_active"], searchLocations);

// 4. Product Categories (100)
const baseCategories = [
  ["CAT-MILK", "Fluid Milk", "Whole, 2%, skim, lactose-free, organic", true],
  ["CAT-YOGURT", "Yogurt & Cultured", "Greek, skyr, kefir, drinkable", true],
  ["CAT-CHEESE", "Cheese", "Artisan, cheddar, mozzarella, specialty", true],
  ["CAT-BUTTER", "Butter & Spreads", "Cultured, grass-fed, whipped", true],
  ["CAT-ALT", "Plant-Based Dairy", "Oat, almond, soy, cultured alternatives", true],
];
const catPrefixes = [
  "Organic", "Grass-Fed", "A2", "Probiotic", "Low-Sugar",
  "High-Protein", "Artisan", "Seasonal", "Lactose-Free", "Family-Pack",
];
const catBases = [
  "Creamery Milk", "Spoonable Yogurt", "Drinkable Kefir", "Hard Cheese", "Soft Cheese",
  "Cream Cheese", "Cottage Cheese", "Sour Cream", "Half & Half", "Heavy Cream",
];
const categories = [...baseCategories];
for (let i = 0; categories.length < TARGET; i++) {
  const p = catPrefixes[Math.floor(i / 10) % catPrefixes.length];
  const b = catBases[i % catBases.length];
  categories.push([`CAT-${pad(i + 1)}`, `${p} ${b}`, `${p} ${b.toLowerCase()} chilled assortment`, true]);
}
writeCsv("product_category.csv", ["code", "name", "description", "is_active"], categories);

// 5. Product Sub-Categories (100)
const baseSubCategories = [
  ["CAT-MILK", "SUB-WHOLE", "Whole & Pasture-Raised Milk", true],
  ["CAT-MILK", "SUB-LACTOSE", "Lactose-Free Milk", true],
  ["CAT-MILK", "SUB-FLAVORED", "Flavored & Protein Milk", true],
  ["CAT-YOGURT", "SUB-GREEK", "High-Protein Greek Yogurt", true],
  ["CAT-YOGURT", "SUB-KEFIR", "Kefir & Probiotic Drinks", true],
  ["CAT-YOGURT", "SUB-SKYR", "Icelandic Skyr", true],
  ["CAT-CHEESE", "SUB-ARTISAN", "Artisan & Farmstead Cheese", true],
  ["CAT-CHEESE", "SUB-SHREDDED", "Everyday Shredded & Sliced", true],
  ["CAT-CHEESE", "SUB-SNACK", "Snacking Cheese Packs", true],
  ["CAT-BUTTER", "SUB-GRASSFED", "Grass-Fed Block Butter", true],
  ["CAT-BUTTER", "SUB-SPREAD", "Spreadables & Blends", true],
  ["CAT-ALT", "SUB-OAT", "Oat Milk & Barista Blends", true],
  ["CAT-ALT", "SUB-ALMOND", "Almond & Nut Beverages", true],
];
const subPackTypes = [
  "Single-Serve Cup", "Family Tub", "Half-Gallon Carton", "Quart Bottle", "Multi-Pack Pouch",
  "Block Cut", "Shredded Bag", "Deli Slice Pack", "Barista Carton", "Squeeze Bottle",
];
const subCategories = [...baseSubCategories];
for (let i = 0; subCategories.length < TARGET; i++) {
  const parentCat = categories[i % categories.length];
  const pack = subPackTypes[i % subPackTypes.length];
  subCategories.push([parentCat[0], `SUB-${pad(i + 1)}`, `${parentCat[1]} — ${pack}`, true]);
}
writeCsv("product_subcategory.csv", ["category_code", "code", "name", "is_active"], subCategories, 1, 2);

// 6. Time Frames (100)
const baseTimeFrames = [
  ["LAST_30_DAYS", "Last 30 Days", 30, true],
  ["LAST_26_WEEKS", "Last 26 Weeks", 182, true],
  ["LAST_52_WEEKS", "Last 52 Weeks", 364, true],
];
const timeFrames = [...baseTimeFrames];
const usedDays = new Set([30, 182, 364]);
let d = 7;
while (timeFrames.length < TARGET) {
  if (!usedDays.has(d)) {
    usedDays.add(d);
    const label = d % 7 === 0 ? `Last ${d / 7} Weeks (${d}d)` : `Last ${d} Days`;
    timeFrames.push([`TF_${pad(d)}D`, label, d, true]);
  }
  d += 7;
  if (d > 1095) d = 1 + (timeFrames.length % 6);
}
writeCsv("time_frame.csv", ["code", "label", "duration_days", "is_active"], timeFrames);

// 7. Data Sources (100)
const baseDataSources = [
  ["DS-POS", "Point-of-Sale Scanner Feed", "Daily SKU transactions", true],
  ["DS-INV", "Cold-Chain Inventory Ledger", "Store DC on-hand & shrink", true],
  ["DS-LOYALTY", "Loyalty Basket Analytics", "Repeat & substitution rates", true],
  ["DS-PRICE", "Competitive Price Tracker", "Weekly regional shelf audits", true],
  ["DS-SOCIAL", "Consumer Trend & Search Signals", "Emerging dietary attributes", true],
];
const dsPrefixes = [
  "Nielsen", "Circana", "POS", "ColdChain", "Instagram",
  "TikTok", "Google", "Yelp", "Weather", "Supplier",
];
const dsTypes = [
  "Scanner Stream", "Shelf Audit", "Sentiment Feed", "Promo Calendar", "Out-of-Stock Alert",
  "Shrink Ledger", "Basket Affinity", "Search Index", "Price Elasticity", "Recall Monitor",
];
const dataSources = [...baseDataSources];
for (let i = 0; dataSources.length < TARGET; i++) {
  const p = dsPrefixes[Math.floor(i / 10) % dsPrefixes.length];
  const t = dsTypes[i % dsTypes.length];
  dataSources.push([`DS-${pad(i + 1)}`, `${p} ${t} #${i + 1}`, `Automated ${p.toLowerCase()} ${t.toLowerCase()} connector`, true]);
}
writeCsv("data_source.csv", ["code", "name", "source_summary", "is_active"], dataSources);

// 8. Brands (100)
const baseBrands = [
  ["BRD-MEADOW", "MeadowPure Farms", true, true],
  ["BRD-ALPINE", "Alpine Peak Creamery", true, true],
  ["BRD-VALLEY", "Green Valley Organic", true, true],
  ["BRD-NORDIC", "Nordic Spoon", true, true],
  ["BRD-HERITAGE", "Heritage Pasture", true, true],
  ["BRD-OATLYNE", "OatLyne Naturals", true, true],
  ["BRD-PRIVATE", "Store Private Label", true, true],
];
const brandFirst = [
  "Clover", "Silver", "Golden", "Whispering", "Sunrise",
  "Cedar", "Prairie", "Maple", "BlueRidge", "Oakridge",
];
const brandSecond = [
  "Creamery", "Dairy", "Farms", "Pastures", "Valley",
  "Meadows", "Provisions", "Hills", "Cultures", "Harvest",
];
const brands = [...baseBrands];
for (let i = 0; brands.length < TARGET; i++) {
  const f = brandFirst[Math.floor(i / 10) % brandFirst.length];
  const s = brandSecond[i % brandSecond.length];
  brands.push([`BRD-${pad(i + 1)}`, `${f} ${s} Co.`, true, true]);
}
writeCsv("brand.csv", ["code", "name", "is_suggested", "is_active"], brands);

// 9. Business Objectives (100)
const baseObjectives = [
  ["OBJ-SHARE", "Grow Category Share", true, true],
  ["OBJ-ASSORTMENT", "Optimize Assortment", true, true],
  ["OBJ-OOS", "Reduce Out-of-Stock Risk", true, true],
  ["OBJ-OVERSTOCK", "Reduce Overstock", true, true],
  ["OBJ-MARGIN", "Defend Margin", true, true],
  ["OBJ-LAUNCH", "Launch New SKUs", true, true],
  ["OBJ-VELOCITY", "Improve Shelf Velocity", true, true],
];
const objVerbs = [
  "Expand", "Accelerate", "Stabilize", "Streamline", "Boost",
  "Protect", "Capture", "Rationalize", "Elevate", "Optimize",
];
const objTargets = [
  "Organic Milk Margin", "Greek Yogurt Facings", "Private Label Penetration", "Cold-Chain Fill Rate",
  "Weekend Promo Lift", "Holiday Cheese Velocity", "Lactose-Free Adoption", "Plant-Based Retention",
  "Markdown Recovery", "Regional Freshness SLA",
];
const objectives = [...baseObjectives];
for (let i = 0; objectives.length < TARGET; i++) {
  const v = objVerbs[Math.floor(i / 10) % objVerbs.length];
  const t = objTargets[i % objTargets.length];
  objectives.push([`OBJ-${pad(i + 1)}`, `${v} ${t}`, true, true]);
}
writeCsv("business_objective.csv", ["code", "title", "is_suggested", "is_active"], objectives);

// 10. Keywords (100)
const baseKeywords = [
  ["high-protein", "high-protein", true, true],
  ["lactose-free", "lactose-free", true, true],
  ["grass-fed", "grass-fed", true, true],
  ["low-sugar", "low-sugar", true, true],
  ["probiotic", "probiotic", true, true],
  ["a2 milk", "A2 milk", true, true],
  ["barista oat", "barista oat", true, true],
  ["usda organic", "USDA organic", true, true],
];
const kwTerms = [
  "No Added Sugar", "Whole Milk", "Skim Milk", "2 Percent Milk", "Pasture Raised",
  "Hormone Free", "Non-GMO", "Keto Friendly", "Zero Sugar", "Gut Health",
  "Live Cultures", "Greek Style", "Icelandic Skyr", "Cultured Butter", "Salted Butter",
  "Unsalted Butter", "Whipped Butter", "European Style", "Raw Milk Cheese", "Aged Cheddar",
  "Sharp Cheddar", "Fresh Mozzarella", "Burrata", "Goat Cheese", "Feta Crumbles",
  "Parmigiano Reggiano", "Gouda", "Brie Wheel", "Camembert", "Ricotta",
  "Cottage Cheese", "Sour Cream", "Creme Fraiche", "Kefir Drink", "Protein Shake",
  "Chocolate Milk", "Strawberry Milk", "Vanilla Yogurt", "Honey Yogurt", "Plain Yogurt",
  "Almond Milk", "Soy Milk", "Coconut Yogurt", "Cashew Cheese", "Pea Protein Milk",
  "Oat Creamer", "Cold Foam", "Heavy Whipping Cream", "Half and Half", "Coffee Creamer",
  "Eggnog Seasonal", "Buttermilk", "Ultra Filtered", "Micro Filtered", "Single Origin",
  "Local Creamery", "Family Size", "Bulk Multi-Pack", "Snack Pack", "Lunchbox Ready",
  "School Safe", "Gluten Free", "Kosher Certified", "Fair Trade", "Carbon Neutral",
  "Regenerative Farm", "Animal Welfare", "Biodynamic", "Recyclable Bottle", "Glass Bottle",
  "Aseptic Carton", "Shelf Stable", "Fresh Delivered", "Triple Filtered", "Slow Churned",
  "Small Batch", "Farmstead", "Artisanal", "Heritage Breed", "Jersey Cow",
  "Guernsey Milk", "Buffalo Mozzarella", "Sheep Milk Cheese", "String Cheese", "Cheese Sticks",
  "Cheese Curds", "Cheese Board", "Melting Cheese", "Pizza Blend", "Taco Blend",
  "Grated Parmesan", "Smoked Gouda",
];
const keywords = [...baseKeywords];
for (let i = 0; keywords.length < TARGET; i++) {
  const display = kwTerms[i];
  const norm = display.toLowerCase();
  keywords.push([norm, display, true, true]);
}
writeCsv("keyword.csv", ["normalized_term", "display_term", "is_suggested", "is_active"], keywords);
