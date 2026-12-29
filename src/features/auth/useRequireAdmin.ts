import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";


/**
 * Gate a route that requires an admin user.
 * Redirects signed-out users to /auth and non-admins to /.
 * Accepts both "admin" and "super_admin" roles.
 */
export function useRequireAdmin() {
  const { user, loading } = useAuth();
  const userId = user?.id ?? null;

  const navigate = useNavigate();
  const [roleLoading, setRoleLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    const verifyAdmin = async () => {
      if (loading) {
        return;
      }

      if (!userId) {
        if (active) {
          setIsAdmin(false);
          setRoleLoading(false);
          navigate("/auth", { replace: true });
        }
        return;
      }

      if (active) {
        setRoleLoading(true);
      }

      try {
        // Check for admin OR super_admin role
        const { data, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", userId)
          .in("role", ["admin", "super_admin"])
          .limit(1);

        if (error) throw error;

        const hasRole = data && data.length > 0;

        if (!active) {
          return;
        }

        if (hasRole) {
          setIsAdmin(true);
          setRoleLoading(false);
        } else {
          setIsAdmin(false);
          setRoleLoading(false);
          navigate("/", { replace: true });
        }
      } catch (error) {
        console.error("Supabase error:", JSON.stringify(error));
        if (active) {
          setIsAdmin(false);
          setRoleLoading(false);
          navigate("/", { replace: true });
        }
      }
    };

    void verifyAdmin();

    return () => {
      active = false;
    };
  }, [userId, loading, navigate]);

  return { ready: !!userId && isAdmin, loading: loading || roleLoading };
}
