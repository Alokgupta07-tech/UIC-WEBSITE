-- ============================================================
-- STEP 2: Super Admin Protection (triggers + seed)
-- Run this AFTER step 1 has been committed.
-- ============================================================

-- 1. Trigger on user_roles: prevent DELETE or role change for super admin
CREATE OR REPLACE FUNCTION public.protect_super_admin_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF OLD.role = 'super_admin' THEN
    IF TG_OP = 'DELETE' OR NEW.role IS DISTINCT FROM OLD.role OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Super Admin account cannot be modified or removed.';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

-- Drop existing trigger if any, then create
DROP TRIGGER IF EXISTS trg_protect_super_admin_role ON public.user_roles;

CREATE TRIGGER trg_protect_super_admin_role
  BEFORE DELETE OR UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_super_admin_role();


-- 2. Trigger on profiles: prevent DELETE or email change for super admin
CREATE OR REPLACE FUNCTION public.protect_super_admin_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Block DELETE of super admin profile
  IF TG_OP = 'DELETE' AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=OLD.user_id AND role='super_admin') THEN
    RAISE EXCEPTION 'Super Admin profile cannot be deleted.';
  END IF;

  -- Block changing the super admin's email
  IF TG_OP = 'UPDATE'
     AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=OLD.user_id AND role='super_admin')
     AND NEW.email IS DISTINCT FROM OLD.email THEN
    RAISE EXCEPTION 'Super Admin email cannot be changed.';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_super_admin_profile ON public.profiles;

CREATE TRIGGER trg_protect_super_admin_profile
  BEFORE DELETE OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_super_admin_profile();


-- Assign the initial super_admin role from the trusted SQL console after verifying the owner UUID.
