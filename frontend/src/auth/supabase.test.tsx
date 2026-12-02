import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SignInPage } from "./SignInPage";
import {
  clearSession,
  deriveInitials,
  getAccessToken,
  initializeAuth,
  resetAuthForTests,
  signInWithPassword,
  signOut,
  subscribeAuth,
} from "./supabase";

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
  resetAuthForTests();
  installMemoryLocalStorage();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("deriveInitials", () => {
  it("extracts initials from full names and email addresses", () => {
    expect(deriveInitials("Alex Rivera")).toBe("AR");
    expect(deriveInitials("alex.rivera@example.com")).toBe("AR");
    expect(deriveInitials("alex@example.com")).toBe("AL");
    expect(deriveInitials("")).toBe("?");
  });
});

describe("test-auth session adapter", () => {
  it("signs in, persists token, notifies subscribers, and signs out", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          supabaseUrl: "",
          supabasePublishableKey: "",
          testAuthEnabled: true,
        }),
      }),
    );

    const events: (string | null)[] = [];
    const unsubscribe = subscribeAuth((user) => {
      events.push(user?.displayName ?? null);
    });

    expect(await initializeAuth()).toBeNull();
    const user = await signInWithPassword("alex.rivera@example.com", "secret");
    expect(user.initials).toBe("AR");
    expect(await getAccessToken()).toBe(user.accessToken);

    await signOut();
    expect(await getAccessToken()).toBeNull();

    await signInWithPassword("morgan@example.com", "secret");
    clearSession();
    expect(await getAccessToken()).toBeNull();
    expect(events).toContain("Alex Rivera");
    unsubscribe();
  });

  it("rejects empty credentials or invalid test password", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          supabaseUrl: "",
          supabasePublishableKey: "",
          testAuthEnabled: true,
        }),
      }),
    );

    await expect(signInWithPassword("", "")).rejects.toThrow("email address");
    await expect(signInWithPassword("a@b.com", "invalid")).rejects.toThrow(
      "Invalid email or password",
    );
  });

  it("submits SignInPage form and displays errors inline", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          supabaseUrl: "",
          supabasePublishableKey: "",
          testAuthEnabled: true,
        }),
      }),
    );

    render(<SignInPage />);
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "alex@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "invalid" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Invalid email or password",
    );

    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "valid-pass" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(async () => {
      expect(await getAccessToken()).toContain("alex@example.com");
    });
  });
});
