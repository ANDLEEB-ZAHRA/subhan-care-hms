-- Fix security issues

-- 1. Fix search_path for handle_new_user function
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, role, full_name, staff_id)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'role', 'patient'),
    COALESCE(new.raw_user_meta_data->>'full_name', ''),
    COALESCE(new.raw_user_meta_data->>'staff_id', NULL)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 2. Revoke execute on handle_new_user from anon and authenticated
-- Trigger functions should only be called by the trigger, not directly
REVOKE EXECUTE ON FUNCTION handle_new_user() FROM anon;
REVOKE EXECUTE ON FUNCTION handle_new_user() FROM authenticated;

-- 3. Revoke execute on rls_auto_enable from anon and authenticated
REVOKE EXECUTE ON FUNCTION rls_auto_enable() FROM anon;
REVOKE EXECUTE ON FUNCTION rls_auto_enable() FROM authenticated;

-- 4. Fix contact_messages INSERT policy with basic validation
DROP POLICY IF EXISTS "anyone_insert_contact_messages" ON contact_messages;
CREATE POLICY "anyone_insert_contact_messages" ON contact_messages FOR INSERT
  TO anon, authenticated 
  WITH CHECK (
    email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
    AND length(full_name) >= 2
    AND length(full_name) <= 100
    AND length(message) >= 10
    AND length(message) <= 5000
  );

-- Add comment documenting the design decision
COMMENT ON POLICY "anyone_insert_contact_messages" ON contact_messages IS 
'Intentionally allows public INSERT for the contact form on the landing page. 
Basic validation ensures valid email format and reasonable message length. 
Rate limiting should be implemented at the application/edge level for production.';

-- 5. Add updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Revoke execute from unauthorized roles
REVOKE EXECUTE ON FUNCTION update_updated_at_column() FROM anon;
REVOKE EXECUTE ON FUNCTION update_updated_at_column() FROM authenticated;

DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();