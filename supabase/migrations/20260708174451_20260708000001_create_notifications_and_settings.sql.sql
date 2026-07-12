/*
# Create notifications and hospital_settings tables

## Purpose
The HMS needs a real notification system (replacing the fake hardcoded notifications in the Navbar)
and a hospital settings table for the Settings module.

## New Tables

### 1. notifications
- `id` (uuid, PK, default gen_random_uuid())
- `user_id` (uuid, FK to profiles.id, nullable — null means broadcast to all staff)
- `title` (text, not null) — short notification title
- `message` (text, not null) — notification body
- `type` (text, not null) — category: patient_registered, doctor_added, appointment_booked, appointment_cancelled, invoice_generated, low_inventory, medicine_expiring, staff_added, system
- `is_read` (boolean, default false)
- `related_id` (uuid, nullable) — ID of the related entity (patient, doctor, appointment, etc.)
- `related_type` (text, nullable) — type of related entity
- `created_at` (timestamptz, default now())

### 2. hospital_settings
- `id` (int, PK, default 1, CHECK = 1) — singleton row
- `hospital_name` (text, default 'Subhan Care Hospital')
- `hospital_tagline` (text, default 'Advanced Hospital Management System')
- `hospital_address` (text, nullable)
- `hospital_phone` (text, nullable)
- `hospital_email` (text, nullable)
- `hospital_website` (text, nullable)
- `logo_url` (text, nullable)
- `currency` (text, default 'PKR')
- `timezone` (text, default 'Asia/Karachi')
- `appointment_slot_duration` (int, default 30) — minutes
- `low_stock_threshold` (int, default 10) — default reorder level
- `expiry_alert_days` (int, default 30) — days before expiry to alert
- `enable_email_notifications` (boolean, default true)
- `enable_sms_notifications` (boolean, default false)
- `theme` (text, default 'light')
- `updated_at` (timestamptz, default now())
- `updated_by` (uuid, FK to profiles.id, nullable)

## Security
- RLS enabled on both tables
- notifications: authenticated users can read their own + broadcast notifications, insert, update read status, delete
- hospital_settings: authenticated users can read and update (admin-only enforced in app)

## Notes
- The notifications table supports both targeted (user_id set) and broadcast (user_id null) notifications
- hospital_settings is a singleton (CHECK constraint ensures only one row)
*/

-- ==================== NOTIFICATIONS TABLE ====================
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'system',
  is_read boolean NOT NULL DEFAULT false,
  related_id uuid,
  related_type text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Authenticated users can read their own notifications + broadcast (user_id IS NULL)
DROP POLICY IF EXISTS "select_notifications" ON notifications;
CREATE POLICY "select_notifications" ON notifications FOR SELECT
  TO authenticated USING (user_id IS NULL OR user_id = auth.uid());

-- Any authenticated staff can insert notifications
DROP POLICY IF EXISTS "insert_notifications" ON notifications;
CREATE POLICY "insert_notifications" ON notifications FOR INSERT
  TO authenticated WITH CHECK (true);

-- Users can update read status of their own notifications
DROP POLICY IF EXISTS "update_notifications" ON notifications;
CREATE POLICY "update_notifications" ON notifications FOR UPDATE
  TO authenticated USING (user_id IS NULL OR user_id = auth.uid())
  WITH CHECK (user_id IS NULL OR user_id = auth.uid());

-- Users can delete their own notifications
DROP POLICY IF EXISTS "delete_notifications" ON notifications;
CREATE POLICY "delete_notifications" ON notifications FOR DELETE
  TO authenticated USING (user_id IS NULL OR user_id = auth.uid());

-- Index for efficient querying
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- ==================== HOSPITAL SETTINGS TABLE ====================
CREATE TABLE IF NOT EXISTS hospital_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  hospital_name text NOT NULL DEFAULT 'Subhan Care Hospital',
  hospital_tagline text NOT NULL DEFAULT 'Advanced Hospital Management System',
  hospital_address text,
  hospital_phone text,
  hospital_email text,
  hospital_website text,
  logo_url text,
  currency text NOT NULL DEFAULT 'PKR',
  timezone text NOT NULL DEFAULT 'Asia/Karachi',
  appointment_slot_duration int NOT NULL DEFAULT 30,
  low_stock_threshold int NOT NULL DEFAULT 10,
  expiry_alert_days int NOT NULL DEFAULT 30,
  enable_email_notifications boolean NOT NULL DEFAULT true,
  enable_sms_notifications boolean NOT NULL DEFAULT false,
  theme text NOT NULL DEFAULT 'light',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES profiles(id) ON DELETE SET NULL
);

ALTER TABLE hospital_settings ENABLE ROW LEVEL SECURITY;

-- All authenticated staff can read settings
DROP POLICY IF EXISTS "select_hospital_settings" ON hospital_settings;
CREATE POLICY "select_hospital_settings" ON hospital_settings FOR SELECT
  TO authenticated USING (true);

-- All authenticated staff can update settings (admin-only enforced in app UI)
DROP POLICY IF EXISTS "update_hospital_settings" ON hospital_settings;
CREATE POLICY "update_hospital_settings" ON hospital_settings FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

-- Allow inserting the singleton row
DROP POLICY IF EXISTS "insert_hospital_settings" ON hospital_settings;
CREATE POLICY "insert_hospital_settings" ON hospital_settings FOR INSERT
  TO authenticated WITH CHECK (true);

-- Insert default settings row if not exists
INSERT INTO hospital_settings (id)
SELECT 1
WHERE NOT EXISTS (SELECT 1 FROM hospital_settings WHERE id = 1);