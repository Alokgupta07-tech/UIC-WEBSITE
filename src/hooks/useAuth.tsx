import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  ReactNode,
} from "react";
import { User, Session } from "@supabase/supabase-js";
import {
  connected,
  googleEnabled,
  supabase,
} from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { SITE_URL } from "@/features/seo/seoConfig";

export interface AuthProfile {
  fullName: string | null;
  email: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  roleLoading: boolean;
  profile: AuthProfile | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [roleLoading, setRoleLoading] = useState(true);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const navigate = useNavigate();
  const previousUserId = useRef<string | null>(null);

  const refreshAdminRole = async (userId?: string | null) => {
    if (!userId) {
      setIsAdmin(false);
      setRoleLoading(false);
      return;
    }

    setRoleLoading(true);
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .in("role", ["admin", "super_admin"])
      .limit(1);

    if (error) {
      setIsAdmin(false);
      setRoleLoading(false);
      return;
    }

    setIsAdmin(Boolean(data && data.length > 0));
    setRoleLoading(false);
  };

  useEffect(() => {
    let active = true;
    const userId = user?.id ?? null;
    if (!userId) {
      setProfile(null);
      return;
    }
    supabase
      .from("profiles")
      .select("full_name, email")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        setProfile(
          data
            ? {
                fullName:
                  (data as { full_name?: string | null }).full_name ?? null,
                email: (data as { email?: string | null }).email ?? null,
              }
            : null,
        );
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!connected) {
      setLoading(false);
      setRoleLoading(false);
      return;
    }
    // Listen for auth state changes (handles redirect callback from Google)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const newUserId = session?.user?.id ?? null;

      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      void refreshAdminRole(newUserId);

      // Supabase re-fires SIGNED_IN on tab-focus token refresh for the
      // SAME user, not just on a real new login. Only treat it as a
      // genuine sign-in (and navigate/toast) if the user id actually
      // changed from what we last saw.
      if (event === "SIGNED_IN" && newUserId !== previousUserId.current) {
        toast.success("Welcome to Unstop Igniters Club!");
        navigate("/dashboard");
      }

      previousUserId.current = newUserId;
    });

    // Check existing session — seeds previousUserId BEFORE any subsequent
    // onAuthStateChange events fire, so a real OAuth login (null → id)
    // still triggers the toast+navigate, but an already-logged-in tab
    // switch does not.
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        previousUserId.current = session?.user?.id ?? null;
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
        void refreshAdminRole(session?.user?.id ?? null);
      })
      .catch(() => {
        setLoading(false);
        setRoleLoading(false);
        toast.error("Please sign in again.");
      });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const signInWithGoogle = async () => {
    if (!googleEnabled) {
      navigate("/auth");
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${SITE_URL}/dashboard`,
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
      },
    });

    if (error) {
      const message = error.message.toLowerCase();
      if (
        message.includes("provider is not enabled") ||
        message.includes("unsupported provider")
      ) {
        toast.error("Sign-in is temporarily unavailable.");
      } else {
        toast.error("Failed to sign in with Google. Please try again.");
      }
      console.error("Google sign-in error:", error);
    }
    // On success, Supabase redirects to Google then back to the app.
    // The onAuthStateChange listener above handles the rest.
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setIsAdmin(false);
      setRoleLoading(false);
      toast.success("Signed out successfully.");
      navigate("/");
    } catch {
      toast.error("Failed to sign out.");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAdmin,
        roleLoading,
        profile,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
