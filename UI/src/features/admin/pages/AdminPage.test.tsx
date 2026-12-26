import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { setMockAuthenticated } from "../../../mocks/mock-data";
import { renderApp } from "../../../test/renderWithProviders";
import { server } from "../../../test/setup-server-export";

describe("AdminPage", () => {
  it("streams store list, populates searchable multi-select with Select all / Unselect, uploads SKU master & mappings, and searches/folds table", async () => {
    setMockAuthenticated(true);
    let uploadSeq = 1;
    server.use(
      http.post("/api/v1/admin/uploads/:uploadType", ({ params }) => {
        const uploadType = String(params.uploadType);
        return HttpResponse.json(
          {
            fileId: `ADM-${uploadSeq++}`,
            uploadType,
            fileName: `${uploadType.toLowerCase()}.csv`,
            sizeBytes: 128,
            contentType: "text/csv",
            uploadedAt: new Date().toISOString(),
          },
          { status: 201 },
        );
      }),
    );

    const user = userEvent.setup();
    renderApp(["/admin"]);

    // Verify only the requested sections are present (legacy admin upload cards removed)
    expect(await screen.findByText(/Upload store list/i)).toBeInTheDocument();
    expect(screen.getByText(/Upload SKU_master/i)).toBeInTheDocument();
    expect(screen.getByText(/Upload data-source & signal mappings/i)).toBeInTheDocument();
    expect(screen.queryByText(/Upload sources of data/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Upload use-case to signal mappings/i)).not.toBeInTheDocument();

    // 1. Stream-upload store list CSV
    const storeCsv = [
      "store_number,store_name,store_market_network",
      "STR-101,Boston Flagship Dairy,Northeast Urban",
      "STR-202,Chicago Fresh Market,Midwest Suburban",
    ].join("\n");
    const storeFile = new File([storeCsv], "stores.csv", { type: "text/csv" });
    await user.upload(screen.getByTestId("admin-upload-input-STORE_LIST"), storeFile);

    // 2. Open searchable multi-select dropdown and search by number, name, and market network
    const storeTrigger = await screen.findByRole("button", {
      name: /Select stores from uploaded store list/i,
    });
    await waitFor(() => expect(storeTrigger).not.toBeDisabled());
    await user.click(storeTrigger);

    const storeSearch = screen.getByRole("searchbox", {
      name: /Search stores by number, name, or market network/i,
    });
    await user.type(storeSearch, "Midwest");
    expect(screen.getByText(/STR-202 — Chicago Fresh Market/i)).toBeInTheDocument();
    expect(screen.queryByText(/STR-101 — Boston Flagship Dairy/i)).not.toBeInTheDocument();

    await user.clear(storeSearch);
    await user.click(screen.getByRole("button", { name: /^Select all$/i }));
    expect(screen.getByText(/2 of 2 selected/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Unselect$/i }));
    expect(screen.getByText(/0 of 2 selected/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Select all$/i }));
    await user.keyboard("{Escape}");

    // 3. Upload SKU_master CSV
    const skuFile = new File(["sku_id,sku_name\nSKU-1,Whole Milk"], "sku_master.csv", {
      type: "text/csv",
    });
    await user.upload(screen.getByTestId("admin-upload-input-SKU_MASTER"), skuFile);
    expect(await screen.findByText("SKU_MASTER.csv".toLowerCase())).toBeInTheDocument();

    // 4. Upload Data-Source & Signal mapping CSV with optional store columns and Graph API sources
    const mappingsCsv = [
      "SI.No.,store_number,store_name,signal,data_source",
      "1,STR-101,Boston Flagship Dairy,High-Protein Surge,Instagram Graph API",
      "2,STR-202,Chicago Fresh Market,Review Sentiment,Yelp Graph API",
    ].join("\n");
    const mappingsFile = new File([mappingsCsv], "mappings.csv", { type: "text/csv" });
    await user.upload(screen.getByTestId("admin-upload-input-SIGNAL_SOURCE_MAPPINGS"), mappingsFile);

    // Table shows required columns
    expect(await screen.findByRole("columnheader", { name: /store_number/i })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /store_name/i })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /^signal$/i })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /data-source/i })).toBeInTheDocument();

    expect(screen.getByText("Instagram Graph API")).toBeInTheDocument();
    expect(screen.getByText("Yelp Graph API")).toBeInTheDocument();

    // Search inside the mappings table
    const tableSearch = screen.getByRole("searchbox", {
      name: /Search mappings by store number, store name, signal, or data source/i,
    });
    await user.type(tableSearch, "Yelp");
    expect(screen.getByText("Yelp Graph API")).toBeInTheDocument();
    expect(screen.queryByText("Instagram Graph API")).not.toBeInTheDocument();

    await user.clear(tableSearch);

    // Collapse / fold and expand table
    const toggleBtn = screen.getByRole("button", {
      name: /^Store, Signal & Data-Source Mappings$/i,
    });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("table")).toBeInTheDocument();
  });
});
