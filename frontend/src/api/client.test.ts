import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as supabaseAuth from "../auth/supabase";
import {
  createActivity,
  deleteRecord,
  moveDeal,
  request,
  saveRecord,
  searchRecords,
  updateActivity,
} from "./client";

beforeEach(() => {
  vi.spyOn(supabaseAuth, "getAccessToken").mockResolvedValue("token-123");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("API client", () => {
  it("returns JSON for successful requests", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ status: "ok" }),
      }),
    );
    await expect(request<{ status: string }>("/health")).resolves.toEqual({
      status: "ok",
    });
  });

  it("returns undefined for no-content responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 204,
      }),
    );
    await expect(
      request<void>("/records/1", { method: "DELETE" }),
    ).resolves.toBeUndefined();
  });

  it("uses string and linked-record error details", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({
          detail: {
            linked: { contacts: ["Morgan"], deals: [] },
          },
        }),
      }),
    );
    await expect(request("/organizations/org-1")).rejects.toThrow(
      "linked contacts",
    );
  });

  it("falls back when an error body cannot be parsed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error("invalid json");
        },
      }),
    );
    await expect(request("/failure")).rejects.toThrow("Request failed (500)");
  });

  it("builds create, update, delete, move, and activity requests", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    });
    vi.stubGlobal("fetch", fetchMock);

    await saveRecord("deals", { name: "Acme" });
    await saveRecord("deals", { name: "Updated" }, "deal-1");
    await deleteRecord("deals", "deal-1");
    await moveDeal("deal-1", "Negotiation", 2);
    await createActivity({ type: "Note", description: "Called" });
    await updateActivity("activity-1", { done: true });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/deals",
      expect.objectContaining({ method: "POST" }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/deals/deal-1",
      expect.objectContaining({ method: "PUT" }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/deals/deal-1/move",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer token-123",
        }),
        body: JSON.stringify({ stage: "Negotiation", position: 2 }),
      }),
    );
  });

  it("clears the session on HTTP 401 and calls /api/search", async () => {
    const clearSpy = vi
      .spyOn(supabaseAuth, "clearSession")
      .mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
      }),
    );
    await expect(request("/deals")).rejects.toThrow("session has ended");
    expect(clearSpy).toHaveBeenCalledTimes(1);

    const searchFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ organizations: [], contacts: [], deals: [] }),
    });
    vi.stubGlobal("fetch", searchFetch);
    await searchRecords("north");
    expect(searchFetch).toHaveBeenCalledWith(
      "/api/search?q=north",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer token-123",
        }),
      }),
    );
  });
});
