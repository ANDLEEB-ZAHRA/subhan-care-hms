import { supabase } from './supabase';
import type {
  Patient,
  Doctor,
  Appointment,
  Prescription,
  Invoice,
  InventoryItem,
  DashboardStats,
  PatientFormData,
  DoctorFormData,
  AppointmentFormData,
  InvoiceFormData,
  Notification,
  HospitalSettings,
} from '../types';

// ==================== PATIENTS ====================

export async function getPatients(options?: {
  search?: string;
  isActive?: boolean;
  limit?: number;
  offset?: number;
}): Promise<{ data: Patient[]; count: number }> {
  let query = supabase
    .from('patients')
    .select('*', { count: 'exact' });

  if (options?.search) {
    const search = `%${options.search}%`;
    query = query.or(`full_name.ilike.${search},mrn.ilike.${search},cnic.ilike.${search},phone.ilike.${search}`);
  }

  if (options?.isActive !== undefined) {
    query = query.eq('is_active', options.isActive);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.offset) {
    query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
  }

  query = query.order('created_at', { ascending: false });

  const { data, error, count } = await query;
  if (error) throw error;
  return { data: data || [], count: count || 0 };
}

export async function getPatient(id: string): Promise<Patient | null> {
  const { data, error } = await supabase
    .from('patients')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getPatientByMRN(mrn: string): Promise<Patient | null> {
  const { data, error } = await supabase
    .from('patients')
    .select('*')
    .eq('mrn', mrn)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createPatient(formData: PatientFormData): Promise<Patient> {
  const { data: { user } } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('patients')
    .insert([{
      full_name: formData.full_name,
      cnic: formData.cnic || null,
      phone: formData.phone || null,
      email: formData.email || null,
      date_of_birth: formData.date_of_birth || null,
      gender: formData.gender || null,
      blood_group: formData.blood_group || null,
      address: formData.address || null,
      emergency_contact: formData.emergency_contact || null,
      allergies: formData.allergies ? formData.allergies.split(',').map(a => a.trim()).filter(Boolean) : [],
      medical_history: formData.medical_history || null,
      created_by: user?.id,
    }])
    .select()
    .single();

  if (error) throw error;

  try {
    await supabase.from('notifications').insert({
      title: 'Patient Registered',
      message: `New patient "${data.full_name}" (MRN: ${data.mrn}) has been registered.`,
      type: 'patient_registered',
      target_role: 'admin',
      related_id: data.id,
      related_type: 'patient',
    });
  } catch {
    // non-critical
  }

  return data;
}

export async function updatePatient(id: string, formData: Partial<PatientFormData>): Promise<Patient> {
  const updateData: Record<string, unknown> = {
    ...formData,
    updated_at: new Date().toISOString(),
  };

  if (formData.allergies !== undefined) {
    updateData.allergies = formData.allergies ? formData.allergies.split(',').map(a => a.trim()).filter(Boolean) : [];
  }

  const { data, error } = await supabase
    .from('patients')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function softDeletePatient(id: string): Promise<void> {
  const { error } = await supabase
    .from('patients')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export async function restorePatient(id: string): Promise<void> {
  const { error } = await supabase
    .from('patients')
    .update({ is_active: true, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

// ==================== DOCTORS ====================

export async function getDoctors(options?: {
  search?: string;
  isAvailable?: boolean;
  specialization?: string;
}): Promise<Doctor[]> {
  let query = supabase
    .from('doctors')
    .select(`
      *,
      profiles!doctors_profile_id_fkey (full_name, staff_id)
    `);

  if (options?.isAvailable !== undefined) {
    query = query.eq('is_available', options.isAvailable);
  }

  if (options?.specialization) {
    query = query.eq('specialization', options.specialization);
  }

  if (options?.search) {
    const search = `%${options.search}%`;
    query = query.or(`specialization.ilike.${search},license_number.ilike.${search}`);
  }

  query = query.order('created_at', { ascending: false });

  const { data, error } = await query;
  if (error) throw error;

  return (data || []).map(d => ({
    ...d,
    full_name: d.profiles?.full_name,
    staff_id: d.profiles?.staff_id,
  }));
}

export async function getDoctor(id: string): Promise<Doctor | null> {
  const { data, error } = await supabase
    .from('doctors')
    .select(`
      *,
      profiles!doctors_profile_id_fkey (full_name, staff_id)
    `)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;

  if (!data) return null;

  return {
    ...data,
    full_name: data.profiles?.full_name,
    staff_id: data.profiles?.staff_id,
  };
}

export async function getDoctorByProfileId(profileId: string): Promise<Doctor | null> {
  const { data, error } = await supabase
    .from('doctors')
    .select(`
      *,
      profiles!doctors_profile_id_fkey (full_name, staff_id)
    `)
    .eq('profile_id', profileId)
    .maybeSingle();

  if (error) throw error;

  if (!data) return null;

  return {
    ...data,
    full_name: data.profiles?.full_name,
    staff_id: data.profiles?.staff_id,
  };
}

export async function createDoctor(formData: DoctorFormData): Promise<Doctor> {
  const { data, error } = await supabase
    .from('doctors')
    .insert([{
      profile_id: formData.profile_id || null,
      specialization: formData.specialization,
      qualifications: formData.qualifications,
      license_number: formData.license_number,
      consultation_fee: formData.consultation_fee,
      is_available: formData.is_available,
    }])
    .select()
    .single();

  if (error) throw error;

  try {
    await supabase.from('notifications').insert({
      title: 'Doctor Added',
      message: `New doctor profile created: ${data.specialization}.`,
      type: 'doctor_added',
      target_role: 'admin',
      related_id: data.id,
      related_type: 'doctor',
    });
  } catch {
    // non-critical
  }

  return data;
}

export async function updateDoctor(id: string, formData: Partial<DoctorFormData>): Promise<Doctor> {
  const { data, error } = await supabase
    .from('doctors')
    .update({
      ...formData,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getDoctorSpecializations(): Promise<string[]> {
  const { data, error } = await supabase
    .from('doctors')
    .select('specialization');

  if (error) throw error;

  const specializations = new Set((data || []).map(d => d.specialization));
  return Array.from(specializations).sort();
}

// ==================== APPOINTMENTS ====================

export async function getAppointments(options?: {
  patientId?: string;
  doctorId?: string;
  status?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
}): Promise<Appointment[]> {
  let query = supabase
    .from('appointments')
    .select(`
      *,
      patient:patient_id(id, full_name, mrn, phone, email),
      doctor:doctor_id(
        id, 
        specialization, 
        consultation_fee,
        profile:profile_id(id, full_name, staff_id)
      )
    `);

  if (options?.patientId) {
    query = query.eq('patient_id', options.patientId);
  }

  if (options?.doctorId) {
    query = query.eq('doctor_id', options.doctorId);
  }

  if (options?.status) {
    query = query.eq('status', options.status);
  }

  if (options?.date) {
    query = query.eq('appointment_date', options.date);
  }

  if (options?.startDate) {
    query = query.gte('appointment_date', options.startDate);
  }

  if (options?.endDate) {
    query = query.lte('appointment_date', options.endDate);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  query = query.order('appointment_date', { ascending: true });
  query = query.order('start_time', { ascending: true });

  const { data, error } = await query;
  if (error) throw error;

  return (data || []).map(a => ({
    ...a,
    patient: a.patient,
    doctor: a.doctor ? {
      ...a.doctor,
      full_name: a.doctor.profile?.full_name,
      staff_id: a.doctor.profile?.staff_id,
    } : undefined,
  }));
}

export async function getAppointment(id: string): Promise<Appointment | null> {
  const { data, error } = await supabase
    .from('appointments')
    .select(`
      *,
      patient:patient_id(id, full_name, mrn, phone, email),
      doctor:doctor_id(
        id, 
        specialization, 
        consultation_fee,
        profile:profile_id(id, full_name, staff_id)
      )
    `)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;

  if (!data) return null;

  return {
    ...data,
    patient: data.patient,
    doctor: data.doctor ? {
      ...data.doctor,
      full_name: data.doctor.profile?.full_name,
      staff_id: data.doctor.profile?.staff_id,
    } : undefined,
  };
}

export async function createAppointment(formData: AppointmentFormData): Promise<Appointment> {
  const { data: { user } } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('appointments')
    .insert([{
      patient_id: formData.patient_id,
      doctor_id: formData.doctor_id,
      appointment_date: formData.appointment_date,
      start_time: formData.start_time,
      end_time: formData.end_time,
      type: formData.type,
      notes: formData.notes || null,
      status: 'scheduled',
      created_by: user?.id,
    }])
    .select()
    .single();

  if (error) throw error;

  try {
    await supabase.from('notifications').insert({
      title: 'Appointment Booked',
      message: `New appointment scheduled for ${formData.appointment_date} at ${formData.start_time}.`,
      type: 'appointment_booked',
      target_role: 'doctor',
      related_id: data.id,
      related_type: 'appointment',
    });
  } catch {
    // non-critical
  }

  return data;
}

export async function updateAppointment(id: string, formData: Partial<AppointmentFormData>): Promise<Appointment> {
  const { data, error } = await supabase
    .from('appointments')
    .update({
      ...formData,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateAppointmentStatus(id: string, status: string): Promise<Appointment> {
  const { data, error } = await supabase
    .from('appointments')
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function checkTimeSlotAvailability(
  doctorId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeAppointmentId?: string
): Promise<boolean> {
  let query = supabase
    .from('appointments')
    .select('id')
    .eq('doctor_id', doctorId)
    .eq('appointment_date', date)
    .in('status', ['scheduled', 'confirmed', 'in_progress'])
    .or(`start_time.lt.${endTime},end_time.gt.${startTime}`);

  if (excludeAppointmentId) {
    query = query.neq('id', excludeAppointmentId);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data || []).length === 0;
}

// ==================== PRESCRIPTIONS ====================

export async function getPrescriptions(options?: {
  patientId?: string;
  doctorId?: string;
  isDispensed?: boolean;
}): Promise<Prescription[]> {
  try {
    let query = supabase
      .from('public_prescriptions')
      .select(`
        *,
        patient:patient_id(id, full_name, mrn, phone, email),
        doctor:doctor_id(
          id, 
          specialization,
          profile:profile_id(id, full_name, staff_id)
        )
      `);

    if (options?.patientId) {
      query = query.eq('patient_id', options.patientId);
    }

    if (options?.doctorId) {
      query = query.eq('doctor_id', options.doctorId);
    }

    if (options?.isDispensed !== undefined) {
      query = query.eq('is_dispensed', options.isDispensed);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching prescriptions with relationship:', error);
      // Fallback: get data without relationship
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('public_prescriptions')
        .select('*')
        .eq('doctor_id', options?.doctorId || '')
        .order('created_at', { ascending: false });

      if (fallbackError) throw fallbackError;

      return (fallbackData || []).map(item => ({
        ...item,
        patient: null,
        doctor: null,
        medications: item.medications || [],
        diagnosis: item.diagnosis || 'No diagnosis provided'
      }));
    }

    return (data || []).map(p => ({
      ...p,
      patient: p.patient || null,
      doctor: p.doctor ? {
        ...p.doctor,
        full_name: p.doctor.profile?.full_name,
        staff_id: p.doctor.profile?.staff_id,
      } : null,
      medications: p.medications || [],
      diagnosis: p.diagnosis || 'No diagnosis provided'
    }));
  } catch (error) {
    console.error('Error in getPrescriptions:', error);
    return [];
  }
}

export async function getPrescription(id: string): Promise<Prescription | null> {
  try {
    const { data, error } = await supabase
      .from('public_prescriptions')
      .select(`
        *,
        patient:patient_id(id, full_name, mrn, phone, email),
        doctor:doctor_id(
          id, 
          specialization,
          profile:profile_id(id, full_name, staff_id)
        )
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching prescription:', error);
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('public_prescriptions')
        .select('*')
        .eq('id', id)
        .single();

      if (fallbackError) throw fallbackError;

      return {
        ...fallbackData,
        patient: null,
        doctor: null,
        medications: fallbackData.medications || [],
        diagnosis: fallbackData.diagnosis || 'No diagnosis provided'
      };
    }

    if (!data) return null;

    return {
      ...data,
      patient: data.patient || null,
      doctor: data.doctor ? {
        ...data.doctor,
        full_name: data.doctor.profile?.full_name,
        staff_id: data.doctor.profile?.staff_id,
      } : null,
      medications: data.medications || [],
      diagnosis: data.diagnosis || 'No diagnosis provided'
    };
  } catch (error) {
    console.error('Error in getPrescription:', error);
    return null;
  }
}

export async function createPrescription(prescription: {
  patient_id: string;
  doctor_id: string;
  diagnosis: string;
  medications: Array<{
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
  }>;
  notes?: string;
}): Promise<Prescription> {
  const { data: { user } } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('public_prescriptions')
    .insert([{
      patient_id: prescription.patient_id,
      doctor_id: prescription.doctor_id,
      appointment_id: null,
      medications: prescription.medications || [],
      diagnosis: prescription.diagnosis || 'No diagnosis provided',
      notes: prescription.notes || null,
      is_dispensed: false,
      created_by: user?.id,
      created_at: new Date().toISOString(),
    }])
    .select()
    .single();

  if (error) {
    console.error('Error creating prescription:', error);
    throw error;
  }

  try {
    await supabase.from('notifications').insert({
      title: 'Prescription Created',
      message: `New prescription created for patient.`,
      type: 'prescription_created',
      target_role: 'pharmacist',
      related_id: data.id,
      related_type: 'prescription',
    });
  } catch {
    // non-critical
  }

  return {
    ...data,
    patient: null,
    doctor: null,
    medications: data.medications || [],
    diagnosis: data.diagnosis || 'No diagnosis provided'
  };
}

export async function updatePrescription(id: string, updates: {
  diagnosis?: string;
  medications?: Array<{
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
  }>;
  notes?: string;
}): Promise<Prescription> {
  const { data, error } = await supabase
    .from('public_prescriptions')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating prescription:', error);
    throw error;
  }

  return {
    ...data,
    patient: null,
    doctor: null,
    medications: data.medications || [],
    diagnosis: data.diagnosis || 'No diagnosis provided'
  };
}

export async function deletePrescription(id: string): Promise<void> {
  const { error } = await supabase
    .from('public_prescriptions')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting prescription:', error);
    throw error;
  }
}

export async function dispensePrescription(id: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await supabase
    .from('public_prescriptions')
    .update({
      is_dispensed: true,
      dispensed_by: user?.id,
      dispensed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) {
    console.error('Error dispensing prescription:', error);
    throw error;
  }
}

export async function getPrescriptionsCount(doctorId: string): Promise<number> {
  try {
    const { count, error } = await supabase
      .from('public_prescriptions')
      .select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctorId)
      .eq('is_dispensed', false);

    if (error) {
      console.error('Error counting prescriptions:', error);
      return 0;
    }
    return count || 0;
  } catch (error) {
    console.error('Error in getPrescriptionsCount:', error);
    return 0;
  }
}

// ==================== INVOICES ====================

export async function getInvoices(options?: {
  patientId?: string;
  status?: string;
  limit?: number;
}): Promise<Invoice[]> {
  let query = supabase
    .from('invoices')
    .select(`
      *,
      patient:patient_id(id, full_name, mrn)
    `);

  if (options?.patientId) {
    query = query.eq('patient_id', options.patientId);
  }

  if (options?.status) {
    query = query.eq('payment_status', options.status);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  query = query.order('created_at', { ascending: false });

  const { data, error } = await query;
  if (error) throw error;

  return (data || []).map(i => ({
    ...i,
    patient: i.patient,
  }));
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  const { data, error } = await supabase
    .from('invoices')
    .select(`
      *,
      patient:patient_id(id, full_name, mrn)
    `)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;

  if (!data) return null;

  return {
    ...data,
    patient: data.patient,
  };
}

export async function createInvoice(formData: InvoiceFormData): Promise<Invoice> {
  const { data: { user } } = await supabase.auth.getUser();

  const totalAmount = (formData.consultation_fee || 0) + (formData.medication_charges || 0) + (formData.other_charges || 0);
  const grandTotal = totalAmount - (formData.discount || 0);

  const { data, error } = await supabase
    .from('invoices')
    .insert([{
      patient_id: formData.patient_id,
      appointment_id: formData.appointment_id || null,
      consultation_fee: formData.consultation_fee || 0,
      medication_charges: formData.medication_charges || 0,
      other_charges: formData.other_charges || 0,
      total_amount: totalAmount,
      discount: formData.discount || 0,
      grand_total: grandTotal,
      payment_status: 'pending',
      notes: formData.notes || null,
      created_by: user?.id,
    }])
    .select()
    .single();

  if (error) throw error;

  try {
    await supabase.from('notifications').insert({
      title: 'Invoice Generated',
      message: `Invoice ${data.invoice_number} created for PKR ${grandTotal.toLocaleString()}.`,
      type: 'invoice_generated',
      target_role: 'billing_staff',
      related_id: data.id,
      related_type: 'invoice',
    });
  } catch {
    // non-critical
  }

  return data;
}

export async function updateInvoicePayment(
  id: string,
  payment: {
    paid_amount: number;
    payment_method: string;
    payment_reference?: string;
  }
): Promise<Invoice> {
  const { data: invoice, error: fetchError } = await supabase
    .from('invoices')
    .select('grand_total, paid_amount')
    .eq('id', id)
    .single();

  if (fetchError) throw fetchError;

  const totalPaid = (invoice.paid_amount || 0) + payment.paid_amount;
  const paymentStatus = totalPaid >= invoice.grand_total ? 'paid' : 'partial';

  const { data, error } = await supabase
    .from('invoices')
    .update({
      paid_amount: totalPaid,
      payment_status: paymentStatus,
      payment_method: payment.payment_method,
      payment_reference: payment.payment_reference || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ==================== INVENTORY ====================

export async function getInventory(options?: {
  search?: string;
  type?: string;
  isLowStock?: boolean;
  isActive?: boolean;
}): Promise<InventoryItem[]> {
  let query = supabase
    .from('inventory')
    .select('*');

  if (options?.isActive !== undefined) {
    query = query.eq('is_active', options.isActive);
  }

  if (options?.type) {
    query = query.eq('type', options.type);
  }

  if (options?.search) {
    const search = `%${options.search}%`;
    query = query.or(`name.ilike.${search},sku.ilike.${search},category.ilike.${search}`);
  }

  if (options?.isLowStock) {
    const { data, error } = await supabase.rpc('get_low_stock_items');
    if (error) throw error;
    return data || [];
  }

  query = query.order('name', { ascending: true });

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function getInventoryItem(id: string): Promise<InventoryItem | null> {
  const { data, error } = await supabase
    .from('inventory')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createInventoryItem(item: Partial<InventoryItem>): Promise<InventoryItem> {
  const { data, error } = await supabase
    .from('inventory')
    .insert([item])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateInventoryItem(id: string, item: Partial<InventoryItem>): Promise<InventoryItem> {
  const { data, error } = await supabase
    .from('inventory')
    .update({
      ...item,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function adjustInventoryQuantity(id: string, adjustment: number): Promise<InventoryItem> {
  const { data: item, error: fetchError } = await supabase
    .from('inventory')
    .select('quantity')
    .eq('id', id)
    .single();

  if (fetchError) throw fetchError;

  const newQuantity = Math.max(0, (item.quantity || 0) + adjustment);

  const { data, error } = await supabase
    .from('inventory')
    .update({
      quantity: newQuantity,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// ==================== DASHBOARD STATS ====================

export async function getDashboardStats(): Promise<DashboardStats> {
  const today = new Date().toISOString().split('T')[0];

  const [
    patientsCount,
    activePatientsCount,
    doctorsCount,
    availableDoctorsCount,
    appointmentsCount,
    todayAppointments,
    pendingInvoices,
    invoicesSum,
    lowStockResult,
    pendingPrescriptions,
  ] = await Promise.all([
    supabase.from('patients').select('id', { count: 'exact', head: true }),
    supabase.from('patients').select('id', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('doctors').select('id', { count: 'exact', head: true }),
    supabase.from('doctors').select('id', { count: 'exact', head: true }).eq('is_available', true),
    supabase.from('appointments').select('id', { count: 'exact', head: true }),
    supabase.from('appointments').select('id', { count: 'exact', head: true }).eq('appointment_date', today).in('status', ['scheduled', 'confirmed']),
    supabase.from('invoices').select('grand_total').in('payment_status', ['pending', 'partial']),
    supabase.from('invoices').select('paid_amount').eq('payment_status', 'paid'),
    supabase.rpc('get_low_stock_count'),
    supabase.from('prescriptions').select('id', { count: 'exact', head: true }).eq('is_dispensed', false),
  ]);

  const paidTotal = (invoicesSum.data || []).reduce((sum: number, i: { paid_amount: number }) => sum + (i.paid_amount || 0), 0);

  return {
    totalPatients: patientsCount.count || 0,
    activePatients: activePatientsCount.count || 0,
    totalDoctors: doctorsCount.count || 0,
    availableDoctors: availableDoctorsCount.count || 0,
    totalAppointments: appointmentsCount.count || 0,
    todayAppointments: todayAppointments.count || 0,
    pendingInvoices: pendingInvoices.data?.length || 0,
    totalRevenue: paidTotal,
    lowStockItems: lowStockResult.data || 0,
    pendingPrescriptions: pendingPrescriptions.count || 0,
  };
}

export async function getDoctorDashboardStats(doctorId: string): Promise<{
  todayAppointments: number;
  totalPatients: number;
  pendingPrescriptions: number;
  completedToday: number;
}> {
  const today = new Date().toISOString().split('T')[0];

  const [todayAppts, patients, pendingRx, completedToday] = await Promise.all([
    supabase.from('appointments').select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctorId)
      .eq('appointment_date', today)
      .in('status', ['scheduled', 'confirmed']),
    supabase.from('appointments').select('patient_id', { count: 'exact', head: true })
      .eq('doctor_id', doctorId)
      .not('patient_id', 'is', null),
    supabase.from('prescriptions').select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctorId)
      .eq('is_dispensed', false),
    supabase.from('appointments').select('id', { count: 'exact', head: true })
      .eq('doctor_id', doctorId)
      .eq('appointment_date', today)
      .eq('status', 'completed'),
  ]);

  return {
    todayAppointments: todayAppts.count || 0,
    totalPatients: patients.count || 0,
    pendingPrescriptions: pendingRx.count || 0,
    completedToday: completedToday.count || 0,
  };
}

export async function getTodayAppointments(limit: number = 10): Promise<Appointment[]> {
  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('appointments')
    .select(`
      *,
      patient:patient_id(id, full_name, mrn, phone, email),
      doctor:doctor_id(
        id, 
        specialization,
        profile:profile_id(id, full_name, staff_id)
      )
    `)
    .eq('appointment_date', today)
    .in('status', ['scheduled', 'confirmed'])
    .order('start_time', { ascending: true })
    .limit(limit);

  if (error) throw error;

  return (data || []).map(a => ({
    ...a,
    patient: a.patient,
    doctor: a.doctor ? {
      ...a.doctor,
      full_name: a.doctor.profile?.full_name,
      staff_id: a.doctor.profile?.staff_id,
    } : undefined,
  }));
}

// ==================== STAFF ====================

export async function getStaff(): Promise<{ id: string; full_name: string | null; role: string; staff_id: string | null; email_verified: boolean; created_at: string }[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, staff_id, email_verified, created_at')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getStaffWithoutDoctorProfile(): Promise<{ id: string; full_name: string | null; staff_id: string | null }[]> {
  const { data: doctors, error: docError } = await supabase
    .from('doctors')
    .select('profile_id');

  if (docError) throw docError;

  const assignedProfileIds = (doctors || []).map(d => d.profile_id).filter(Boolean);

  let query = supabase
    .from('profiles')
    .select('id, full_name, staff_id, role')
    .eq('role', 'doctor');

  if (assignedProfileIds.length > 0) {
    query = query.not('id', 'in', `(${assignedProfileIds.join(',')})`);
  }

  const { data, error } = await query.order('full_name');

  if (error) throw error;
  return data || [];
}

// ==================== NOTIFICATIONS ====================

export async function getNotifications(unreadOnly = false, userRole?: string): Promise<Notification[]> {
  let query = supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (userRole) {
    query = query.or(`target_role.is.null,target_role.eq.${userRole}`);
  }

  if (unreadOnly) {
    query = query.eq('is_read', false);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function getUnreadNotificationCount(userRole?: string): Promise<number> {
  let query = supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('is_read', false);

  if (userRole) {
    query = query.or(`target_role.is.null,target_role.eq.${userRole}`);
  }

  const { count, error } = await query;

  if (error) throw error;
  return count || 0;
}

export async function markNotificationAsRead(id: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id);

  if (error) throw error;
}

export async function markAllNotificationsAsRead(): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('is_read', false);

  if (error) throw error;
}

export async function deleteNotification(id: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

export async function createNotification(params: {
  title: string;
  message: string;
  type: string;
  user_id?: string | null;
  target_role?: string | null;
  related_id?: string | null;
  related_type?: string | null;
}): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .insert({
      title: params.title,
      message: params.message,
      type: params.type,
      user_id: params.user_id ?? null,
      target_role: params.target_role ?? null,
      related_id: params.related_id ?? null,
      related_type: params.related_type ?? null,
    });

  if (error) throw error;
}

// ==================== HOSPITAL SETTINGS ====================

export async function getHospitalSettings(): Promise<HospitalSettings | null> {
  const { data, error } = await supabase
    .from('hospital_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateHospitalSettings(
  updates: Partial<HospitalSettings>
): Promise<HospitalSettings> {
  const { data: userData } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('hospital_settings')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
      updated_by: userData.user?.id ?? null,
    })
    .eq('id', 1)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

// ==================== STAFF MANAGEMENT ====================

export async function updateStaffRole(id: string, role: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', id);

  if (error) throw error;
}

export async function updateStaffProfile(
  id: string,
  updates: { full_name?: string; role?: string }
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', id);

  if (error) throw error;
}

// ==================== USER PREFERENCES ====================

// NOTE: This matches your actual user_preferences table schema:
// Columns: id, user_id, theme, primary_color, font_size, compact_mode, 
//          sidebar_collapsed, border_radius, created_at, updated_at

export interface UserPreferences {
  id: string;
  user_id: string;
  theme: string;
  primary_color: string;
  font_size: string;
  compact_mode: boolean;
  sidebar_collapsed: boolean;
  border_radius: string;
  created_at: string;
  updated_at: string;
}

// Get user preferences
export async function getUserPreferences(userId: string): Promise<UserPreferences | null> {
  const { data, error } = await supabase
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching user preferences:', error);
    return null;
  }

  return data;
}

// Update or create user preferences
export async function updateUserPreferences(
  userId: string,
  preferences: Partial<Omit<UserPreferences, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
): Promise<UserPreferences> {
  // Check if exists
  const { data: existing, error: checkError } = await supabase
    .from('user_preferences')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (checkError && checkError.code !== 'PGRST116') {
    throw checkError;
  }

  let result;
  if (existing) {
    // Update
    const { data, error } = await supabase
      .from('user_preferences')
      .update({
        ...preferences,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    result = data;
  } else {
    // Insert with defaults
    const { data, error } = await supabase
      .from('user_preferences')
      .insert({
        user_id: userId,
        theme: preferences.theme || 'light',
        primary_color: preferences.primary_color || 'blue',
        font_size: preferences.font_size || 'medium',
        compact_mode: preferences.compact_mode ?? false,
        sidebar_collapsed: preferences.sidebar_collapsed ?? false,
        border_radius: preferences.border_radius || 'medium',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    result = data;
  }

  return result;
}

// Get notification preferences (using the same user_preferences table)
export interface NotificationPreferences {
  new_appointments: boolean;
  patient_admissions: boolean;
  payment_received: boolean;
  lab_results: boolean;
  weekly_summary: boolean;
}

// Since your user_preferences table doesn't have a JSONB preferences column,
// we'll store notification preferences in a separate table or use a JSONB column
// For now, let's use a helper that stores in a JSONB column if you add it
// OR we can use localStorage for notification preferences

// Option 1: Use localStorage for notification preferences (simpler)
export function getNotificationPreferencesFromLocal(userId: string): NotificationPreferences {
  const key = `hms_notifications_${userId}`;
  const stored = localStorage.getItem(key);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fall through
    }
  }
  return {
    new_appointments: true,
    patient_admissions: true,
    payment_received: true,
    lab_results: true,
    weekly_summary: true,
  };
}

export function saveNotificationPreferencesToLocal(userId: string, preferences: NotificationPreferences): void {
  const key = `hms_notifications_${userId}`;
  localStorage.setItem(key, JSON.stringify(preferences));
}

// Option 2: If you want to store in Supabase, you need to add a JSONB column to user_preferences
// Run this SQL in Supabase SQL Editor:
// ALTER TABLE user_preferences ADD COLUMN IF NOT EXISTS notification_preferences JSONB DEFAULT 
// jsonb_build_object('new_appointments', true, 'patient_admissions', true, 'payment_received', true, 'lab_results', true, 'weekly_summary', true);

// Then use these functions:
export async function getNotificationPreferences(userId: string): Promise<NotificationPreferences | null> {
  const { data, error } = await supabase
    .from('user_preferences')
    .select('notification_preferences')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error fetching notification preferences:', error);
    return null;
  }

  if (data?.notification_preferences) {
    const defaultPrefs = {
      new_appointments: true,
      patient_admissions: true,
      payment_received: true,
      lab_results: true,
      weekly_summary: true,
    };
    return {
      ...defaultPrefs,
      ...(data.notification_preferences || {}),
    };
  }

  return null;
}

export async function updateNotificationPreferences(
  userId: string,
  preferences: NotificationPreferences
): Promise<void> {
  // Check if exists
  const { data: existing, error: checkError } = await supabase
    .from('user_preferences')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (checkError && checkError.code !== 'PGRST116') {
    throw checkError;
  }

  if (existing) {
    // Update
    const { error } = await supabase
      .from('user_preferences')
      .update({
        notification_preferences: preferences,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', userId);

    if (error) throw error;
  } else {
    // Insert with defaults
    const { error } = await supabase
      .from('user_preferences')
      .insert({
        user_id: userId,
        theme: 'light',
        primary_color: 'blue',
        font_size: 'medium',
        compact_mode: false,
        sidebar_collapsed: false,
        border_radius: 'medium',
        notification_preferences: preferences,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

    if (error) throw error;
  }
}

// ==================== REPORTS DATA ====================

export async function getReportData(reportType: string, dateFrom?: string, dateTo?: string) {
  switch (reportType) {
    case 'patients': {
      const { count, data, error } = await supabase
        .from('patients')
        .select('mrn, full_name, gender, phone, is_active, created_at', { count: 'exact' })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return { count: count || 0, data: data || [] };
    }
    case 'doctors': {
      const { count, data, error } = await supabase
        .from('doctors')
        .select(`
          id, specialization, license_number, consultation_fee, is_available,
          profile:profiles(full_name, staff_id)
        `, { count: 'exact' })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return { count: count || 0, data: data || [] };
    }
    case 'appointments': {
      let query = supabase
        .from('appointments')
        .select(`
          id, appointment_date, start_time, end_time, status, type,
          patient:patients(full_name, mrn),
          doctor:doctors(specialization, profile:profiles(full_name))
        `, { count: 'exact' })
        .order('appointment_date', { ascending: false });
      if (dateFrom) query = query.gte('appointment_date', dateFrom);
      if (dateTo) query = query.lte('appointment_date', dateTo);
      const { count, data, error } = await query;
      if (error) throw error;
      return { count: count || 0, data: data || [] };
    }
    case 'revenue': {
      const { count, data, error } = await supabase
        .from('invoices')
        .select(`
          id, invoice_number, total_amount, discount, grand_total, paid_amount,
          payment_status, created_at,
          patient:patients(full_name, mrn)
        `, { count: 'exact' })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return { count: count || 0, data: data || [] };
    }
    case 'inventory': {
      const { count, data, error } = await supabase
        .from('inventory')
        .select('*', { count: 'exact' })
        .order('name', { ascending: true });
      if (error) throw error;
      return { count: count || 0, data: data || [] };
    }
    case 'staff': {
      const { count, data, error } = await supabase
        .from('profiles')
        .select('id, full_name, role, staff_id, email_verified, created_at', { count: 'exact' })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return { count: count || 0, data: data || [] };
    }
    default:
      return { count: 0, data: [] };
  }
}