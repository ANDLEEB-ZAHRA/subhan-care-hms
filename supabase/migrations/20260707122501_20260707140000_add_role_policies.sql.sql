-- Doctor policies - can read their own appointments and related data
DROP POLICY IF EXISTS "doctor_own_appointments" ON appointments;
CREATE POLICY "doctor_own_appointments" ON appointments
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM doctors d
      JOIN profiles p ON d.profile_id = p.id
      WHERE d.id = appointments.doctor_id
      AND p.id = auth.uid()
    )
  );

-- Doctor can read patients they have appointments with
DROP POLICY IF EXISTS "doctor_patients" ON patients;
CREATE POLICY "doctor_patients" ON patients
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      JOIN profiles p ON d.profile_id = p.id
      WHERE a.patient_id = patients.id
      AND p.id = auth.uid()
    )
    OR get_user_role() IN ('admin', 'receptionist', 'billing_staff')
  );

-- Doctor prescriptions policies
DROP POLICY IF EXISTS "doctor_prescriptions" ON prescriptions;
CREATE POLICY "doctor_prescriptions" ON prescriptions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM doctors d
      JOIN profiles p ON d.profile_id = p.id
      WHERE d.id = prescriptions.doctor_id
      AND p.id = auth.uid()
    )
    OR get_user_role() IN ('admin', 'pharmacist')
  );

-- Pharmacist can read all prescriptions
DROP POLICY IF EXISTS "pharmacist_prescriptions" ON prescriptions;
CREATE POLICY "pharmacist_prescriptions" ON prescriptions
  FOR SELECT TO authenticated
  USING (get_user_role() = 'pharmacist');

-- Pharmacist can update prescriptions for dispensing
DROP POLICY IF EXISTS "pharmacist_update_prescriptions" ON prescriptions;
CREATE POLICY "pharmacist_update_prescriptions" ON prescriptions
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'pharmacist')
  WITH CHECK (get_user_role() = 'pharmacist');

-- Receptionist can read all appointments
DROP POLICY IF EXISTS "receptionist_appointments" ON appointments;
CREATE POLICY "receptionist_appointments" ON appointments
  FOR SELECT TO authenticated
  USING (get_user_role() = 'receptionist');

-- Receptionist can insert appointments
DROP POLICY IF EXISTS "receptionist_insert_appointments" ON appointments;
CREATE POLICY "receptionist_insert_appointments" ON appointments
  FOR INSERT TO authenticated
  WITH CHECK (get_user_role() = 'receptionist');

-- Receptionist can update appointments
DROP POLICY IF EXISTS "receptionist_update_appointments" ON appointments;
CREATE POLICY "receptionist_update_appointments" ON appointments
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'receptionist');

-- Receptionist can read all patients
DROP POLICY IF EXISTS "receptionist_patients" ON patients;
CREATE POLICY "receptionist_patients" ON patients
  FOR SELECT TO authenticated
  USING (get_user_role() = 'receptionist');

-- Receptionist can insert patients
DROP POLICY IF EXISTS "receptionist_insert_patients" ON patients;
CREATE POLICY "receptionist_insert_patients" ON patients
  FOR INSERT TO authenticated
  WITH CHECK (get_user_role() = 'receptionist');

-- Receptionist can update patients
DROP POLICY IF EXISTS "receptionist_update_patients" ON patients;
CREATE POLICY "receptionist_update_patients" ON patients
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'receptionist');

-- Billing staff can read all invoices
DROP POLICY IF EXISTS "billing_invoices" ON invoices;
CREATE POLICY "billing_invoices" ON invoices
  FOR SELECT TO authenticated
  USING (get_user_role() = 'billing_staff');

-- Billing staff can insert invoices
DROP POLICY IF EXISTS "billing_insert_invoices" ON invoices;
CREATE POLICY "billing_insert_invoices" ON invoices
  FOR INSERT TO authenticated
  WITH CHECK (get_user_role() IN ('billing_staff', 'receptionist'));

-- Billing staff can update invoices
DROP POLICY IF EXISTS "billing_update_invoices" ON invoices;
CREATE POLICY "billing_update_invoices" ON invoices
  FOR UPDATE TO authenticated
  USING (get_user_role() = 'billing_staff');

-- Allow authenticated users to read doctors (for scheduling)
DROP POLICY IF EXISTS "doctors_select_all" ON doctors;
CREATE POLICY "doctors_select_all" ON doctors
  FOR SELECT TO authenticated
  USING (true);
