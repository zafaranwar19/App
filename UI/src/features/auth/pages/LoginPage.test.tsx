import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../../../test/setup-server-export";
import { renderApp } from "../../../test/renderWithProviders";

describe("Login flow", () => {
  it("validates required username and password before calling API", async () => {
    const user = userEvent.setup();
    renderApp(["/login"]);

    await user.click(await screen.findByRole("button", { name: /^login$/i }));

    expect(await screen.findByText(/username is required/i)).toBeInTheDocument();
    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
  });

  it("redirects unauthenticated users from protected routes to Login", async () => {
    renderApp(["/discoveries"]);

    expect(await screen.findByRole("heading", { name: /sign in/i })).toBeInTheDocument();
  });

  it("signs in successfully, navigates to Discovery List, and supports logout", async () => {
    const user = userEvent.setup();
    renderApp(["/login"]);

    await user.type(await screen.findByLabelText(/username/i), "dairy.analyst");
    await user.type(screen.getByLabelText(/^password/i), "MarketPulse!2026");
    await user.click(screen.getByRole("button", { name: /^login$/i }));

    expect(await screen.findByRole("heading", { name: /market discoveries/i })).toBeInTheDocument();
    expect(await screen.findByText(/Q4 Fresh Milk Growth/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /logout/i }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /sign in/i })).toBeInTheDocument();
    });
  });

  it("displays a clear error message for invalid credentials", async () => {
    const user = userEvent.setup();
    renderApp(["/login"]);

    await user.type(await screen.findByLabelText(/username/i), "dairy.analyst");
    await user.type(screen.getByLabelText(/^password/i), "wrong-password");
    await user.click(screen.getByRole("button", { name: /^login$/i }));

    expect(await screen.findByText(/invalid username or password/i)).toBeInTheDocument();
  });

  it("handles network failures gracefully", async () => {
    server.use(http.post("/api/v1/auth/login", () => HttpResponse.error()));
    const user = userEvent.setup();
    renderApp(["/login"]);

    await user.type(await screen.findByLabelText(/username/i), "dairy.analyst");
    await user.type(screen.getByLabelText(/^password/i), "MarketPulse!2026");
    await user.click(screen.getByRole("button", { name: /^login$/i }));

    expect(await screen.findByText(/unable to reach the server/i)).toBeInTheDocument();
  });
});
