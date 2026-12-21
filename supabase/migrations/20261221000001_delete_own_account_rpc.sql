-- Google Play Store compliance: allow authenticated family users to permanently
-- delete their own account, child profiles, and reading progress from inside the app.

CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = v_uid) THEN
    RAISE EXCEPTION 'Akun Admin tidak dapat dihapus melalui aplikasi. Hubungi pengelola Supabase.';
  END IF;

  DELETE FROM public.reading_progress WHERE user_id = v_uid;
  DELETE FROM public.child_profiles WHERE user_id = v_uid;
  DELETE FROM public.parent_accounts WHERE id = v_uid;
  DELETE FROM auth.users WHERE id = v_uid;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_own_account() FROM anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;
