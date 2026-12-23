import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { setMockAuthenticated } from "../../../mocks/mock-data";
import { renderApp } from "../../../test/renderWithProviders";
import { server } from "../../../test/setup-server-export";

describe("ResultsPage", () => {
  it("loads all five independent tabs cleanly", async () => {
    setMockAuthenticated(true);
    const user = userEvent.setup();
    renderApp(["/discoveries/DISC-1001/results"]);

    // Trends tab (default — lazy imported with Recharts)
    expect(
      await screen.findByText(/Total Category Growth/i, {}, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(
      (await screen.findAllByText(/High-Protein Greek Yogurt/i, {}, { timeout: 4000 })).length,
    ).toBeGreaterThanOrEqual(1);

    // Signals tab
    await user.click(screen.getByRole("tab", { name: /signals/i }));
    expect(
      await screen.findByText(/Accelerating Demand for 20g\+ Protein Single-Serve Cups/i),
    ).toBeInTheDocument();

    // Root Cause tab
    await user.click(screen.getByRole("tab", { name: /root cause/i }));
    expect(
      await screen.findByText(/Under-allocated Shelf Facings for High-Velocity Protein Yogurt/i),
    ).toBeInTheDocument();

    // Stock Action tab
    await user.click(screen.getByRole("tab", { name: /stock action/i }));
    expect(
      await screen.findByText(/Increase order quantity by 35%/i),
    ).toBeInTheDocument();

    // Assortment Plan tab
    await user.click(screen.getByRole("tab", { name: /assortment plan/i }));
    expect(await screen.findByText(/Projected Revenue Lift/i)).toBeInTheDocument();
    expect(
      await screen.findByText(/Nordic Spoon Plain High-Protein Cup/i),
    ).toBeInTheDocument();
  }, 15_000);

  it("isolates errors per section so other tabs continue working", async () => {
    setMockAuthenticated(true);
    server.use(
      http.get("/api/v1/discoveries/DISC-1001/results/signals", () =>
        HttpResponse.json({ message: "Signals service offline" }, { status: 503 }),
      ),
    );
    const user = userEvent.setup();
    renderApp(["/discoveries/DISC-1001/results?tab=signals"]);

    expect(await screen.findByText(/signals data unavailable/i)).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /stock action/i }));
    expect(await screen.findByText(/Increase order quantity by 35%/i)).toBeInTheDocument();
  });
});
