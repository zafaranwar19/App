import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { setMockAuthenticated } from "../../../mocks/mock-data";
import { renderApp } from "../../../test/renderWithProviders";

describe("NewDiscoveryPage & ReviewDiscoveryPage workflow", () => {
  it("loads backend options, enforces Category -> Sub-Category dependency, reviews, and submits 202 job", async () => {
    setMockAuthenticated(true);
    const user = userEvent.setup();
    renderApp(["/discoveries/new"]);

    // Wait for async options from MSW backend
    const nameInput = await screen.findByLabelText(/discovery name/i);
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

    // Time Frame, Objective, Data Source
    await user.click(screen.getByLabelText(/Last 26 Weeks/i));
    await user.click(screen.getByLabelText(/Grow Category Share/i));
    await user.click(screen.getByLabelText(/Point-of-Sale Scanner Feed/i));

    // Brand & custom Keyword
    await user.click(screen.getByLabelText(/Nordic Spoon/i));
    const keywordInput = screen.getByLabelText(/^keywords$/i);
    await user.type(keywordInput, "sky-high protein{Enter}");
    expect(screen.getByText("sky-high protein")).toBeInTheDocument();

    // Navigate to Review
    await user.click(screen.getByRole("button", { name: /^review$/i }));
    expect(await screen.findByRole("heading", { name: /review discovery/i })).toBeInTheDocument();
    expect(screen.getByText("Q1 Yogurt Innovation Test")).toBeInTheDocument();
    expect(screen.getByText("High-Protein Greek Yogurt")).toBeInTheDocument();
    expect(screen.getByText("sky-high protein")).toBeInTheDocument();

    // Submit Sense the Market -> HTTP 202 -> Job tracker page
    await user.click(screen.getByRole("button", { name: /sense the market/i }));
    expect(
      await screen.findByRole("heading", { name: /market sensing process/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/Job ID: JOB-/i)).toBeInTheDocument();
  });
});
