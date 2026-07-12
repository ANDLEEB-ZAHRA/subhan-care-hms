export type UserRole =
  | 'admin'
  | 'doctor'
  | 'receptionist'
  | 'pharmacist'
  | 'billing_staff';

export interface UserProfile {
  id: string;
  role: UserRole;
  full_name: string | null;
  staff_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthUser {
  id: string;
  email: string | null;
  profile: UserProfile | null;
}

export type PortalType = 'staff';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

export interface NavItem {
  label: string;
  path: string;
  icon: string;
  roles: UserRole[];
}

// Gender type
export type Gender = 'male' | 'female' | 'other';

// Blood group type
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

// Patient type
export interface Patient {
  id: string;
  mrn: string;
  full_name: string;
  cnic: string | null;
  phone: string | null;
  email: string | null;
  date_of_birth: string | null;
  gender: Gender | null;
  blood_group: BloodGroup | null;
  address: string | null;
  emergency_contact: string | null;
  allergies: string[];
  medical_history: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// Doctor type
export interface Doctor {
  id: string;
  profile_id: string | null;
  specialization: string;
  qualifications: string[];
  license_number: string;
  consultation_fee: number;
  is_available: boolean;
  availability: DoctorAvailability;
  created_at: string;
  updated_at: string;
  // Joined data
  full_name?: string | null;
  staff_id?: string | null;
}

export interface DoctorAvailability {
  monday: TimeSlot[];
  tuesday: TimeSlot[];
  wednesday: TimeSlot[];
  thursday: TimeSlot[];
  friday: TimeSlot[];
  saturday: TimeSlot[];
  sunday: TimeSlot[];
}

export interface TimeSlot {
  start: string;
  end: string;
}

// Appointment status type
export type AppointmentStatus = 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';

// Appointment type
export type AppointmentType = 'consultation' | 'follow_up' | 'emergency';

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
  type: AppointmentType;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  patient?: Patient;
  doctor?: Doctor;
}

// Medication type for prescriptions
export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

// Prescription type
export interface Prescription {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_id: string | null;
  medications: Medication[];
  diagnosis: string | null;
  notes: string | null;
  is_dispensed: boolean;
  dispensed_by: string | null;
  dispensed_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  patient?: Patient;
  doctor?: Doctor;
}

// Payment status type
export type PaymentStatus = 'pending' | 'partial' | 'paid' | 'refunded';

// Payment method type
export type PaymentMethod = 'cash' | 'card' | 'insurance' | 'bank_transfer';

// Invoice type
export interface Invoice {
  id: string;
  invoice_number: string;
  patient_id: string;
  appointment_id: string | null;
  consultation_fee: number;
  medication_charges: number;
  other_charges: number;
  total_amount: number;
  discount: number;
  tax: number;
  grand_total: number;
  paid_amount: number;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod | null;
  payment_reference: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  patient?: Patient;
}

// Inventory item type
export type InventoryType = 'medication' | 'supply' | 'equipment';

export interface InventoryItem {
  id: string;
  name: string;
  type: InventoryType;
  category: string | null;
  sku: string | null;
  quantity: number;
  unit: string;
  reorder_level: number;
  unit_price: number;
  expiry_date: string | null;
  manufacturer: string | null;
  location: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Notification type
export type NotificationType =
  | 'patient_registered'
  | 'doctor_added'
  | 'appointment_booked'
  | 'appointment_cancelled'
  | 'invoice_generated'
  | 'low_inventory'
  | 'medicine_expiring'
  | 'staff_added'
  | 'system';

export interface Notification {
  id: string;
  user_id: string | null;
  target_role: string | null;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  related_id: string | null;
  related_type: string | null;
  created_at: string;
}

// Hospital settings type
export interface HospitalSettings {
  id: number;
  hospital_name: string;
  hospital_tagline: string;
  hospital_address: string | null;
  hospital_phone: string | null;
  hospital_email: string | null;
  hospital_website: string | null;
  logo_url: string | null;
  currency: string;
  timezone: string;
  appointment_slot_duration: number;
  low_stock_threshold: number;
  expiry_alert_days: number;
  enable_email_notifications: boolean;
  enable_sms_notifications: boolean;
  theme: string;
  updated_at: string;
  updated_by: string | null;
}

// Dashboard stats
export interface DashboardStats {
  totalPatients: number;
  activePatients: number;
  totalDoctors: number;
  availableDoctors: number;
  totalAppointments: number;
  todayAppointments: number;
  pendingInvoices: number;
  totalRevenue: number;
  lowStockItems: number;
  pendingPrescriptions: number;
}

// Form types
export interface PatientFormData {
  full_name: string;
  cnic: string;
  phone: string;
  email: string;
  date_of_birth: string;
  gender: Gender;
  blood_group: BloodGroup | '';
  address: string;
  emergency_contact: string;
  allergies: string;
  medical_history: string;
}

export interface DoctorFormData {
  profile_id: string;
  specialization: string;
  qualifications: string[];
  license_number: string;
  consultation_fee: number;
  is_available: boolean;
}

export interface AppointmentFormData {
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  type: AppointmentType;
  notes: string;
}

export interface InvoiceFormData {
  patient_id: string;
  appointment_id: string | null;
  consultation_fee: number;
  medication_charges: number;
  other_charges: number;
  discount: number;
  payment_method: PaymentMethod;
  notes: string;
}
