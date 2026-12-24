import { http, HttpResponse } from "msw";
import {
  DISCOVERY_OPTIONS_PAYLOAD,
  MOCK_USER,
  allocateDiscoveryId,
  allocateJobId,
  buildMockResultsAssortmentPlan,
  buildMockResultsRootCauses,
  buildMockResultsSignals,
  buildMockResultsStockActions,
  buildMockResultsTrends,
  mockAuthenticated,
  mockDiscoveries,
  mockJobs,
  setMockAuthenticated,
} from "./mock-data";

const BASE = "/api/v1";

function sessionPayload() {
  return {
    user: MOCK_USER,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    csrfToken: "mock-csrf-token-session",
  };
}

export const handlers = [
  // Auth
  http.post(`${BASE}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { username?: string; password?: string };
    const username = body.username?.trim() ?? "";
    const password = body.password ?? "";

    if (!username || !password) {
      return HttpResponse.json(
        {
          code: "VALIDATION_ERROR",
          message: "Username and password are required.",
          requestId: "req-auth-400",
        },
        { status: 400 },
      );
    }

    if (username === "dairy.analyst" && password === "MarketPulse!2026") {
      setMockAuthenticated(true);
      return HttpResponse.json(sessionPayload(), {
        headers: { "x-request-id": "req-auth-200" },
      });
    }

    return HttpResponse.json(
      {
        code: "UNAUTHORIZED",
        message: "Invalid username or password.",
        requestId: "req-auth-401",
      },
      { status: 401 },
    );
  }),

  http.get(`${BASE}/auth/session`, () => {
    if (!mockAuthenticated) {
      return HttpResponse.json(
        { code: "UNAUTHORIZED", message: "Not authenticated.", requestId: "req-sess-401" },
        { status: 401 },
      );
    }
    return HttpResponse.json(sessionPayload());
  }),

  http.post(`${BASE}/auth/logout`, () => {
    setMockAuthenticated(false);
    return new HttpResponse(null, { status: 204 });
  }),

  // Discovery list
  http.get(`${BASE}/discoveries`, ({ request }) => {
    const url = new URL(request.url);
    const search = (url.searchParams.get("search") ?? "").trim().toLowerCase();
    const status = (url.searchParams.get("status") ?? "").trim();
    const market = (url.searchParams.get("market") ?? "").trim();
    const sortBy = url.searchParams.get("sortBy") ?? "updatedAt";
    const sortDir = url.searchParams.get("sortDir") === "asc" ? 1 : -1;
    const page = Math.max(1, Number(url.searchParams.get("page") ?? "1"));
    const pageSize = Math.max(1, Math.min(50, Number(url.searchParams.get("pageSize") ?? "10")));

    let filtered = [...mockDiscoveries];

    if (search) {
      filtered = filtered.filter(
        (d) =>
          d.discoveryId.toLowerCase().includes(search) ||
          d.name.toLowerCase().includes(search) ||
          d.createdBy.toLowerCase().includes(search) ||
          d.markets.some((m) => m.toLowerCase().includes(search)),
      );
    }

    if (status) {
      filtered = filtered.filter((d) => d.status === status);
    }

    if (market) {
      filtered = filtered.filter((d) => d.markets.some((m) => m.toLowerCase().includes(market.toLowerCase())));
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return a.name.localeCompare(b.name) * sortDir;
        case "createdAt":
          return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * sortDir;
        case "status":
          return a.status.localeCompare(b.status) * sortDir;
        case "updatedAt":
        default:
          return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * sortDir;
      }
    });

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;

    return HttpResponse.json({
      items: filtered.slice(start, start + pageSize),
      page: safePage,
      pageSize,
      totalItems,
      totalPages,
    });
  }),

  // Discovery options
  http.get(`${BASE}/discovery-options`, () => {
    return HttpResponse.json(DISCOVERY_OPTIONS_PAYLOAD);
  }),

  // File upload
  http.post(`${BASE}/discoveries/files`, async ({ request }) => {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return HttpResponse.json(
        { code: "VALIDATION_ERROR", message: "No file was provided." },
        { status: 400 },
      );
    }

    const lowerName = file.name.toLowerCase();
    const allowed = [".xlsx", ".json", ".csv"];
    if (!allowed.some((ext) => lowerName.endsWith(ext))) {
      return HttpResponse.json(
        {
          code: "UNSUPPORTED_MEDIA_TYPE",
          message: "Unsupported file format. Upload .xlsx, .json, or .csv files only.",
        },
        { status: 415 },
      );
    }

    return HttpResponse.json(
      {
        fileId: `FILE-${Math.floor(1000 + Math.random() * 9000)}`,
        fileName: file.name,
        sizeBytes: file.size,
        contentType: file.type || "application/octet-stream",
        uploadedAt: new Date().toISOString(),
      },
      { status: 201 },
    );
  }),

  http.delete(`${BASE}/discoveries/files/:fileId`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  // Admin uploads (SKU_MASTER, DATA_SOURCES, SIGNAL_SOURCE_MAPPINGS, USE_CASE_SIGNAL_MAPPINGS)
  http.post(`${BASE}/admin/uploads/:uploadType`, async ({ request, params }) => {
    const uploadType = String(params.uploadType);
    const allowedTypes = new Set([
      "SKU_MASTER",
      "DATA_SOURCES",
      "SIGNAL_SOURCE_MAPPINGS",
      "USE_CASE_SIGNAL_MAPPINGS",
    ]);
    if (!allowedTypes.has(uploadType)) {
      return HttpResponse.json(
        { code: "VALIDATION_ERROR", message: `Unknown admin upload type: ${uploadType}` },
        { status: 400 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return HttpResponse.json(
        { code: "VALIDATION_ERROR", message: "No file was provided." },
        { status: 400 },
      );
    }

    const lowerName = file.name.toLowerCase();
    const allowed = [".xlsx", ".json", ".csv"];
    if (!allowed.some((ext) => lowerName.endsWith(ext))) {
      return HttpResponse.json(
        {
          code: "UNSUPPORTED_MEDIA_TYPE",
          message: "Unsupported file format. Upload .xlsx, .json, or .csv files only.",
        },
        { status: 415 },
      );
    }

    // For binary .xlsx in mock mode, return representative sample rows so preview works immediately
    const isBinaryExcel = lowerName.endsWith(".xlsx");
    const sampleMappings =
      uploadType === "SIGNAL_SOURCE_MAPPINGS" && isBinaryExcel
        ? [
            { siNo: 1, signalName: "High-Protein Demand Surge", dataSourceName: "POS Scanner Feed", dataUploaded: false },
            { siNo: 2, signalName: "Weekend Stockout Alert", dataSourceName: "Cold-Chain Inventory", dataUploaded: false },
            { siNo: 3, signalName: "Lactose-Free Shift", dataSourceName: "Loyalty Basket Analytics", dataUploaded: false },
            { siNo: 4, signalName: "Price Elasticity Spike", dataSourceName: "Competitive Price Tracker", dataUploaded: false },
          ]
        : undefined;

    const sampleSources =
      uploadType === "DATA_SOURCES" && isBinaryExcel
        ? ["POS Scanner Feed", "Cold-Chain Inventory"]
        : undefined;

    return HttpResponse.json(
      {
        fileId: `ADM-${Math.floor(1000 + Math.random() * 9000)}`,
        uploadType,
        fileName: file.name,
        sizeBytes: file.size,
        contentType: file.type || "application/octet-stream",
        uploadedAt: new Date().toISOString(),
        ...(sampleMappings ? { recordCount: sampleMappings.length, signalSourceMappings: sampleMappings } : {}),
        ...(sampleSources ? { dataSourceNames: sampleSources } : {}),
      },
      { status: 201 },
    );
  }),

  http.delete(`${BASE}/admin/uploads/:uploadType/:fileId`, () => {
    return new HttpResponse(null, { status: 204 });
  }),

  // Market sensing job submission (202 Accepted)
  http.post(`${BASE}/market-sensing/jobs`, async ({ request }) => {
    const body = (await request.json()) as {
      discoveryId?: string;
      discoveryName?: string;
      configuration?: {
        markets?: string[];
        businessObjectives?: string[];
      };
    };

    const now = new Date().toISOString();
    const discoveryId = body.discoveryId || allocateDiscoveryId();
    const jobId = allocateJobId();
    const discoveryName = body.discoveryName?.trim() || `Market Discovery ${discoveryId}`;

    const marketLabels = (body.configuration?.markets ?? []).map((id) => {
      return DISCOVERY_OPTIONS_PAYLOAD.markets.find((m) => m.id === id)?.label ?? id;
    });
    const objectiveLabels = (body.configuration?.businessObjectives ?? []).map((id) => {
      return DISCOVERY_OPTIONS_PAYLOAD.businessObjectives.find((o) => o.id === id)?.label ?? id;
    });

    mockDiscoveries.unshift({
      discoveryId,
      name: discoveryName,
      createdBy: MOCK_USER.displayName,
      createdAt: now,
      updatedAt: now,
      status: "QUEUED",
      markets: marketLabels.length > 0 ? marketLabels : ["Unspecified"],
      businessObjectives: objectiveLabels.length > 0 ? objectiveLabels : ["Market Discovery"],
      latestJobId: jobId,
    });

    mockJobs[jobId] = {
      jobId,
      discoveryId,
      discoveryName,
      status: "QUEUED",
      message: "Market sensing request accepted and queued for processing.",
      progressPercent: null,
      createdAt: now,
      updatedAt: now,
      pollCount: 0,
    };

    return HttpResponse.json(
      {
        jobId,
        discoveryId,
        discoveryName,
        status: "QUEUED",
        message: "Market sensing request accepted and queued for processing.",
        progressPercent: null,
        createdAt: now,
        updatedAt: now,
      },
      { status: 202, headers: { "x-request-id": `req-${jobId}` } },
    );
  }),

  // Market sensing job status polling
  http.get(`${BASE}/market-sensing/jobs/:jobId`, ({ params }) => {
    const jobId = String(params.jobId);
    const job = mockJobs[jobId];
    if (!job) {
      return HttpResponse.json(
        {
          code: "NOT_FOUND",
          message: "This market sensing job could not be found or has expired.",
          requestId: `req-miss-${jobId}`,
        },
        { status: 404 },
      );
    }

    if (job.status !== "COMPLETED" && job.status !== "FAILED" && job.status !== "CANCELLED") {
      job.pollCount += 1;
      job.updatedAt = new Date().toISOString();

      if (job.pollCount === 1) {
        job.status = "ACCEPTED";
        job.message = "Job accepted by sensing cluster. Validating uploaded datasets…";
        job.progressPercent = 18;
      } else if (job.pollCount === 2) {
        job.status = "RUNNING";
        job.message = "Computing category trends, market signals, and root causes…";
        job.progressPercent = 64;
      } else if (job.pollCount >= 3) {
        job.status = "COMPLETED";
        job.message = "Market sensing completed successfully. Results are ready.";
        job.progressPercent = 100;
        job.completedAt = job.updatedAt;
      }

      const disc = mockDiscoveries.find((d) => d.discoveryId === job.discoveryId);
      if (disc) {
        disc.status = job.status;
        disc.updatedAt = job.updatedAt;
      }
    }

    const { pollCount: _ignored, ...publicJob } = job;
    void _ignored;
    return HttpResponse.json(publicJob);
  }),

  // Results endpoints (5 independent tabs)
  http.get(`${BASE}/discoveries/:discoveryId/results/trends`, ({ params }) => {
    return HttpResponse.json(buildMockResultsTrends(String(params.discoveryId)));
  }),
  http.get(`${BASE}/discoveries/:discoveryId/results/signals`, ({ params }) => {
    return HttpResponse.json(buildMockResultsSignals(String(params.discoveryId)));
  }),
  http.get(`${BASE}/discoveries/:discoveryId/results/root-cause`, ({ params }) => {
    return HttpResponse.json(buildMockResultsRootCauses(String(params.discoveryId)));
  }),
  http.get(`${BASE}/discoveries/:discoveryId/results/stock-action`, ({ params }) => {
    return HttpResponse.json(buildMockResultsStockActions(String(params.discoveryId)));
  }),
  http.get(`${BASE}/discoveries/:discoveryId/results/assortment-plan`, ({ params }) => {
    return HttpResponse.json(buildMockResultsAssortmentPlan(String(params.discoveryId)));
  }),
];
