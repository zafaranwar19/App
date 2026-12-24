import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { setMockAuthenticated } from "../../../mocks/mock-data";
import { renderApp } from "../../../test/renderWithProviders";
import { server } from "../../../test/setup-server-export";

describe("AdminPage", () => {
  it("renders all 4 upload options, caches Signal-to-Source mappings in 4-column foldable table, and checks DataSource status when data is uploaded", async () => {
    setMockAuthenticated(true);
    let uploadSeq = 1;
    server.use(
      http.post("/api/v1/admin/uploads/:uploadType", ({ params }) => {
        const uploadType = String(params.uploadType);
        const fileName =
          uploadType === "SIGNAL_SOURCE_MAPPINGS" ? "signal-mappings.csv" : "data-sources.csv";
        return HttpResponse.json(
          {
            fileId: `ADM-${uploadSeq++}`,
            uploadType,
            fileName,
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

    // Verify all 4 upload options are visible
    expect(await screen.findByText(/Upload SKU_master details/i)).toBeInTheDocument();
    expect(screen.getByText(/Upload sources of data/i)).toBeInTheDocument();
    expect(screen.getByText(/Upload signal to source mappings/i)).toBeInTheDocument();
    expect(screen.getByText(/Upload use-case to signal mappings/i)).toBeInTheDocument();

    // Upload signal to source mappings CSV
    const mappingsCsv = [
      "SI.No.,Signal_Name,DataSource_Name",
      "1,Demand Surge,POS Scanner Feed",
      "2,Stockout Pattern,Cold-Chain Inventory",
    ].join("\n");
    const mappingsFile = new File([mappingsCsv], "signal-mappings.csv", { type: "text/csv" });
    await user.upload(screen.getByTestId("admin-upload-input-SIGNAL_SOURCE_MAPPINGS"), mappingsFile);

    // Table shows exact 4 column headers and cached rows with unchecked checkboxes initially
    expect(await screen.findByRole("columnheader", { name: /SI\.No\./i })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Signal_Name/i })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /DataSource_Name/i })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: /Data Uploaded/i })).toBeInTheDocument();

    expect(screen.getByText("Demand Surge")).toBeInTheDocument();
    expect(screen.getByText("Stockout Pattern")).toBeInTheDocument();

    const posCheckbox = screen.getByRole("checkbox", {
      name: /Data uploaded for POS Scanner Feed/i,
    });
    const invCheckbox = screen.getByRole("checkbox", {
      name: /Data uploaded for Cold-Chain Inventory/i,
    });
    expect(posCheckbox).not.toBeChecked();
    expect(invCheckbox).not.toBeChecked();

    // Verify mappings are cached in sessionStorage
    const rawCache = JSON.parse(sessionStorage.getItem("dairy-admin-cache-v1") ?? "{}");
    expect(rawCache.signalSourceMappings).toHaveLength(2);

    // Upload Sources of Data CSV containing POS Scanner Feed
    const sourcesCsv = ["DataSource_Name,RowCount", "POS Scanner Feed,500"].join("\n");
    const sourcesFile = new File([sourcesCsv], "data-sources.csv", { type: "text/csv" });
    await user.upload(screen.getByTestId("admin-upload-input-DATA_SOURCES"), sourcesFile);

    // Matching row checkbox automatically checks, non-matching remains unchecked
    await waitFor(() => {
      expect(
        screen.getByRole("checkbox", { name: /Data uploaded for POS Scanner Feed/i }),
      ).toBeChecked();
    });
    expect(
      screen.getByRole("checkbox", { name: /Data uploaded for Cold-Chain Inventory/i }),
    ).not.toBeChecked();

    // Collapse / fold the table and expand again
    const toggleBtn = screen.getByRole("button", { name: /^Signal to Source Mappings$/i });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("table")).toBeInTheDocument();
  });
});
