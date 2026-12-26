import { describe, expect, it } from "vitest";
import {
  filterMappingsByQuery,
  filterStoresByQuery,
  isDataSourceUploaded,
  parseDataSourceNamesText,
  parseSignalSourceMappingsText,
  parseStoreListText,
} from "./parse-mappings";

describe("parseStoreListText & store search", () => {
  it("parses store_number, store_name, and store_market_network and deduplicates by store_number", () => {
    const csv = [
      "store_number,store_name,store_market_network",
      "STR-101,Boston Flagship Dairy,Northeast Urban",
      "STR-102,Chicago Loop Creamery,Midwest Suburban",
      "str-101,Duplicate Row,Northeast Urban",
    ].join("\n");

    const stores = parseStoreListText("stores.csv", csv);
    expect(stores).toEqual([
      {
        storeNumber: "STR-101",
        storeName: "Boston Flagship Dairy",
        storeMarketNetwork: "Northeast Urban",
      },
      {
        storeNumber: "STR-102",
        storeName: "Chicago Loop Creamery",
        storeMarketNetwork: "Midwest Suburban",
      },
    ]);

    expect(filterStoresByQuery(stores, "102")).toHaveLength(1);
    expect(filterStoresByQuery(stores, "Flagship")).toHaveLength(1);
    expect(filterStoresByQuery(stores, "Midwest")).toHaveLength(1);
  });
});

describe("parseSignalSourceMappingsText", () => {
  it("parses CSV mappings with optional store columns and quoted values", () => {
    const csv = [
      "SI.No.,store_number,store_name,signal,data_source",
      '1,STR-101,Boston Flagship Dairy,"Protein Demand, Surge",Instagram Graph API',
      "2,,,Weekend Stockout Alert,Gemini Graph API",
    ].join("\n");

    const mappings = parseSignalSourceMappingsText("mappings.csv", csv);
    expect(mappings).toEqual([
      {
        siNo: 1,
        storeNumber: "STR-101",
        storeName: "Boston Flagship Dairy",
        signalName: "Protein Demand, Surge",
        dataSourceName: "Instagram Graph API",
        dataUploaded: false,
      },
      {
        siNo: 2,
        signalName: "Weekend Stockout Alert",
        dataSourceName: "Gemini Graph API",
        dataUploaded: false,
      },
    ]);

    expect(filterMappingsByQuery(mappings, "Instagram")).toHaveLength(1);
    expect(filterMappingsByQuery(mappings, "STR-101")).toHaveLength(1);
    expect(filterMappingsByQuery(mappings, "", new Set(["str-101"]))).toHaveLength(2);
    expect(filterMappingsByQuery(mappings, "", new Set(["str-999"]))).toHaveLength(1); // keeps global mapping
  });

  it("parses JSON mappings array and flexible alias keys", () => {
    const json = JSON.stringify([
      { signal_name: "Price Elasticity", data_source_name: "Yelp Graph API", uploaded: "yes" },
    ]);

    expect(parseSignalSourceMappingsText("mappings.json", json)).toEqual([
      {
        siNo: 1,
        signalName: "Price Elasticity",
        dataSourceName: "Yelp Graph API",
        dataUploaded: true,
      },
    ]);
  });
});

describe("parseDataSourceNamesText & matching", () => {
  it("extracts deduplicated DataSource_Name entries from CSV", () => {
    const csv = [
      "DataSource_Name,Records",
      "Instagram Graph API,1000",
      "instagram graph api,250",
      "TikTok Graph API,500",
    ].join("\n");

    const names = parseDataSourceNamesText("sources.csv", csv);
    expect(names).toEqual(["Instagram Graph API", "TikTok Graph API"]);
    expect(isDataSourceUploaded("instagram graph api", names)).toBe(true);
    expect(isDataSourceUploaded("Google Graph API", names)).toBe(false);
  });
});
