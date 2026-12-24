import { describe, expect, it } from "vitest";
import {
  isDataSourceUploaded,
  parseDataSourceNamesText,
  parseSignalSourceMappingsText,
} from "./parse-mappings";

describe("parseSignalSourceMappingsText", () => {
  it("parses CSV mappings with standard headers and quoted values", () => {
    const csv = [
      "SI.No.,Signal_Name,DataSource_Name",
      '1,"Protein Demand, Surge",POS Scanner Feed',
      "2,Weekend Stockout Alert,Cold-Chain Inventory",
    ].join("\n");

    expect(parseSignalSourceMappingsText("mappings.csv", csv)).toEqual([
      {
        siNo: 1,
        signalName: "Protein Demand, Surge",
        dataSourceName: "POS Scanner Feed",
        dataUploaded: false,
      },
      {
        siNo: 2,
        signalName: "Weekend Stockout Alert",
        dataSourceName: "Cold-Chain Inventory",
        dataUploaded: false,
      },
    ]);
  });

  it("parses JSON mappings array and flexible alias keys", () => {
    const json = JSON.stringify([
      { signal_name: "Price Elasticity", data_source_name: "Price Tracker", uploaded: "yes" },
    ]);

    expect(parseSignalSourceMappingsText("mappings.json", json)).toEqual([
      {
        siNo: 1,
        signalName: "Price Elasticity",
        dataSourceName: "Price Tracker",
        dataUploaded: true,
      },
    ]);
  });
});

describe("parseDataSourceNamesText & matching", () => {
  it("extracts deduplicated DataSource_Name entries from CSV", () => {
    const csv = [
      "DataSource_Name,Records",
      "POS Scanner Feed,1000",
      "pos scanner feed,250",
      "Loyalty Basket Analytics,500",
    ].join("\n");

    const names = parseDataSourceNamesText("sources.csv", csv);
    expect(names).toEqual(["POS Scanner Feed", "Loyalty Basket Analytics"]);
    expect(isDataSourceUploaded("pos scanner feed", names)).toBe(true);
    expect(isDataSourceUploaded("Cold-Chain Inventory", names)).toBe(false);
  });
});
