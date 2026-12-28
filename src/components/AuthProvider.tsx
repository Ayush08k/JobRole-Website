"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/config";
import { clearAppCache } from "@/lib/cache";
import type { Profile, UserRole } from "@/lib/types";

export const DEMO_ACCOUNTS: Record<
  UserRole,
  { email: string; password: string; profile: Profile }
> = {
  seeker: {
    email: "seeker@jobrole.demo",
    password: "seeker123",
    profile: {
      id: "demo-seeker-1",
      role: "seeker",
      full_name: "Ayush Sharma (Demo)",
      email: "seeker@jobrole.demo",
      phone: "+91 98765 43210",
      email_verified: true,
      location: "Bengaluru, India",
      headline: "Full Stack Developer | React, Next.js & TypeScript",
      bio: "Demo Job Seeker account for previewing Jobrole locally.",
      skills: ["React.js", "Next.js", "TypeScript", "Node.js", "SQL"],
      experience_years: 2,
    },
  },
  recruiter: {
    email: "recruiter@jobrole.demo",
    password: "recruiter123",
    profile: {
      id: "demo-recruiter-1",
      role: "recruiter",
      full_name: "Priya Nair (Demo)",
      email: "recruiter@jobrole.demo",
      phone: "+91 98111 22334",
      email_verified: true,
      location: "Noida, Delhi NCR",
      company_name: "FreelanceAyush Tech Labs",
      company_website: "https://freelanceayush.com",
      bio: "Demo Recruiter account for previewing Jobrole hiring dashboards locally.",
    },
  },
};

const DEMO_STORAGE_KEY = "jobrole_demo_role";

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  configured: boolean;
  isDemoSession: boolean;
  refreshProfile: () => Promise<void>;
  demoLogin: (
    email: string,
    password: string,
    selectedRole: UserRole
  ) => { ok: boolean; error?: string; role?: UserRole };
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  configured: false,
  isDemoSession: false,
  refreshProfile: async () => {},
  demoLogin: () => ({ ok: false, error: "Not ready" }),
  signOut: async () => {},
});

function buildDemoUser(role: UserRole): User {
  const acc = DEMO_ACCOUNTS[role];
  return {
    id: acc.profile.id,
    app_metadata: {},
    user_metadata: {
      full_name: acc.profile.full_name,
      role,
      company_name: acc.profile.company_name || "",
    },
    aud: "authenticated",
    created_at: new Date(0).toISOString(),
    email: acc.email,
  } as User;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(
    async (currentUser: User | null) => {
      if (!currentUser || !configured) {
        setProfile(null);
        return;
      }
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", currentUser.id)
          .single();

        if (data) {
          setProfile(data as Profile);
        } else {
          setProfile({
            id: currentUser.id,
            role:
              currentUser.user_metadata?.role === "recruiter"
                ? "recruiter"
                : "seeker",
            full_name: currentUser.user_metadata?.full_name || "",
            email: currentUser.email || "",
            company_name: currentUser.user_metadata?.company_name || "",
          });
        }
      } catch {
        setProfile(null);
      }
    },
    [configured]
  );

  const refreshProfile = useCallback(async () => {
    if (!configured) return;
    const supabase = createClient();
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();
    setUser(currentUser);
    await loadProfile(currentUser);
  }, [configured, loadProfile]);

  useEffect(() => {
    if (!configured) {
      // Restore demo preview session if present
      const savedRole =
        typeof window !== "undefined"
          ? window.localStorage.getItem(DEMO_STORAGE_KEY)
          : null;
      if (savedRole === "seeker" || savedRole === "recruiter") {
        setUser(buildDemoUser(savedRole));
        setProfile(DEMO_ACCOUNTS[savedRole].profile);
        setIsDemoSession(true);
      }
      setLoading(false);
      return;
    }

    const supabase = createClient();
    let mounted = true;

    supabase.auth.getUser().then(async ({ data: { user: currentUser } }) => {
      if (!mounted) return;
      setUser(currentUser);
      await loadProfile(currentUser);
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      await loadProfile(nextUser);
      if (mounted) setLoading(false);
    });

    // Silently refresh JWT cookie once every 24 hours in the background (no re-login needed)
    const LAST_REFRESH_KEY = "jobrole_last_jwt_refresh";
    const lastRefresh =
      typeof window !== "undefined"
        ? Number(window.localStorage.getItem(LAST_REFRESH_KEY) || "0")
        : 0;
    if (Date.now() - lastRefresh > 1000 * 60 * 60 * 24) {
      fetch("/api/auth/refresh", { method: "POST" })
        .then((res) => {
          if (res.ok && typeof window !== "undefined") {
            window.localStorage.setItem(LAST_REFRESH_KEY, String(Date.now()));
          }
        })
        .catch(() => {
          // ignore offline error
        });
    }

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [configured, loadProfile]);

  const demoLogin = useCallback(
    (email: string, password: string, selectedRole: UserRole) => {
      if (configured) {
        return { ok: false, error: "Demo login is disabled when Supabase is connected." };
      }
      const normalized = email.trim().toLowerCase();
      const matchedRole: UserRole | null =
        normalized === DEMO_ACCOUNTS.seeker.email
          ? "seeker"
          : normalized === DEMO_ACCOUNTS.recruiter.email
          ? "recruiter"
          : null;

      if (!matchedRole) {
        return {
          ok: false,
          error:
            "Invalid demo email. Use seeker@jobrole.demo or recruiter@jobrole.demo.",
        };
      }

      if (matchedRole !== selectedRole) {
        return {
          ok: false,
          error:
            selectedRole === "recruiter"
              ? "Not registered as a Recruiter. This email is registered as a Job Seeker — please select Job Seeker to log in."
              : "Not registered as a Job Seeker. This email is registered as a Recruiter — please select Recruiter to log in.",
        };
      }

      if (password !== DEMO_ACCOUNTS[matchedRole].password) {
        return {
          ok: false,
          error: "Incorrect demo password.",
        };
      }

      setUser(buildDemoUser(matchedRole));
      setProfile(DEMO_ACCOUNTS[matchedRole].profile);
      setIsDemoSession(true);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(DEMO_STORAGE_KEY, matchedRole);
      }
      return { ok: true, role: matchedRole };
    },
    [configured]
  );

  const signOut = useCallback(async () => {
    clearAppCache();
    if (!configured) {
      setUser(null);
      setProfile(null);
      setIsDemoSession(false);
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(DEMO_STORAGE_KEY);
      }
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  }, [configured]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        configured,
        isDemoSession,
        refreshProfile,
        demoLogin,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
