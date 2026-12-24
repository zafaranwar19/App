import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { setMockAuthenticated } from "../../../mocks/mock-data";
import { renderApp } from "../../../test/renderWithProviders";
import { server } from "../../../test/setup-server-export";

describe("NewDiscoveryPage & ReviewDiscoveryPage workflow", () => {
  it("stores open-ended Business Objectives, Brands, and Keywords in UI cache and sends all three separate lists in one request", async () => {
    setMockAuthenticated(true);
    const captured: {
      requests: number;
      body: {
        discoveryName?: string;
        configuration?: {
          businessObjectives?: string[];
          brands?: string[];
          keywords?: string[];
        };
      } | null;
    } = { requests: 0, body: null };

    server.use(
      http.post("/api/v1/market-sensing/jobs", async ({ request }) => {
        captured.requests += 1;
        captured.body = (await request.json()) as typeof captured.body;
        const now = new Date().toISOString();
        return HttpResponse.json(
          {
            jobId: "JOB-9999",
            discoveryId: "DISC-9999",
            discoveryName: captured.body?.discoveryName ?? "Untitled",
            status: "QUEUED",
            message: "Market sensing request accepted and queued for processing.",
            progressPercent: null,
            createdAt: now,
            updatedAt: now,
          },
          { status: 202 },
        );
      }),
    );

    const user = userEvent.setup();
    renderApp(["/discoveries/new"]);

    // Wait for async options from MSW backend
    const nameInput = await screen.findByLabelText(/discovery name/i);
    // File uploads were moved to the dedicated /admin screen
    expect(screen.queryByTestId("discovery-file-input")).not.toBeInTheDocument();
    await user.type(nameInput, "Q1 Yogurt Innovation Test");

    // Markets
    await user.click(screen.getByLabelText(/Northeast US/i));
    // Store Network
    await user.click(screen.getByLabelText(/Flagship Urban Grocers/i));
    // Search Location
    await user.click(screen.getByLabelText(/Greater Boston Metro/i));

    // Category -> Sub-Category dependency
    await user.click(screen.getByLabelText(/Yogurt & Cultured/i));
    const greekOption = await screen.findByLabelText(/High-Protein Greek Yogurt/i);
    await user.click(greekOption);
    expect(greekOption).toBeChecked();

    // Unchecking parent category must prune sub-category cleanly
    await user.click(screen.getByLabelText(/Yogurt & Cultured/i));
    await waitFor(() => {
      expect(screen.queryByLabelText(/High-Protein Greek Yogurt/i)).not.toBeInTheDocument();
    });

    // Re-select Yogurt & Greek Yogurt
    await user.click(screen.getByLabelText(/Yogurt & Cultured/i));
    await user.click(await screen.findByLabelText(/High-Protein Greek Yogurt/i));

    // Time Frame & Data Source
    await user.click(screen.getByLabelText(/Last 26 Weeks/i));
    await user.click(screen.getByLabelText(/Point-of-Sale Scanner Feed/i));

    // Open-ended Business Objectives (stored in UI cache as a list)
    const objectivesInput = screen.getByLabelText(/business objectives/i);
    await user.type(objectivesInput, "Expand morning protein share{Enter}");
    await user.type(objectivesInput, "Cut cold-chain shrink{Enter}");

    // Open-ended Brands (stored in UI cache as a list)
    const brandsInput = screen.getByLabelText(/brands/i);
    await user.type(brandsInput, "Nordic Spoon{Enter}");
    await user.type(brandsInput, "Dairy Craft Co{Enter}");

    // Open-ended Keywords (stored in UI cache as a list)
    const keywordInput = screen.getByLabelText(/keywords/i);
    await user.type(keywordInput, "sky-high protein{Enter}");
    await user.type(keywordInput, "no added sugar{Enter}");

    // Verify all three lists are stored separately in the UI cache (sessionStorage)
    const cachedDraft = JSON.parse(sessionStorage.getItem("dairy-discovery-draft-v1") ?? "{}");
    expect(cachedDraft.businessObjectives).toEqual([
      "Expand morning protein share",
      "Cut cold-chain shrink",
    ]);
    expect(cachedDraft.brands).toEqual(["Nordic Spoon", "Dairy Craft Co"]);
    expect(cachedDraft.keywords).toEqual(["sky-high protein", "no added sugar"]);

    // Navigate to Review
    await user.click(screen.getByRole("button", { name: /^review$/i }));
    expect(await screen.findByRole("heading", { name: /review discovery/i })).toBeInTheDocument();
    expect(screen.getByText("Q1 Yogurt Innovation Test")).toBeInTheDocument();
    expect(screen.getByText("High-Protein Greek Yogurt")).toBeInTheDocument();
    expect(screen.getByText("Expand morning protein share")).toBeInTheDocument();
    expect(screen.getByText("Cut cold-chain shrink")).toBeInTheDocument();
    expect(screen.getByText("Dairy Craft Co")).toBeInTheDocument();
    expect(screen.getByText("sky-high protein")).toBeInTheDocument();
    expect(screen.getByText("no added sugar")).toBeInTheDocument();

    // Submit Sense the Market -> single HTTP 202 request carrying all 3 separate lists
    await user.click(screen.getByRole("button", { name: /sense the market/i }));
    expect(
      await screen.findByRole("heading", { name: /market sensing process/i }),
    ).toBeInTheDocument();

    expect(captured.requests).toBe(1);
    expect(captured.body?.configuration?.businessObjectives).toEqual([
      "Expand morning protein share",
      "Cut cold-chain shrink",
    ]);
    expect(captured.body?.configuration?.brands).toEqual(["Nordic Spoon", "Dairy Craft Co"]);
    expect(captured.body?.configuration?.keywords).toEqual([
      "sky-high protein",
      "no added sugar",
    ]);
  });
});
