/*
# Create Hospital Management System Tables

This migration creates the core tables for the Hospital Management System:
- patients: Patient records (managed by hospital staff, NOT system users)
- doctors: Doctor profiles with specializations and availability
- appointments: Patient appointment booking and scheduling
- prescriptions: Medical prescriptions for patients
- invoices: Billing and payment records
- inventory: Medication and medical supply tracking

## 1. New Tables

### patients
- `id` (uuid, primary key)
- `mrn` (text, unique) - Medical Record Number auto-generated
- `full_name` (text, not null)
- `cnic` (text, unique) - Pakistani national ID format
- `phone` (text)
- `email` (text, nullable)
- `date_of_birth` (date)
- `gender` (text) - 'male', 'female', 'other'
- `blood_group` (text, nullable) - A+, A-, B+, B-, AB+, AB-, O+, O-
- `address` (text)
- `emergency_contact` (text)
- `allergies` (text[]) - Array of known allergies
- `medical_history` (text) - Text summary of prior conditions
- `is_active` (boolean, default true) - Soft delete flag
- `created_by` (uuid, references profiles) - Staff who registered
- `created_at`, `updated_at` (timestamps)

### doctors
- `id` (uuid, primary key)
- `profile_id` (uuid, references profiles) - Links to auth user
- `specialization` (text, not null)
- `qualifications` (text[]) - Array of degrees/certifications
- `license_number` (text, unique, not null)
- `consultation_fee` (decimal)
- `is_available` (boolean, default true)
- `availability` (jsonb) - Weekly schedule
- `created_at`, `updated_at` (timestamps)

### appointments
- `id` (uuid, primary key)
- `patient_id` (uuid, references patients)
- `doctor_id` (uuid, references doctors)
- `appointment_date` (date, not null)
- `start_time` (time, not null)
- `end_time` (time, not null)
- `status` (text) - 'scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'
- `type` (text) - 'consultation', 'follow_up', 'emergency'
- `notes` (text)
- `created_by` (uuid, references profiles) - Staff who booked
- `created_at`, `updated_at` (timestamps)

### prescriptions
- `id` (uuid, primary key)
- `patient_id` (uuid, references patients)
- `doctor_id` (uuid, references doctors)
- `appointment_id` (uuid, references appointments, nullable)
- `medications` (jsonb) - Array of medication objects
- `diagnosis` (text)
- `notes` (text)
- `is_dispensed` (boolean, default false)
- `dispensed_by` (uuid, references profiles, nullable)
- `dispensed_at` (timestamptz, nullable)
- `created_at`, `updated_at` (timestamps)

### invoices
- `id` (uuid, primary key)
- `invoice_number` (text, unique)
- `patient_id` (uuid, references patients)
- `appointment_id` (uuid, references appointments, nullable)
- `consultation_fee` (decimal)
- `medication_charges` (decimal)
- `other_charges` (decimal)
- `total_amount` (decimal)
- `discount` (decimal, default 0)
- `tax` (decimal, default 0)
- `grand_total` (decimal)
- `paid_amount` (decimal, default 0)
- `payment_status` (text) - 'pending', 'partial', 'paid', 'refunded'
- `payment_method` (text, nullable) - 'cash', 'card', 'insurance', 'bank_transfer'
- `notes` (text)
- `created_by` (uuid, references profiles)
- `created_at`, `updated_at` (timestamps)

### inventory
- `id` (uuid, primary key)
- `name` (text, not null)
- `type` (text) - 'medication', 'supply', 'equipment'
- `category` (text)
- `sku` (text, unique)
- `quantity` (integer, default 0)
- `unit` (text) - 'tablet', 'bottle', 'piece', 'box', etc.
- `reorder_level` (integer, default 10)
- `unit_price` (decimal)
- `expiry_date` (date, nullable)
- `manufacturer` (text)
- `location` (text) - Storage location
- `is_active` (boolean, default true)
- `created_at`, `updated_at` (timestamps)

## 2. Security
- Enable RLS on all tables
- Admin: Full access to all tables
- Doctor: Read own patients, update appointments, create prescriptions
- Receptionist: Full CRUD on patients and appointments, read doctors
- Pharmacist: Full CRUD on inventory, update prescriptions for dispensing
- Billing Staff: Full CRUD on invoices, read patients

## 3. Indexes
- Index on foreign keys for performance
- Index on status columns for filtering
- Index on date columns for range queries
*/

-- Helper function to generate MRN
CREATE OR REPLACE FUNCTION generate_mrn()
RETURNS text AS $$
DECLARE
  prefix text := 'MRN';
  seq_num integer;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(mrn FROM 4 FOR 6) AS integer)), 0) + 1
  INTO seq_num
  FROM patients;
  
  RETURN prefix || LPAD(seq_num::text, 6, '0');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to generate invoice number
CREATE OR REPLACE FUNCTION generate_invoice_number()
RETURNS text AS $$
DECLARE
  prefix text := 'INV';
  year text := TO_CHAR(CURRENT_DATE, 'YYYY');
  seq_num integer;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM 9) AS integer)), 0) + 1
  INTO seq_num
  FROM invoices
  WHERE invoice_number LIKE prefix || year || '%';
  
  RETURN prefix || year || LPAD(seq_num::text, 5, '0');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create patients table
CREATE TABLE IF NOT EXISTS patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mrn text UNIQUE DEFAULT generate_mrn(),
  full_name text NOT NULL,
  cnic text UNIQUE,
  phone text,
  email text,
  date_of_birth date,
  gender text CHECK (gender IN ('male', 'female', 'other')),
  blood_group text CHECK (blood_group IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', NULL)),
  address text,
  emergency_contact text,
  allergies text[] DEFAULT '{}',
  medical_history text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create doctors table
CREATE TABLE IF NOT EXISTS doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES profiles(id) ON DELETE SET NULL,
  specialization text NOT NULL,
  qualifications text[] DEFAULT '{}',
  license_number text UNIQUE NOT NULL,
  consultation_fee decimal(10,2) DEFAULT 0,
  is_available boolean NOT NULL DEFAULT true,
  availability jsonb DEFAULT '{"monday": [], "tuesday": [], "wednesday": [], "thursday": [], "friday": [], "saturday": [], "sunday": []}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  appointment_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show')),
  type text NOT NULL DEFAULT 'consultation' CHECK (type IN ('consultation', 'follow_up', 'emergency')),
  notes text,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_time_range CHECK (end_time > start_time)
);

-- Create prescriptions table
CREATE TABLE IF NOT EXISTS prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  appointment_id uuid REFERENCES appointments(id) ON DELETE SET NULL,
  medications jsonb NOT NULL DEFAULT '[]'::jsonb,
  diagnosis text,
  notes text,
  is_dispensed boolean NOT NULL DEFAULT false,
  dispensed_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  dispensed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create invoices table
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text UNIQUE DEFAULT generate_invoice_number(),
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  appointment_id uuid REFERENCES appointments(id) ON DELETE SET NULL,
  consultation_fee decimal(10,2) DEFAULT 0,
  medication_charges decimal(10,2) DEFAULT 0,
  other_charges decimal(10,2) DEFAULT 0,
  total_amount decimal(10,2) DEFAULT 0,
  discount decimal(10,2) DEFAULT 0,
  tax decimal(10,2) DEFAULT 0,
  grand_total decimal(10,2) DEFAULT 0,
  paid_amount decimal(10,2) DEFAULT 0,
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'partial', 'paid', 'refunded')),
  payment_method text CHECK (payment_method IN ('cash', 'card', 'insurance', 'bank_transfer', NULL)),
  payment_reference text,
  notes text,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create inventory table
CREATE TABLE IF NOT EXISTS inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('medication', 'supply', 'equipment')),
  category text,
  sku text UNIQUE,
  quantity integer DEFAULT 0,
  unit text DEFAULT 'piece',
  reorder_level integer DEFAULT 10,
  unit_price decimal(10,2) DEFAULT 0,
  expiry_date date,
  manufacturer text,
  location text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

-- Helper function to check user role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text AS $$
DECLARE
  user_role text;
BEGIN
  SELECT role INTO user_role FROM profiles WHERE id = auth.uid();
  RETURN COALESCE(user_role, 'receptionist');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- PATIENTS POLICIES
-- Admin: Full access
DROP POLICY IF EXISTS "admin_patients_all" ON patients;
CREATE POLICY "admin_patients_all" ON patients FOR ALL
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Doctor: Read all patients (for appointments)
DROP POLICY IF EXISTS "doctor_patients_select" ON patients;
CREATE POLICY "doctor_patients_select" ON patients FOR SELECT
  TO authenticated USING (get_user_role() = 'doctor' AND is_active = true);

-- Receptionist: Full CRUD on patients
DROP POLICY IF EXISTS "receptionist_patients_all" ON patients;
CREATE POLICY "receptionist_patients_all" ON patients FOR ALL
  TO authenticated USING (get_user_role() = 'receptionist')
  WITH CHECK (get_user_role() = 'receptionist');

-- Pharmacist: Read patients for dispensing
DROP POLICY IF EXISTS "pharmacist_patients_select" ON patients;
CREATE POLICY "pharmacist_patients_select" ON patients FOR SELECT
  TO authenticated USING (get_user_role() = 'pharmacist' AND is_active = true);

-- Billing Staff: Read patients for invoicing
DROP POLICY IF EXISTS "billing_patients_select" ON patients;
CREATE POLICY "billing_patients_select" ON patients FOR SELECT
  TO authenticated USING (get_user_role() = 'billing_staff' AND is_active = true);

-- DOCTORS POLICIES
-- Admin: Full access
DROP POLICY IF EXISTS "admin_doctors_all" ON doctors;
CREATE POLICY "admin_doctors_all" ON doctors FOR ALL
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Doctor: Read all doctors (to see colleagues)
DROP POLICY IF EXISTS "doctor_doctors_select" ON doctors;
CREATE POLICY "doctor_doctors_select" ON doctors FOR SELECT
  TO authenticated USING (get_user_role() = 'doctor');

-- Doctor: Update own profile
DROP POLICY IF EXISTS "doctor_self_update" ON doctors;
CREATE POLICY "doctor_self_update" ON doctors FOR UPDATE
  TO authenticated USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

-- Receptionist: Read doctors for booking
DROP POLICY IF EXISTS "receptionist_doctors_select" ON doctors;
CREATE POLICY "receptionist_doctors_select" ON doctors FOR SELECT
  TO authenticated USING (get_user_role() = 'receptionist' AND is_available = true);

-- Pharmacist: Read doctors for prescriptions
DROP POLICY IF EXISTS "pharmacist_doctors_select" ON doctors;
CREATE POLICY "pharmacist_doctors_select" ON doctors FOR SELECT
  TO authenticated USING (get_user_role() = 'pharmacist');

-- Billing Staff: Read doctors for invoices
DROP POLICY IF EXISTS "billing_doctors_select" ON doctors;
CREATE POLICY "billing_doctors_select" ON doctors FOR SELECT
  TO authenticated USING (get_user_role() = 'billing_staff');

-- APPOINTMENTS POLICIES
-- Admin: Full access
DROP POLICY IF EXISTS "admin_appointments_all" ON appointments;
CREATE POLICY "admin_appointments_all" ON appointments FOR ALL
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Doctor: Read own appointments, update status
DROP POLICY IF EXISTS "doctor_appointments_select" ON appointments;
CREATE POLICY "doctor_appointments_select" ON appointments FOR SELECT
  TO authenticated USING (
    get_user_role() = 'doctor' AND 
    doctor_id IN (SELECT id FROM doctors WHERE profile_id = auth.uid())
  );

DROP POLICY IF EXISTS "doctor_appointments_update" ON appointments;
CREATE POLICY "doctor_appointments_update" ON appointments FOR UPDATE
  TO authenticated USING (
    doctor_id IN (SELECT id FROM doctors WHERE profile_id = auth.uid())
  ) WITH CHECK (
    doctor_id IN (SELECT id FROM doctors WHERE profile_id = auth.uid())
  );

-- Receptionist: Full CRUD on appointments
DROP POLICY IF EXISTS "receptionist_appointments_all" ON appointments;
CREATE POLICY "receptionist_appointments_all" ON appointments FOR ALL
  TO authenticated USING (get_user_role() = 'receptionist')
  WITH CHECK (get_user_role() = 'receptionist');

-- Billing Staff: Read appointments for invoicing
DROP POLICY IF EXISTS "billing_appointments_select" ON appointments;
CREATE POLICY "billing_appointments_select" ON appointments FOR SELECT
  TO authenticated USING (get_user_role() = 'billing_staff');

-- PRESCRIPTIONS POLICIES
-- Admin: Full access
DROP POLICY IF EXISTS "admin_prescriptions_all" ON prescriptions;
CREATE POLICY "admin_prescriptions_all" ON prescriptions FOR ALL
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Doctor: Create and read prescriptions
DROP POLICY IF EXISTS "doctor_prescriptions_insert" ON prescriptions;
CREATE POLICY "doctor_prescriptions_insert" ON prescriptions FOR INSERT
  TO authenticated WITH CHECK (
    doctor_id IN (SELECT id FROM doctors WHERE profile_id = auth.uid())
  );

DROP POLICY IF EXISTS "doctor_prescriptions_select" ON prescriptions;
CREATE POLICY "doctor_prescriptions_select" ON prescriptions FOR SELECT
  TO authenticated USING (
    doctor_id IN (SELECT id FROM doctors WHERE profile_id = auth.uid())
  );

-- Pharmacist: Read all, update for dispensing
DROP POLICY IF EXISTS "pharmacist_prescriptions_select" ON prescriptions;
CREATE POLICY "pharmacist_prescriptions_select" ON prescriptions FOR SELECT
  TO authenticated USING (get_user_role() = 'pharmacist');

DROP POLICY IF EXISTS "pharmacist_prescriptions_update" ON prescriptions;
CREATE POLICY "pharmacist_prescriptions_update" ON prescriptions FOR UPDATE
  TO authenticated USING (get_user_role() = 'pharmacist')
  WITH CHECK (get_user_role() = 'pharmacist');

-- INVOICES POLICIES
-- Admin: Full access
DROP POLICY IF EXISTS "admin_invoices_all" ON invoices;
CREATE POLICY "admin_invoices_all" ON invoices FOR ALL
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Billing Staff: Full CRUD
DROP POLICY IF EXISTS "billing_invoices_all" ON invoices;
CREATE POLICY "billing_invoices_all" ON invoices FOR ALL
  TO authenticated USING (get_user_role() = 'billing_staff')
  WITH CHECK (get_user_role() = 'billing_staff');

-- Receptionist: Read invoices
DROP POLICY IF EXISTS "receptionist_invoices_select" ON invoices;
CREATE POLICY "receptionist_invoices_select" ON invoices FOR SELECT
  TO authenticated USING (get_user_role() = 'receptionist');

-- INVENTORY POLICIES
-- Admin: Full access
DROP POLICY IF EXISTS "admin_inventory_all" ON inventory;
CREATE POLICY "admin_inventory_all" ON inventory FOR ALL
  TO authenticated USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- Pharmacist: Full CRUD
DROP POLICY IF EXISTS "pharmacist_inventory_all" ON inventory;
CREATE POLICY "pharmacist_inventory_all" ON inventory FOR ALL
  TO authenticated USING (get_user_role() = 'pharmacist')
  WITH CHECK (get_user_role() = 'pharmacist');

-- Doctor: Read inventory
DROP POLICY IF EXISTS "doctor_inventory_select" ON inventory;
CREATE POLICY "doctor_inventory_select" ON inventory FOR SELECT
  TO authenticated USING (get_user_role() = 'doctor' AND is_active = true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patients_mrn ON patients(mrn);
CREATE INDEX IF NOT EXISTS idx_patients_cnic ON patients(cnic);
CREATE INDEX IF NOT EXISTS idx_patients_is_active ON patients(is_active);
CREATE INDEX IF NOT EXISTS idx_patients_created_by ON patients(created_by);

CREATE INDEX IF NOT EXISTS idx_doctors_profile_id ON doctors(profile_id);
CREATE INDEX IF NOT EXISTS idx_doctors_specialization ON doctors(specialization);
CREATE INDEX IF NOT EXISTS idx_doctors_is_available ON doctors(is_available);

CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_id ON appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_created_by ON appointments(created_by);

CREATE INDEX IF NOT EXISTS idx_prescriptions_patient_id ON prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor_id ON prescriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_dispensed ON prescriptions(is_dispensed);

CREATE INDEX IF NOT EXISTS idx_invoices_patient_id ON invoices(patient_id);
CREATE INDEX IF NOT EXISTS idx_invoices_invoice_number ON invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(payment_status);
CREATE INDEX IF NOT EXISTS idx_invoices_created_by ON invoices(created_by);

CREATE INDEX IF NOT EXISTS idx_inventory_type ON inventory(type);
CREATE INDEX IF NOT EXISTS idx_inventory_sku ON inventory(sku);
CREATE INDEX IF NOT EXISTS idx_inventory_is_active ON inventory(is_active);
CREATE INDEX IF NOT EXISTS idx_inventory_expiry ON inventory(expiry_date);

-- Update profiles role constraint to remove 'patient'
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('admin', 'doctor', 'receptionist', 'pharmacist', 'billing_staff'));

-- Update profiles default role
ALTER TABLE profiles ALTER COLUMN role SET DEFAULT 'receptionist';
