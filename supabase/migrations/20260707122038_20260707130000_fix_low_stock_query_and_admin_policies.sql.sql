-- Fix low stock query with a proper SQL function
CREATE OR REPLACE FUNCTION get_low_stock_items()
RETURNS TABLE (
  id uuid,
  name text,
  quantity integer,
  reorder_level integer,
  unit text,
  type text,
  category text,
  sku text,
  expiry_date date
)
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    i.id,
    i.name,
    i.quantity,
    i.reorder_level,
    i.unit,
    i.type::text,
    i.category,
    i.sku,
    i.expiry_date
  FROM inventory i
  WHERE i.is_active = true
    AND i.quantity <= i.reorder_level
  ORDER BY i.quantity ASC;
$$;

-- Fix low stock count function  
CREATE OR REPLACE FUNCTION get_low_stock_count()
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT COUNT(*)::bigint FROM inventory 
  WHERE is_active = true AND quantity <= reorder_level;
$$;

-- Add admin policy for profiles (allow admins to read all profiles)
DROP POLICY IF EXISTS "admin_profiles_all" ON profiles;
CREATE POLICY "admin_profiles_all" ON profiles
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin');

-- Add admin policy for doctors (allow admins to read all doctors)
DROP POLICY IF EXISTS "admin_doctors_all" ON doctors;
CREATE POLICY "admin_doctors_all" ON doctors
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin');

-- Add admin policy for patients (allow admins to read all patients)
DROP POLICY IF EXISTS "admin_patients_all" ON patients;
CREATE POLICY "admin_patients_all" ON patients
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin');

-- Add admin policy for appointments
DROP POLICY IF EXISTS "admin_appointments_all" ON appointments;
CREATE POLICY "admin_appointments_all" ON appointments
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin');

-- Add admin policy for prescriptions
DROP POLICY IF EXISTS "admin_prescriptions_all" ON prescriptions;
CREATE POLICY "admin_prescriptions_all" ON prescriptions
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin');

-- Add admin policy for invoices
DROP POLICY IF EXISTS "admin_invoices_all" ON invoices;
CREATE POLICY "admin_invoices_all" ON invoices
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin');

-- Add admin policy for inventory
DROP POLICY IF EXISTS "admin_inventory_all" ON inventory;
CREATE POLICY "admin_inventory_all" ON inventory
  FOR SELECT TO authenticated
  USING (get_user_role() = 'admin');

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_low_stock_items() TO authenticated;
GRANT EXECUTE ON FUNCTION get_low_stock_count() TO authenticated;
