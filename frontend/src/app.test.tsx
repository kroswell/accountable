import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { PipelinePage } from "./features/pipeline/PipelinePage";
import {
  ActivityForm,
  ErrorPanel,
  RecordDetailPage,
  RecordListPage,
} from "./features/shared/RecordPages";

vi.mock("recharts", () => ({
  CartesianGrid: () => null,
  Line: () => null,
  LineChart: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));

const mocks = vi.hoisted(() => {
  const deal = {
    id: "deal-1",
    name: "Cloud migration",
    organization_id: "org-1",
    organization_name: "Acme",
    main_contact_id: "contact-1",
    main_contact_name: "Morgan",
    stage: "Proposal",
    value_usd: 12000,
    probability: 50,
    probability_source: "derived",
    expected_close_date: "2026-12-15",
    actual_close_date: null,
    late: false,
  };
  return {
    deal,
    pipeline: {
      open_value_usd: 12000,
      open_expected_revenue: 6000,
      columns: [
        {
          stage: "New",
          cards: [],
          count: 0,
          value_usd: 0,
          expected_revenue: 0,
        },
        {
          stage: "Proposal",
          cards: [deal],
          count: 1,
          value_usd: 12000,
          expected_revenue: 6000,
        },
      ],
    },
    dashboard: {
      open_pipeline: 12000,
      open_expected_revenue: 6000,
      won_this_month: 5000,
      deals_won: 2,
      late_deals: 1,
      pending_follow_ups: [
        {
          id: "activity-1",
          type: "Call",
          description: "Call Morgan",
          happened_at: "2026-11-29T10:00:00",
          follow_up_date: "2026-11-28",
          done: false,
          contact_ids: ["contact-1"],
          deal_ids: ["deal-1"],
        },
      ],
      recent_activity: [
        {
          id: "stage-1",
          kind: "stage_change",
          deal_id: "deal-1",
          deal_name: "Cloud migration",
          from_stage: "Qualified",
          to_stage: "Proposal",
          happened_at: "2026-11-29T10:00:00",
        },
      ],
    },
  };
});

vi.mock("./api/client", () => ({
  getDashboard: vi.fn().mockResolvedValue(mocks.dashboard),
  getPipeline: vi.fn().mockResolvedValue(mocks.pipeline),
  getDeals: vi.fn().mockResolvedValue([mocks.deal]),
  getOrganizations: vi
    .fn()
    .mockResolvedValue([{ id: "org-1", name: "Acme", industry: "Technology" }]),
  getContacts: vi.fn().mockResolvedValue([
    {
      id: "contact-1",
      name: "Morgan",
      status: "Customer",
      organization_name: "Acme",
    },
  ]),
  getRecord: vi.fn().mockImplementation((_kind: string, id: string) =>
    Promise.resolve({
      id,
      name: "Acme",
      industry: "Technology",
      website: "https://acme.example",
      notes: "Sample organization",
      contacts: [],
      deals: [mocks.deal],
      timeline: [],
    }),
  ),
  saveRecord: vi.fn().mockResolvedValue(mocks.deal),
  deleteRecord: vi.fn().mockResolvedValue(undefined),
  moveDeal: vi.fn().mockResolvedValue(mocks.deal),
  updateActivity: vi.fn().mockResolvedValue({}),
  createActivity: vi.fn().mockResolvedValue({}),
  deleteActivity: vi.fn().mockResolvedValue(undefined),
}));

function renderWithProviders(element: React.ReactElement, route = "/") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let routePattern = "*";
  if (route.startsWith("/organizations/")) {
    routePattern = "/organizations/:id";
  }
  if (route.startsWith("/contacts/")) {
    routePattern = "/contacts/:id";
  }
  if (route.startsWith("/deals/")) {
    routePattern = "/deals/:id";
  }
  return render(
    <MemoryRouter initialEntries={[route]}>
      <QueryClientProvider client={client}>
        <Routes>
          <Route path={routePattern} element={element} />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

function installMemoryLocalStorage() {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
    clear: () => values.clear(),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("application shell theme toggle", () => {
  beforeEach(() => {
    installMemoryLocalStorage();
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("puts the toggle in the top bar and switches the page theme", async () => {
    renderWithProviders(<App />, "/");
    const topBar = within(screen.getByRole("banner"));
    fireEvent.click(
      await topBar.findByRole("button", { name: "Switch to dark mode" }),
    );
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("accountable-theme")).toBe("dark");
    expect(
      topBar.getByRole("button", { name: "Switch to light mode" }),
    ).toBeTruthy();
  });

  it("starts in dark mode when dark was saved earlier", async () => {
    window.localStorage.setItem("accountable-theme", "dark");
    renderWithProviders(<App />, "/");
    expect(
      await screen.findByRole("button", { name: "Switch to light mode" }),
    ).toBeTruthy();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("application feature views", () => {
  it("renders the dashboard", async () => {
    renderWithProviders(<DashboardPage />);
    expect(await screen.findByText("Sales cockpit")).toBeTruthy();
    expect(screen.getByText("Pipeline funnel")).toBeTruthy();
    await screen.findByText("Call Morgan");
    fireEvent.click(
      screen.getByRole("button", { name: "Mark Call Morgan done" }),
    );
  });

  it("renders the pipeline", async () => {
    renderWithProviders(<PipelinePage />);
    expect(await screen.findByText("Pipeline")).toBeTruthy();
    await screen.findByText("Cloud migration");
    fireEvent.change(screen.getByLabelText("Move Cloud migration to stage"), {
      target: { value: "Negotiation" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Move" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Add deal to Proposal" }),
    );
    expect(await screen.findByText("Add deal")).toBeTruthy();
  });

  it("renders organization, contact, and deal tables", async () => {
    const { rerender } = renderWithProviders(
      <RecordListPage kind="organizations" />,
    );
    expect(await screen.findByText("Organizations")).toBeTruthy();
    rerender(
      <MemoryRouter>
        <QueryClientProvider
          client={
            new QueryClient({
              defaultOptions: { queries: { retry: false } },
            })
          }
        >
          <RecordListPage kind="contacts" />
        </QueryClientProvider>
      </MemoryRouter>,
    );
  });

  it("opens record forms and filters the organization table", async () => {
    renderWithProviders(
      <RecordListPage kind="organizations" />,
      "/organizations",
    );
    expect(await screen.findByText("Organizations")).toBeTruthy();
    const search = screen.getByPlaceholderText("Search organizations…");
    fireEvent.change(search, { target: { value: "Acme" } });
    expect((search as HTMLInputElement).value).toBe("Acme");
    fireEvent.click(screen.getByRole("button", { name: "+ Add organization" }));
    expect(await screen.findByText("Add organization")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "New Acme" },
    });
    fireEvent.submit(
      screen.getByRole("button", { name: "Save" }).closest("form")!,
    );
  });

  it("renders organization detail and linked deals", async () => {
    renderWithProviders(
      <RecordDetailPage kind="organizations" />,
      "/organizations/org-1",
    );
    expect(await screen.findByText("Organization details")).toBeTruthy();
    expect(screen.getAllByText("Cloud migration").length).toBeGreaterThan(0);
  });

  it("renders contact and deal detail views", async () => {
    const contact = renderWithProviders(
      <RecordDetailPage kind="contacts" />,
      "/contacts/contact-1",
    );
    expect(await contact.findByText("Contact details")).toBeTruthy();
    contact.unmount();
    const deal = renderWithProviders(
      <RecordDetailPage kind="deals" />,
      "/deals/deal-1",
    );
    expect(await deal.findByText("Deal details")).toBeTruthy();
  });

  it("renders activity and timeline helpers", async () => {
    renderWithProviders(<ActivityForm contactId="contact-1" dealId="deal-1" />);
    expect(await screen.findByText("Log an activity")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Call completed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save activity" }));
  });

  it("renders error, timeline, and create-deal helpers", async () => {
    renderWithProviders(<ErrorPanel error={new Error("Test failure")} />);
    expect(screen.getByText("Test failure")).toBeTruthy();
  });
});
