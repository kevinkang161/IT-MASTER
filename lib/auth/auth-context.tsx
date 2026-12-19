"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Profile, UserRole } from "@/types/database";
import { MOCK_PROFILE } from "@/lib/mock-data";
import { createClient } from "@/lib/supabase/client";

// List of verified System Administrator emails (strictly protected)
export const ADMIN_EMAILS = [
  "thaidoanhoangbh@gmail.com",
];

interface AuthContextType {
  user: Profile | null;
  role: UserRole;
  isLoading: boolean;
  isAdmin: boolean;
  isDemo: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  loginDemo: () => void;
  register: (fullName: string, email: string, gradeLevel: 10 | 11 | 12, password?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  addXp: (amount: number, reason: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = "it_master_user_profile";
const DEMO_SESSION_KEY = "it_master_demo_active";
const DEMO_EXPLICIT_KEY = "it_master_demo_explicit";

function isDemoMarkerActive(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return (
      sessionStorage.getItem(DEMO_SESSION_KEY) === "true" ||
      localStorage.getItem(DEMO_EXPLICIT_KEY) === "true"
    );
  } catch {
    return false;
  }
}

function setDemoMarker(active: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (active) {
      sessionStorage.setItem(DEMO_SESSION_KEY, "true");
      localStorage.setItem(DEMO_EXPLICIT_KEY, "true");
    } else {
      sessionStorage.removeItem(DEMO_SESSION_KEY);
      localStorage.removeItem(DEMO_EXPLICIT_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function initAuth() {
      try {
        // 1. If user explicitly activated Demo / Trial mode, restore immediately without network delay
        if (isDemoMarkerActive()) {
          const savedDemoRaw = localStorage.getItem(LOCAL_STORAGE_KEY);
          if (savedDemoRaw) {
            try {
              const parsedDemo = JSON.parse(savedDemoRaw) as Profile;
              if (
                parsedDemo &&
                (parsedDemo.email === "hocsinh.demo@itmaster.edu.vn" ||
                  parsedDemo.id === "user-demo-01")
              ) {
                setUser(parsedDemo);
                setIsLoading(false);
                return;
              }
            } catch {
              // fallback to fresh MOCK_PROFILE below
            }
          }
          setUser(MOCK_PROFILE);
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_PROFILE));
          setIsLoading(false);
          return;
        }

        // 2. Check active Supabase session (guarded with a 2500ms timeout so paused/offline projects never hang)
        const supabase = createClient();
        if (supabase) {
          const sessionResult = await Promise.race([
            supabase.auth.getSession(),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
          ]);
          const session = sessionResult && "data" in sessionResult ? sessionResult.data.session : null;

          if (session?.user) {
            const cleanEmail = (session.user.email || "").trim().toLowerCase();
            const isEmailAdmin = ADMIN_EMAILS.includes(cleanEmail);

            try {
              const { data: profile, error } = await supabase
                .from("profiles")
                .select("*")
                .eq("id", session.user.id)
                .single();

              if (!error && profile) {
                const finalRole: UserRole = isEmailAdmin ? "admin" : ((profile.role as UserRole) || "student");
                setUser({
                  ...profile,
                  role: finalRole,
                } as Profile);
                setIsLoading(false);
                return;
              }
            } catch {
              // Profiles table not migrated yet, handled below
            }

            const savedRaw = localStorage.getItem(LOCAL_STORAGE_KEY);
            const savedProfile = savedRaw ? JSON.parse(savedRaw) : null;

            const userMeta = session.user.user_metadata || {};
            const finalRole: UserRole = isEmailAdmin || userMeta.role === "admin" ? "admin" : "student";

            const synthesized: Profile = {
              id: session.user.id,
              email: cleanEmail,
              full_name:
                userMeta.full_name ||
                savedProfile?.full_name ||
                cleanEmail.split("@")[0].replace(".", " "),
              avatar_url:
                savedProfile?.avatar_url ||
                `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleanEmail)}`,
              role: finalRole,
              grade_level: userMeta.grade_level || savedProfile?.grade_level || 12,
              xp: savedProfile?.xp || 150,
              level: savedProfile?.level || 1,
              streak_days: savedProfile?.streak_days || 1,
              longest_streak: savedProfile?.longest_streak || 1,
              last_active_date: new Date().toISOString().split("T")[0],
              created_at: session.user.created_at || new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };

            setUser(synthesized);
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(synthesized));
            setIsLoading(false);
            return;
          }
        }

        // 3. Check local storage if previously logged in without active Supabase session
        const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed && parsed.email) {
              // Purge legacy unrequested demo profile so first-time visitors start as Guest
              if (
                parsed.email === "hocsinh.demo@itmaster.edu.vn" ||
                parsed.id === "user-demo-01"
              ) {
                if (!isDemoMarkerActive()) {
                  localStorage.removeItem(LOCAL_STORAGE_KEY);
                  setUser(null);
                  setIsLoading(false);
                  return;
                }
              }

              const isEmailAdmin = ADMIN_EMAILS.includes((parsed.email || "").toLowerCase());
              if (isEmailAdmin) parsed.role = "admin";
              setUser(parsed);
              setIsLoading(false);
              return;
            }
          } catch {
            localStorage.removeItem(LOCAL_STORAGE_KEY);
          }
        }

        setUser(null);
      } catch (err) {
        console.error("Auth init error:", err);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    initAuth();
  }, []);

  const loginDemo = useCallback(() => {
    setDemoMarker(true);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(MOCK_PROFILE));
      } catch {
        // ignore quota errors
      }
    }
    setUser(MOCK_PROFILE);
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password?: string) => {
    setIsLoading(true);
    const cleanEmail = email.trim().toLowerCase();

    try {
      // 1. Demo Student account shortcut
      if (cleanEmail === "hocsinh.demo@itmaster.edu.vn" && (!password || password === "demo123456")) {
        loginDemo();
        return { success: true };
      }

      // 2. Clear any lingering demo session before real login
      setDemoMarker(false);

      // 3. Supabase Authentication
      const supabase = createClient();
      if (supabase && password) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          setIsLoading(false);
          const msg = error.message.toLowerCase();
          if (msg.includes("invalid login credentials")) {
            return {
              success: false,
              error: "Email hoặc mật khẩu không chính xác. Nếu chưa có tài khoản, vui lòng Đăng ký.",
            };
          }
          if (msg.includes("email not confirmed")) {
            return {
              success: false,
              error: "Tài khoản chưa được kích hoạt email. Vui lòng kiểm tra hộp thư hoặc liên hệ hỗ trợ.",
            };
          }
          return { success: false, error: `Lỗi đăng nhập: ${error.message}` };
        }

        if (data?.user) {
          const isEmailAdmin = ADMIN_EMAILS.includes(cleanEmail);

          try {
            const { data: dbProfile } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", data.user.id)
              .single();

            if (dbProfile) {
              const finalRole: UserRole = isEmailAdmin ? "admin" : ((dbProfile.role as UserRole) || "student");
              const verifiedUser: Profile = { ...dbProfile, role: finalRole };
              setUser(verifiedUser);
              localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(verifiedUser));
              setIsLoading(false);
              return { success: true };
            }
          } catch {
            // Profiles table not available, fallback to user metadata
          }

          const userMeta = data.user.user_metadata || {};
          const finalRole: UserRole = isEmailAdmin || userMeta.role === "admin" ? "admin" : "student";

          const userProfile: Profile = {
            id: data.user.id,
            email: cleanEmail,
            full_name: userMeta.full_name || cleanEmail.split("@")[0].replace(".", " "),
            avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleanEmail)}`,
            role: finalRole,
            grade_level: userMeta.grade_level || 12,
            xp: 150,
            level: 1,
            streak_days: 1,
            longest_streak: 1,
            last_active_date: new Date().toISOString().split("T")[0],
            created_at: data.user.created_at || new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };

          setUser(userProfile);
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(userProfile));
          setIsLoading(false);
          return { success: true };
        }
      }

      setIsLoading(false);
      return { success: false, error: "Không thể kết nối máy chủ xác thực. Vui lòng thử lại." };
    } catch (e: unknown) {
      setIsLoading(false);
      console.error("Login exception:", e);
      const message = e instanceof Error ? e.message : "Đã xảy ra lỗi không mong muốn khi đăng nhập.";
      return { success: false, error: message };
    }
  }, [loginDemo]);

  const register = useCallback(async (
    fullName: string,
    email: string,
    gradeLevel: 10 | 11 | 12,
    password?: string
  ) => {
    setIsLoading(true);
    const cleanEmail = email.trim().toLowerCase();

    try {
      setDemoMarker(false);

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: cleanEmail,
          gradeLevel,
          password: password || "123456",
        }),
      });

      const resData = await res.json();

      if (!res.ok) {
        setIsLoading(false);
        return { success: false, error: resData.error || "Đăng ký không thành công." };
      }

      if (password) {
        const loginRes = await login(cleanEmail, password);
        if (loginRes.success) {
          setIsLoading(false);
          return { success: true };
        }
      }

      const isEmailAdmin = ADMIN_EMAILS.includes(cleanEmail);
      const newUser: Profile = {
        id: resData.user?.id || "user-" + Date.now(),
        email: cleanEmail,
        full_name: fullName.trim(),
        avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(fullName)}`,
        role: isEmailAdmin ? "admin" : "student",
        grade_level: gradeLevel,
        xp: 100,
        level: 1,
        streak_days: 1,
        longest_streak: 1,
        last_active_date: new Date().toISOString().split("T")[0],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setUser(newUser);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newUser));
      setIsLoading(false);
      return { success: true };
    } catch (e: unknown) {
      setIsLoading(false);
      const message = e instanceof Error ? e.message : "Đã xảy ra lỗi đăng ký tài khoản.";
      return { success: false, error: message };
    }
  }, [login]);

  const logout = useCallback(async () => {
    const wasDemo = isDemoMarkerActive();
    setDemoMarker(false);
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    setUser(null);
    setIsLoading(false);

    if (!wasDemo) {
      const supabase = createClient();
      if (supabase) {
        try {
          await Promise.race([
            supabase.auth.signOut(),
            new Promise((resolve) => setTimeout(resolve, 1500)),
          ]);
        } catch {
          // ignore network errors during signOut
        }
      }
    }
  }, []);

  const updateProfile = useCallback(async (updates: Partial<Profile>) => {
    if (!user) return;
    const isEmailAdmin = ADMIN_EMAILS.includes(user.email.toLowerCase());
    const safeRole: UserRole = isEmailAdmin
      ? "admin"
      : updates.role && updates.role !== "admin"
      ? updates.role
      : user.role;

    const updated = {
      ...user,
      ...updates,
      role: safeRole,
      updated_at: new Date().toISOString(),
    };
    setUser(updated);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

    const supabase = createClient();
    if (supabase && !isDemoMarkerActive()) {
      try {
        const safeUpdates = { ...updates, role: safeRole };
        await supabase.from("profiles").update(safeUpdates).eq("id", user.id);
      } catch {
        // ignore
      }
    }
  }, [user]);

  const addXp = useCallback((amount: number, _reason: string) => {
    if (!user) return;
    const newXp = (user.xp || 0) + amount;
    let level = 1;
    let accumulated = 0;
    let nextThreshold = 150;
    while (newXp >= accumulated + nextThreshold) {
      accumulated += nextThreshold;
      level += 1;
      nextThreshold = level * 150;
    }

    const updated = {
      ...user,
      xp: newXp,
      level,
    };
    setUser(updated);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));

    const supabase = createClient();
    if (
      supabase &&
      user.id &&
      !user.id.startsWith("user-demo") &&
      !user.id.startsWith("usr-admin-demo")
    ) {
      try {
        supabase
          .from("profiles")
          .update({ xp: newXp, level, updated_at: new Date().toISOString() })
          .eq("id", user.id)
          .then(() => {});
        supabase.auth.updateUser({ data: { xp: newXp, level } }).catch(() => {});
      } catch {
        // ignore
      }
    }
  }, [user]);

  const role: UserRole = user?.role || "student";
  const isAdmin = user ? ADMIN_EMAILS.includes(user.email.toLowerCase()) || role === "admin" : false;

  const isDemo = Boolean(
    user &&
      (user.email === "hocsinh.demo@itmaster.edu.vn" ||
        user.id === "user-demo-01")
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isLoading,
        isAdmin,
        isDemo,
        login,
        loginDemo,
        register,
        logout,
        updateProfile,
        addXp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
