import { expect, test } from "@playwright/test";

test.describe("Dairy Store Market Discovery end-to-end journey", () => {
  test("completes full journey from Login through all 5 Results tabs", async ({ page }) => {
    // 1. Open app (redirects to /login)
    await page.goto("/");
    await expect(page).toHaveURL(/\/login/);

    // 2. Login
    await page.getByLabel("Username").fill("dairy.analyst");
    await page.getByLabel(/^Password/i).fill("MarketPulse!2026");
    await page.getByRole("button", { name: /^Login$/i }).click();

    // 3. Discovery List
    await expect(page).toHaveURL(/\/discoveries/);
    await expect(page.getByRole("heading", { name: /Market Discoveries/i })).toBeVisible();

    // 4. Create New Discovery
    await page.getByRole("button", { name: /Create new market discovery/i }).click();
    await expect(page).toHaveURL(/\/discoveries\/new/);

    await page.getByLabel(/Discovery Name/i).fill("E2E Q1 Protein Dairy Launch");
    await page.getByLabel(/Northeast US/i).check();
    await page.getByLabel(/Flagship Urban Grocers/i).check();
    await page.getByLabel(/Greater Boston Metro/i).check();
    await page.getByLabel(/Yogurt & Cultured/i).check();
    await page.getByLabel(/High-Protein Greek Yogurt/i).check();
    await page.getByLabel(/Last 26 Weeks/i).check();
    await page.getByLabel(/Business Objectives/i).fill("Grow Category Share");
    await page.getByLabel(/Business Objectives/i).press("Enter");
    await page.getByLabel(/Brands/i).fill("Nordic Spoon");
    await page.getByLabel(/Brands/i).press("Enter");
    await page.getByLabel(/Keywords/i).fill("ultra-filtered");
    await page.getByLabel(/Keywords/i).press("Enter");
    await page.getByLabel(/Point-of-Sale Scanner Feed/i).check();

    // Upload a valid CSV file
    await page.getByTestId("discovery-file-input").setInputFiles({
      name: "store-pos-sample.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("sku,units\nSKU-1,120\n"),
    });
    await expect(page.getByText("store-pos-sample.csv")).toBeVisible();

    // 5. Review selections
    await page.getByRole("button", { name: /^Review$/i }).click();
    await expect(page).toHaveURL(/\/discoveries\/new\/review/);
    await expect(page.getByText("E2E Q1 Protein Dairy Launch")).toBeVisible();
    await expect(page.getByText("store-pos-sample.csv")).toBeVisible();

    // 6. Submit Sense the Market -> async job tracking -> auto-navigate to Results
    await page.getByRole("button", { name: /SENSE THE MARKET/i }).click();
    await expect(page).toHaveURL(/\/discoveries\/jobs\/JOB-/);
    await expect(page.getByRole("heading", { name: /Market Sensing Process/i })).toBeVisible();

    // 7. Wait for polling to reach COMPLETED and navigate to Results
    await expect(page).toHaveURL(/\/discoveries\/DISC-.*\/results/, { timeout: 20_000 });

    // 8. Verify all 5 Results tabs
    await expect(page.getByText(/Total Category Growth/i)).toBeVisible();

    await page.getByRole("tab", { name: /Signals/i }).click();
    await expect(page.getByText(/Accelerating Demand/i)).toBeVisible();

    await page.getByRole("tab", { name: /Root Cause/i }).click();
    await expect(page.getByText(/Under-allocated Shelf Facings/i)).toBeVisible();

    await page.getByRole("tab", { name: /Stock Action/i }).click();
    await expect(page.getByText(/Increase order quantity by 35%/i)).toBeVisible();

    await page.getByRole("tab", { name: /Assortment Plan/i }).click();
    await expect(page.getByText(/Projected Revenue Lift/i)).toBeVisible();
  });
});
