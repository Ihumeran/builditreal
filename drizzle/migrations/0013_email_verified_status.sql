-- Follow-up to 0012 (m0012_clerk_auth_v3): broaden the email-verification
-- gate so the Clerk JWT template can supply the primary email's
-- verification status string ('verified') in addition to boolean-ish
-- values. Still fail-closed for anything else (absent/unverified).
-- Applied to Mmaaz as migration m0013_app_email_verified_status.

CREATE OR REPLACE FUNCTION public.app_email_verified()
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN auth.jwt() ->> 'email_verified' IN ('true', 't', '1', 'verified') THEN true ELSE false END
$$;
REVOKE ALL ON FUNCTION public.app_email_verified() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_email_verified() TO authenticated, service_role;
