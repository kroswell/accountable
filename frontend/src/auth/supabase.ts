import {
  createClient,
  type Session,
  type SupabaseClient,
} from "@supabase/supabase-js";

export interface AuthUser {
  email: string;
  fullName: string | null;
  displayName: string;
  initials: string;
  accessToken: string;
}

interface PublicConfig {
  supabaseUrl: string;
  supabasePublishableKey: string;
  testAuthEnabled: boolean;
}

const TEST_SESSION_KEY = "accountable-test-auth-session";

let configPromise: Promise<PublicConfig> | null = null;
let supabaseClient: SupabaseClient | null = null;
let currentUser: AuthUser | null = null;
let currentConfig: PublicConfig | null = null;
const listeners = new Set<(user: AuthUser | null) => void>();

export function deriveInitials(displayName: string): string {
  const trimmed = displayName.trim();
  if (!trimmed) return "?";
  const localPart = trimmed.includes("@") ? trimmed.split("@")[0] : trimmed;
  const parts = localPart
    .split(/[\s._-]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return localPart[0].toUpperCase();
}

function userFromSupabaseSession(session: Session | null): AuthUser | null {
  if (!session?.access_token || !session.user) return null;
  const email = session.user.email ?? "";
  const rawFullName = session.user.user_metadata?.full_name;
  const fullName =
    typeof rawFullName === "string" && rawFullName.trim()
      ? rawFullName.trim()
      : null;
  const displayName = fullName || email;
  if (!displayName) return null;
  return {
    email,
    fullName,
    displayName,
    initials: deriveInitials(displayName),
    accessToken: session.access_token,
  };
}

function readStoredTestUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(TEST_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (!parsed.accessToken || !parsed.displayName) return null;
    return {
      email: parsed.email ?? "",
      fullName: parsed.fullName ?? null,
      displayName: parsed.displayName,
      initials: deriveInitials(parsed.displayName),
      accessToken: parsed.accessToken,
    };
  } catch {
    return null;
  }
}

function notify(user: AuthUser | null): void {
  currentUser = user;
  for (const listener of listeners) {
    listener(user);
  }
}

async function loadConfig(): Promise<PublicConfig> {
  if (!configPromise) {
    configPromise = fetch("/api/config")
      .then((res) => {
        if (!res.ok) throw new Error("Unable to load app configuration");
        return res.json() as Promise<PublicConfig>;
      })
      .then((cfg) => {
        currentConfig = cfg;
        return cfg;
      });
  }
  return configPromise;
}

export async function initializeAuth(): Promise<AuthUser | null> {
  const cfg = await loadConfig();
  if (cfg.testAuthEnabled) {
    const stored = readStoredTestUser();
    notify(stored);
    return stored;
  }

  if (!cfg.supabaseUrl || !cfg.supabasePublishableKey) {
    notify(null);
    return null;
  }

  if (!supabaseClient) {
    supabaseClient = createClient(cfg.supabaseUrl, cfg.supabasePublishableKey);
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      notify(userFromSupabaseSession(session));
    });
  }

  const { data } = await supabaseClient.auth.getSession();
  const user = userFromSupabaseSession(data.session);
  notify(user);
  return user;
}

export function subscribeAuth(
  listener: (user: AuthUser | null) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function getAccessToken(): Promise<string | null> {
  if (currentUser?.accessToken) {
    return currentUser.accessToken;
  }
  if (supabaseClient) {
    const { data } = await supabaseClient.auth.getSession();
    const user = userFromSupabaseSession(data.session);
    if (user) {
      notify(user);
      return user.accessToken;
    }
  }
  return null;
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<AuthUser> {
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    throw new Error("Enter your email address and password.");
  }

  const cfg = await loadConfig();
  if (cfg.testAuthEnabled) {
    if (password === "invalid") {
      throw new Error("Invalid email or password.");
    }
    const localName = trimmedEmail.split("@")[0] ?? trimmedEmail;
    const fullName = localName
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join(" ");
    const displayName = fullName || trimmedEmail;
    const user: AuthUser = {
      email: trimmedEmail,
      fullName: fullName || null,
      displayName,
      initials: deriveInitials(displayName),
      accessToken: `test-user:${trimmedEmail}${fullName ? `|${fullName}` : ""}`,
    };
    window.localStorage.setItem(TEST_SESSION_KEY, JSON.stringify(user));
    notify(user);
    return user;
  }

  if (!supabaseClient) {
    await initializeAuth();
  }
  if (!supabaseClient) {
    throw new Error("Sign-in is not configured for this environment.");
  }

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email: trimmedEmail,
    password,
  });
  if (error) {
    throw new Error(error.message || "Invalid email or password.");
  }
  const user = userFromSupabaseSession(data.session);
  if (!user) {
    throw new Error("Unable to start a session.");
  }
  notify(user);
  return user;
}

export async function signOut(): Promise<void> {
  if (currentConfig?.testAuthEnabled) {
    window.localStorage.removeItem(TEST_SESSION_KEY);
    notify(null);
    return;
  }
  if (supabaseClient) {
    await supabaseClient.auth.signOut();
  }
  window.localStorage.removeItem(TEST_SESSION_KEY);
  notify(null);
}

export function clearSession(): void {
  window.localStorage.removeItem(TEST_SESSION_KEY);
  notify(null);
}

export function resetAuthForTests(): void {
  configPromise = null;
  supabaseClient = null;
  currentConfig = null;
  currentUser = null;
  listeners.clear();
}
