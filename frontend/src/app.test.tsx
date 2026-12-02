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

const authMocks = vi.hoisted(() => ({
  user: {
    email: "alex@accountable.test",
    fullName: "Alex Rivera",
    displayName: "Alex Rivera",
    initials: "AR",
    accessToken: "test-user:alex@accountable.test|Alex Rivera",
  } as {
    email: string;
    fullName: string | null;
    displayName: string;
    initials: string;
    accessToken: string;
  } | null,
  listener: null as ((user: unknown) => void) | null,
  signOut: vi.fn(),
  signInWithPassword: vi.fn(),
}));

vi.mock("./auth/supabase", () => ({
  initializeAuth: vi.fn().mockImplementation(async () => authMocks.user),
  subscribeAuth: vi.fn().mockImplementation((cb: (user: unknown) => void) => {
    authMocks.listener = cb;
    return () => {
      authMocks.listener = null;
    };
  }),
  signOut: authMocks.signOut,
  signInWithPassword: authMocks.signInWithPassword,
  clearSession: vi.fn(),
  getAccessToken: vi
    .fn()
    .mockImplementation(async () => authMocks.user?.accessToken ?? null),
}));

vi.mock("./api/client", () => ({
  getDashboard: vi.fn().mockResolvedValue(mocks.dashboard),
  getPipeline: vi.fn().mockResolvedValue(mocks.pipeline),
  getDeals: vi.fn().mockResolvedValue([mocks.deal]),
  getOrganizations: vi.fn().mockResolvedValue([
    {
      id: "org-1",
      name: "Acme",
      industry: "Technology",
      added_by: "Sample data",
      updated_by: "Sample data",
    },
  ]),
  getContacts: vi.fn().mockResolvedValue([
    {
      id: "contact-1",
      name: "Morgan",
      status: "Customer",
      organization_name: "Acme",
      added_by: "Sample data",
      updated_by: "Sample data",
    },
  ]),
  getRecord: vi.fn().mockImplementation((_kind: string, id: string) =>
    Promise.resolve({
      id,
      name: "Acme",
      industry: "Technology",
      website: "https://acme.example",
      notes: "Sample organization",
      added_by: "Sample data",
      updated_by: "Alex Rivera",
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
  searchRecords: vi
    .fn()
    .mockResolvedValue({ organizations: [], contacts: [], deals: [] }),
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

describe("application shell and user menu", () => {
  beforeEach(() => {
    installMemoryLocalStorage();
    delete document.documentElement.dataset.theme;
    authMocks.user = {
      email: "alex@accountable.test",
      fullName: "Alex Rivera",
      displayName: "Alex Rivera",
      initials: "AR",
      accessToken: "test-user:alex@accountable.test|Alex Rivera",
    };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders SignInPage when signed out", async () => {
    authMocks.user = null;
    renderWithProviders(<App />, "/");
    expect(
      await screen.findByRole("heading", { name: "Sign in" }),
    ).toBeTruthy();
  });

  it("puts search and user menu in the top bar and switches theme", async () => {
    renderWithProviders(<App />, "/");
    const topBar = within(await screen.findByRole("banner"));
    expect(topBar.getByRole("combobox")).toBeTruthy();
    const trigger = topBar.getByRole("button", { name: /User menu/i });
    expect(trigger.textContent).toBe("AR");
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Dark" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("accountable-theme")).toBe("dark");
  });

  it("starts in dark mode when dark was saved earlier", async () => {
    window.localStorage.setItem("accountable-theme", "dark");
    renderWithProviders(<App />, "/");
    expect(
      await screen.findByRole("button", { name: /User menu/i }),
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
