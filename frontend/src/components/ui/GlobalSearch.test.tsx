import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GlobalSearch } from "./GlobalSearch";

const mocks = vi.hoisted(() => ({
  searchRecords: vi.fn(),
}));

vi.mock("../../api/client", () => ({
  searchRecords: mocks.searchRecords,
}));

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("GlobalSearch", () => {
  it("renders entity-grouped matches and navigates to the selected detail route", async () => {
    mocks.searchRecords.mockResolvedValue({
      organizations: [
        { id: "org-1", name: "Northstar Analytics", subtitle: "Technology" },
      ],
      contacts: [
        {
          id: "contact-1",
          name: "Avery Chen",
          subtitle: "Northstar Analytics",
        },
      ],
      deals: [
        {
          id: "deal-1",
          name: "Northstar data platform",
          subtitle: "Northstar Analytics",
        },
      ],
    });

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<GlobalSearch />} />
          <Route path="/deals/:id" element={<div>Deal detail route</div>} />
        </Routes>
      </MemoryRouter>,
    );

    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "north" } });

    await waitFor(() => {
      expect(mocks.searchRecords).toHaveBeenCalledWith("north");
    });

    expect(await screen.findByText("Organizations")).toBeTruthy();
    expect(screen.getByText("Contacts")).toBeTruthy();
    expect(screen.getByText("Deals")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("option", { name: /Northstar data platform/i }),
    );
    expect(await screen.findByText("Deal detail route")).toBeTruthy();
  });
});
