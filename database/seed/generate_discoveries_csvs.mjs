import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TARGET = 100;

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function readCsv(filename) {
  const lines = fs
    .readFileSync(path.join(__dirname, filename), "utf8")
    .trim()
    .split(/\r?\n/);
  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const vals = parseCsvLine(line);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx];
    });
    return obj;
  });
}

function csvCell(val) {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function writeCsv(filename, headers, rows) {
  if (rows.length !== TARGET) {
    throw new Error(`${filename}: expected ${TARGET} rows, got ${rows.length}`);
  }
  const lines = [headers.join(",")];
  for (const r of rows) {
    lines.push(r.map(csvCell).join(","));
  }
  fs.writeFileSync(path.join(__dirname, filename), `${lines.join("\n")}\n`, "utf8");
  console.log(`Wrote ${filename}: ${rows.length} rows`);
}

// Read already-seeded master CSVs so every FK code is guaranteed valid
const markets = readCsv("market.csv");
const networks = readCsv("store_network.csv");
const locations = readCsv("search_location.csv");
const subCategories = readCsv("product_subcategory.csv");
const timeFrames = readCsv("time_frame.csv");
const dataSources = readCsv("data_source.csv");
const brands = readCsv("brand.csv");
const objectives = readCsv("business_objective.csv");
const keywords = readCsv("keyword.csv");

const baseDiscoveryNames = [
  "Q4 Fresh Milk Growth — Northeast",
  "High-Protein Greek Yogurt Assortment",
  "Holiday Artisan Cheese Stock Risk",
  "Plant-Based Oat Milk Pricing Review",
  "Organic Butter Seasonal Replenishment",
  "Lactose-Free Dairy Expansion — Urban",
];

const quarters = ["Q1", "Q2", "Q3", "Q4", "Holiday", "Spring", "Summer", "Back-to-School"];
const topics = [
  "Fluid Milk", "Greek Yogurt", "Kefir Drinks", "Artisan Cheese", "Grass-Fed Butter",
  "Oat Milk", "A2 Milk", "Icelandic Skyr", "Snacking Cheese", "Lactose-Free Milk",
  "Cottage Cheese", "Cream Cheese", "Sour Cream", "Probiotic Yogurt", "Shredded Cheese",
  "Whipped Butter", "Almond Milk", "Protein Shakes", "Heavy Cream", "Half & Half",
];
const angles = [
  "Demand Surge", "Assortment Gap", "Out-of-Stock Risk", "Margin Defense",
  "Price Elasticity", "Shelf Velocity", "Promo Lift", "New SKU Launch",
  "Overstock Review", "Substitution Shift",
];

// Realistic status distribution (weighted toward COMPLETED & active/draft)
const statuses = [
  "COMPLETED", "COMPLETED", "COMPLETED", "COMPLETED",
  "RUNNING", "QUEUED", "ACCEPTED",
  "DRAFT", "DRAFT",
  "FAILED", "CANCELLED",
];

const baseTimeMs = Date.parse("2026-10-15T08:00:00Z");

const discoveries = [];
const discMarkets = [];
const discNetworks = [];
const discLocations = [];
const discCategories = [];
const discSubCategories = [];
const discTimeFrames = [];
const discDataSources = [];
const discBrands = [];
const discObjectives = [];
const discKeywords = [];

const usedNames = new Set();

for (let i = 0; i < TARGET; i++) {
  let name;
  if (i < baseDiscoveryNames.length) {
    name = baseDiscoveryNames[i];
  } else {
    const q = quarters[i % quarters.length];
    const topic = topics[Math.floor(i / 5) % topics.length];
    const angle = angles[i % angles.length];
    const loc = markets[i % markets.length].name.replace(/ Market$/, "");
    name = `${q} ${topic} ${angle} — ${loc} #${i + 1}`;
  }
  if (usedNames.has(name)) {
    throw new Error(`Duplicate discovery name: ${name}`);
  }
  usedNames.add(name);

  let status;
  if (i === 0 || i === 1 || i === 4 || i === 5) status = "COMPLETED";
  else if (i === 2) status = "RUNNING";
  else if (i === 3) status = "FAILED";
  else status = statuses[i % statuses.length];

  const isDraft = status === "DRAFT";
  const createdAt = new Date(baseTimeMs + i * 16 * 3600 * 1000).toISOString();
  const updatedAt = new Date(baseTimeMs + i * 16 * 3600 * 1000 + (1 + (i % 6)) * 3600 * 1000).toISOString();

  discoveries.push([1, name, status, isDraft, 1, 1, 1, createdAt, updatedAt]);

  const mkt = markets[i % markets.length];
  const net = networks[i % networks.length];
  const loc = locations[i % locations.length];
  const sub = subCategories[i % subCategories.length];
  const tf = timeFrames[i % 3 === 0 ? i % 3 : i % timeFrames.length];
  const ds = dataSources[i % dataSources.length];

  discMarkets.push([name, mkt.code]);
  discNetworks.push([name, net.code]);
  discLocations.push([name, loc.code]);
  discCategories.push([name, sub.category_code]);
  discSubCategories.push([name, sub.code, sub.category_code]);
  discTimeFrames.push([name, tf.code]);
  discDataSources.push([name, ds.code]);

  if (i % 10 === 9) {
    discBrands.push([name, "", `Local Creamery Select ${i + 1}`, "CUSTOM"]);
    discObjectives.push([name, "", `Pilot regional freshness initiative #${i + 1}`, "CUSTOM"]);
    discKeywords.push([name, "", `custom-dairy-trend-${i + 1}`, "CUSTOM"]);
  } else {
    discBrands.push([name, brands[i % brands.length].code, "", "SUGGESTED"]);
    discObjectives.push([name, objectives[i % objectives.length].code, "", "SUGGESTED"]);
    discKeywords.push([name, keywords[i % keywords.length].normalized_term, "", "SUGGESTED"]);
  }
}

writeCsv(
  "discovery.csv",
  ["organization_id", "name", "lifecycle_status", "is_draft", "row_version", "created_by_user_id", "updated_by_user_id", "created_at", "updated_at"],
  discoveries,
);
writeCsv("discovery_market.csv", ["discovery_name", "market_code"], discMarkets);
writeCsv("discovery_store_network.csv", ["discovery_name", "store_network_code"], discNetworks);
writeCsv("discovery_search_location.csv", ["discovery_name", "search_location_code"], discLocations);
writeCsv("discovery_category.csv", ["discovery_name", "category_code"], discCategories);
writeCsv("discovery_subcategory.csv", ["discovery_name", "subcategory_code", "category_code"], discSubCategories);
writeCsv("discovery_time_frame.csv", ["discovery_name", "time_frame_code"], discTimeFrames);
writeCsv("discovery_data_source.csv", ["discovery_name", "data_source_code"], discDataSources);
writeCsv("discovery_brand.csv", ["discovery_name", "brand_code", "custom_brand_name", "source_type"], discBrands);
writeCsv("discovery_business_objective.csv", ["discovery_name", "objective_code", "custom_objective_text", "source_type"], discObjectives);
writeCsv("discovery_keyword.csv", ["discovery_name", "normalized_term", "custom_keyword_text", "source_type"], discKeywords);
