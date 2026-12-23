import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { setMockAuthenticated } from "../../../mocks/mock-data";
import { renderApp } from "../../../test/renderWithProviders";
import { server } from "../../../test/setup-server-export";

describe("DiscoveriesListPage", () => {
  it("loads discoveries, filters by status, and searches", async () => {
    setMockAuthenticated(true);
    const user = userEvent.setup();
    renderApp(["/discoveries"]);

    expect(await screen.findByText(/Q4 Fresh Milk Growth/i)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/status/i), "FAILED");
    await waitFor(() => {
      expect(screen.getByText(/Plant-Based Oat Milk Pricing Review/i)).toBeInTheDocument();
      expect(screen.queryByText(/Q4 Fresh Milk Growth/i)).not.toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText(/status/i), "");
    await user.type(screen.getByRole("searchbox", { name: /search discoveries/i }), "Greek Yogurt");
    await waitFor(() => {
      expect(screen.getByText(/High-Protein Greek Yogurt Assortment/i)).toBeInTheDocument();
    });
  });

  it("shows empty state and clear filters when no discoveries match", async () => {
    setMockAuthenticated(true);
    const user = userEvent.setup();
    renderApp(["/discoveries"]);

    await screen.findByText(/Q4 Fresh Milk Growth/i);
    await user.type(screen.getByRole("searchbox", { name: /search discoveries/i }), "zz-no-match");

    expect(await screen.findByText(/no discoveries found/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(await screen.findByText(/Q4 Fresh Milk Growth/i)).toBeInTheDocument();
  });

  it("renders error alert with retry when the backend fails", async () => {
    setMockAuthenticated(true);
    let failedOnce = false;
    server.use(
      http.get("/api/v1/discoveries", () => {
        if (!failedOnce) {
          failedOnce = true;
          return HttpResponse.json({ message: "Boom" }, { status: 500 });
        }
        return HttpResponse.json({
          items: [],
          page: 1,
          pageSize: 10,
          totalItems: 0,
          totalPages: 1,
        });
      }),
    );

    const user = userEvent.setup();
    renderApp(["/discoveries"]);

    expect(await screen.findByText(/could not load discoveries/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /retry/i }));
    expect(await screen.findByText(/no discoveries found/i)).toBeInTheDocument();
  });
});
