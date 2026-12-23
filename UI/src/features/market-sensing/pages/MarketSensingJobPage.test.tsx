import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { setMockAuthenticated } from "../../../mocks/mock-data";
import { renderApp } from "../../../test/renderWithProviders";

describe("MarketSensingJobPage", () => {
  it("displays failed job details and recovery action", async () => {
    setMockAuthenticated(true);
    renderApp(["/discoveries/jobs/JOB-9004"]);

    expect(await screen.findByText(/Plant-Based Oat Milk Pricing Review/i)).toBeInTheDocument();
    expect(screen.getByText(/market sensing failed/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /configure new discovery/i })).toBeInTheDocument();
  });

  it("displays clear error for expired or unknown job ID", async () => {
    setMockAuthenticated(true);
    renderApp(["/discoveries/jobs/JOB-DOES-NOT-EXIST"]);

    expect(await screen.findByText(/job not found or expired/i)).toBeInTheDocument();
  });
});
