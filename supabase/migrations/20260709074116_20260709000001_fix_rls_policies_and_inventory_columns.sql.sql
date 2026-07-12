/*
# Fix RLS Policies and Add Missing Inventory Columns

## Problem
1. Patients: Only receptionist has INSERT. Admin cannot insert patients.
2. Doctors: NO INSERT policy exists. No one can create doctors.
3. Inventory: Only pharmacist has ALL. Admin only has SELECT - cannot insert/update/delete.
4. Appointments: Only receptionist can INSERT. Admin cannot book.
5. Invoices: Only billing_staff/receptionist can INSERT. Admin cannot.
6. Inventory table missing columns: batch_number, supplier, price_per_unit

## Changes

### 1. Add missing columns to inventory table
- batch_number (text, nullable)
- supplier (text, nullable)  
- price_per_unit (numeric, nullable, default 0)

### 2. Fix RLS policies - add admin full CRUD on all hospital tables
- patients: admin INSERT, UPDATE, DELETE
- doctors: admin INSERT, UPDATE, DELETE; receptionist INSERT
- inventory: admin INSERT, UPDATE, DELETE; pharmacist already has ALL
- appointments: admin INSERT, UPDATE, DELETE; doctor INSERT
- invoices: admin INSERT, UPDATE, DELETE
- prescriptions: admin INSERT, UPDATE, DELETE

### 3. Fix doctor INSERT to also allow receptionist (they register doctors)

## Security
- All new policies use get_user_role() to verify the user is admin
- No policies use USING(true) - all have proper role checks
*/

-- ==================== ADD MISSING INVENTORY COLUMNS ====================
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS batch_number text;
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS supplier text;
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS price_per_unit numeric DEFAULT 0;

-- ==================== PATIENTS: Add admin INSERT/UPDATE/DELETE ====================
DROP POLICY IF EXISTS "admin_insert_patients" ON patients;
CREATE POLICY "admin_insert_patients" ON patients FOR INSERT
  TO authenticated WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_update_patients" ON patients;
CREATE POLICY "admin_update_patients" ON patients FOR UPDATE
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_delete_patients" ON patients;
CREATE POLICY "admin_delete_patients" ON patients FOR DELETE
  TO authenticated USING (get_user_role() = 'admin');

-- ==================== DOCTORS: Add INSERT/UPDATE/DELETE for admin and receptionist ====================
DROP POLICY IF EXISTS "admin_insert_doctors" ON doctors;
CREATE POLICY "admin_insert_doctors" ON doctors FOR INSERT
  TO authenticated WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_update_doctors" ON doctors;
CREATE POLICY "admin_update_doctors" ON doctors FOR UPDATE
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_delete_doctors" ON doctors;
CREATE POLICY "admin_delete_doctors" ON doctors FOR DELETE
  TO authenticated USING (get_user_role() = 'admin');

DROP POLICY IF EXISTS "receptionist_insert_doctors" ON doctors;
CREATE POLICY "receptionist_insert_doctors" ON doctors FOR INSERT
  TO authenticated WITH CHECK (get_user_role() = 'receptionist');

-- ==================== INVENTORY: Add admin INSERT/UPDATE/DELETE ====================
DROP POLICY IF EXISTS "admin_insert_inventory" ON inventory;
CREATE POLICY "admin_insert_inventory" ON inventory FOR INSERT
  TO authenticated WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_update_inventory" ON inventory;
CREATE POLICY "admin_update_inventory" ON inventory FOR UPDATE
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_delete_inventory" ON inventory;
CREATE POLICY "admin_delete_inventory" ON inventory FOR DELETE
  TO authenticated USING (get_user_role() = 'admin');

-- Also add pharmacist INSERT/UPDATE/DELETE (they only had ALL which covers it, but be explicit)
-- The existing pharmacist_inventory_all policy with cmd=ALL already covers this

-- ==================== APPOINTMENTS: Add admin INSERT/UPDATE/DELETE and doctor INSERT ====================
DROP POLICY IF EXISTS "admin_insert_appointments" ON appointments;
CREATE POLICY "admin_insert_appointments" ON appointments FOR INSERT
  TO authenticated WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_update_appointments" ON appointments;
CREATE POLICY "admin_update_appointments" ON appointments FOR UPDATE
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_delete_appointments" ON appointments;
CREATE POLICY "admin_delete_appointments" ON appointments FOR DELETE
  TO authenticated USING (get_user_role() = 'admin');

-- Allow doctors to create appointments
DROP POLICY IF EXISTS "doctor_insert_appointments" ON appointments;
CREATE POLICY "doctor_insert_appointments" ON appointments FOR INSERT
  TO authenticated WITH CHECK (get_user_role() = 'doctor');

-- ==================== INVOICES: Add admin INSERT/UPDATE/DELETE ====================
DROP POLICY IF EXISTS "admin_insert_invoices" ON invoices;
CREATE POLICY "admin_insert_invoices" ON invoices FOR INSERT
  TO authenticated WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_update_invoices" ON invoices;
CREATE POLICY "admin_update_invoices" ON invoices FOR UPDATE
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_delete_invoices" ON invoices;
CREATE POLICY "admin_delete_invoices" ON invoices FOR DELETE
  TO authenticated USING (get_user_role() = 'admin');

-- ==================== PRESCRIPTIONS: Add admin INSERT/UPDATE/DELETE ====================
DROP POLICY IF EXISTS "admin_insert_prescriptions" ON prescriptions;
CREATE POLICY "admin_insert_prescriptions" ON prescriptions FOR INSERT
  TO authenticated WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_update_prescriptions" ON prescriptions;
CREATE POLICY "admin_update_prescriptions" ON prescriptions FOR UPDATE
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

DROP POLICY IF EXISTS "admin_delete_prescriptions" ON prescriptions;
CREATE POLICY "admin_delete_prescriptions" ON prescriptions FOR DELETE
  TO authenticated USING (get_user_role() = 'admin');

-- ==================== NOTIFICATIONS: Add admin DELETE ====================
DROP POLICY IF EXISTS "admin_delete_notifications" ON notifications;
CREATE POLICY "admin_delete_notifications" ON notifications FOR DELETE
  TO authenticated USING (get_user_role() = 'admin');