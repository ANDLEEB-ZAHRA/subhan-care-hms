// services/authService.ts

import { supabase } from './supabase';
import type { UserProfile, UserRole } from '../types';

// ============================================================================
// STAFF AUTH FUNCTIONS
// ============================================================================

// Sign in with email + password
export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

// Sign up new user with email verification
export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string,
  role: UserRole,
  staffId?: string
) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, role, staff_id: staffId ?? null },
      emailRedirectTo: `${window.location.origin}/auth/verify-email`,
    },
  });
  if (error) throw error;
  return data;
}

// Sign out
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// Resend verification email
export async function resendVerificationEmail(email: string) {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/verify-email`,
    },
  });
  if (error) throw error;
}

// Send password reset email
export async function sendPasswordResetEmail(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset-password`,
  });
  if (error) throw error;
}

// Send OTP for password reset
export async function sendPasswordResetOTP(email: string) {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });
  if (error) throw error;
}

// Verify OTP
export async function verifyOTP(email: string, token: string, type: 'email' | 'recovery' = 'email') {
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type,
  });
  if (error) throw error;
  return data;
}

// Update password
export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

// Get user profile
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

// Get current session
export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

// Check if email is verified
export async function checkEmailVerification(email: string): Promise<boolean> {
  try {
    const { data } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });
    return !!data;
  } catch {
    return false;
  }
}

// Update email verified status in profile
export async function updateEmailVerified(userId: string, verified: boolean) {
  const { error } = await supabase
    .from('profiles')
    .update({ email_verified: verified })
    .eq('id', userId);
  if (error) throw error;
}

// ============================================================================
// PATIENT AUTH FUNCTIONS
// ============================================================================

/**
 * Send OTP to patient's email (Login & Forgot Password)
 */
export async function sendPatientOTP(email: string): Promise<void> {
  try {
    // Check if patient exists
    const { data: existingPatient, error: checkError } = await supabase
      .from('patients')
      .select('id, full_name, email')
      .eq('email', email.toLowerCase())
      .maybeSingle();

    // If patient doesn't exist, create one (auto-register for login)
    if (!existingPatient) {
      const mrn = `SC-PAT-${String(Date.now()).slice(-5)}${Math.random().toString(36).slice(2, 4).toUpperCase()}`;

      const { data: newPatient, error: createError } = await supabase
        .from('patients')
        .insert([{
          full_name: email.split('@')[0],
          email: email.toLowerCase(),
          mrn: mrn,
          is_active: true,
          created_at: new Date().toISOString(),
        }])
        .select()
        .single();

      if (createError) throw createError;
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store OTP in database
    const { error: otpError } = await supabase
      .from('otp_verifications')
      .insert([{
        email: email.toLowerCase(),
        otp: otp,
        type: 'patient',
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        is_verified: false,
      }]);

    if (otpError) {
      // If table doesn't exist, try fallback
      console.warn('OTP table error, using fallback:', otpError);
      await storeOTPFallback(email, otp);
    }

    // Send OTP via email (implement your email service)
    await sendPatientOTPEmail(email, otp);

    console.log(`📧 Patient OTP for ${email}: ${otp}`); // For development

  } catch (error) {
    console.error('Error sending patient OTP:', error);
    throw error;
  }
}

/**
 * Fallback OTP storage (if table doesn't exist)
 */
async function storeOTPFallback(email: string, otp: string): Promise<void> {
  try {
    // Store in localStorage as fallback
    const otpData = {
      email: email.toLowerCase(),
      otp: otp,
      expires_at: Date.now() + 10 * 60 * 1000,
      type: 'patient',
    };
    localStorage.setItem(`otp_${email}`, JSON.stringify(otpData));
  } catch (error) {
    console.error('Error storing OTP fallback:', error);
  }
}

/**
 * Send OTP email to patient
 */
async function sendPatientOTPEmail(email: string, otp: string): Promise<void> {
  try {
    // Implementation using your email service (Resend, SendGrid, etc.)
    // For now, we'll just log it
    console.log(`📧 Sending OTP ${otp} to ${email}`);
  } catch (error) {
    console.error('Error sending OTP email:', error);
  }
}

/**
 * Verify patient OTP for login
 */
export async function verifyPatientOTP(email: string, otp: string): Promise<{ success: boolean; patient: any }> {
  try {
    // Get patient
    const { data: patient, error: patientError } = await supabase
      .from('patients')
      .select('*')
      .eq('email', email.toLowerCase())
      .single();

    if (patientError) throw patientError;
    if (!patient) throw new Error('Patient not found');

    // Verify OTP - Check database first
    let otpData = null;
    let otpError = null;

    try {
      const { data, error } = await supabase
        .from('otp_verifications')
        .select('*')
        .eq('email', email.toLowerCase())
        .eq('otp', otp)
        .eq('type', 'patient')
        .eq('is_verified', false)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      otpData = data;
      otpError = error;
    } catch (err) {
      console.warn('Error checking OTP table:', err);
    }

    // Fallback: Check localStorage
    if (!otpData) {
      const fallbackData = localStorage.getItem(`otp_${email.toLowerCase()}`);
      if (fallbackData) {
        const parsed = JSON.parse(fallbackData);
        if (parsed.otp === otp && parsed.expires_at > Date.now()) {
          otpData = parsed;
          localStorage.removeItem(`otp_${email.toLowerCase()}`);
        }
      }
    }

    if (!otpData) throw new Error('Invalid or expired OTP');

    // Mark OTP as verified (if using database)
    if (otpData.id) {
      await supabase
        .from('otp_verifications')
        .update({ is_verified: true, verified_at: new Date().toISOString() })
        .eq('id', otpData.id);
    }

    // Create session
    const sessionToken = `patient_session_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    localStorage.setItem('patient_session', JSON.stringify({
      token: sessionToken,
      patient_id: patient.id,
      email: patient.email,
      name: patient.full_name,
      mrn: patient.mrn,
      expires: Date.now() + 24 * 60 * 60 * 1000 // 24 hours
    }));

    return { success: true, patient };

  } catch (error) {
    console.error('Error verifying patient OTP:', error);
    throw error;
  }
}

/**
 * Verify patient OTP for password reset
 */
export async function verifyPatientResetOTP(email: string, otp: string): Promise<{ success: boolean }> {
  try {
    // Verify OTP
    const { data: otpData, error: otpError } = await supabase
      .from('otp_verifications')
      .select('*')
      .eq('email', email.toLowerCase())
      .eq('otp', otp)
      .eq('type', 'patient_reset')
      .eq('is_verified', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (otpError) throw otpError;
    if (!otpData) throw new Error('Invalid or expired OTP');

    // Mark OTP as verified
    await supabase
      .from('otp_verifications')
      .update({ is_verified: true, verified_at: new Date().toISOString() })
      .eq('id', otpData.id);

    return { success: true };

  } catch (error) {
    console.error('Error verifying patient reset OTP:', error);
    throw error;
  }
}

/**
 * Get patient session
 */
export function getPatientSession() {
  try {
    const session = localStorage.getItem('patient_session');
    if (!session) return null;

    const data = JSON.parse(session);
    if (data.expires < Date.now()) {
      localStorage.removeItem('patient_session');
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

/**
 * Check if patient is logged in
 */
export function isPatientLoggedIn(): boolean {
  return !!getPatientSession();
}

/**
 * Logout patient
 */
export async function logoutPatient() {
  localStorage.removeItem('patient_session');
  // Clean up any patient-related data
}

/**
 * Get patient profile
 */
export async function getPatientProfile() {
  const session = getPatientSession();
  if (!session) return null;

  const { data, error } = await supabase
    .from('patients')
    .select('*')
    .eq('id', session.patient_id)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update patient profile
 */
export async function updatePatientProfile(updates: any) {
  const session = getPatientSession();
  if (!session) throw new Error('Not logged in');

  const { data, error } = await supabase
    .from('patients')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', session.patient_id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Reset patient password
 */
export async function resetPatientPassword(email: string, newPassword: string) {
  try {
    // Update patient password (store hashed password)
    // Note: You should hash the password before storing
    const { error } = await supabase
      .from('patients')
      .update({
        password: newPassword, // Should be hashed!
        updated_at: new Date().toISOString()
      })
      .eq('email', email.toLowerCase());

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error resetting patient password:', error);
    throw error;
  }
}

// ============================================================================
// CONTACT MESSAGES
// ============================================================================

// Save contact message
export async function saveContactMessage(
  fullName: string,
  email: string,
  subject: string,
  message: string
) {
  try {
    const { data, error } = await supabase
      .from('contact_messages')
      .insert([{
        full_name: fullName,
        email,
        subject,
        message,
        is_resolved: false
      }])
      .select();

    if (error) {
      console.error('Error saving contact message:', error);
      throw error;
    }
    return data;
  } catch (error) {
    console.error('Error in saveContactMessage:', error);
    throw error;
  }
}

// Get all contact messages (admin only)
export async function getContactMessages() {
  try {
    console.log('Fetching messages from contact_messages...');

    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching contact messages:', error);
      throw error;
    }

    console.log('Messages fetched:', data?.length || 0, 'records');
    return data || [];
  } catch (error) {
    console.error('Error in getContactMessages:', error);
    throw error;
  }
}

// Update contact message resolved status
export async function updateContactMessage(id: string, isResolved: boolean) {
  try {
    const { data, error } = await supabase
      .from('contact_messages')
      .update({ is_resolved: isResolved })
      .eq('id', id)
      .select();

    if (error) {
      console.error('Error updating contact message:', error);
      throw error;
    }
    return data;
  } catch (error) {
    console.error('Error in updateContactMessage:', error);
    throw error;
  }
}

// Delete contact message
export async function deleteContactMessage(id: string) {
  try {
    const { error } = await supabase
      .from('contact_messages')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting contact message:', error);
      throw error;
    }
  } catch (error) {
    console.error('Error in deleteContactMessage:', error);
    throw error;
  }
}

// Get single contact message by ID
export async function getContactMessageById(id: string) {
  try {
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching contact message:', error);
      throw error;
    }
    return data;
  } catch (error) {
    console.error('Error in getContactMessageById:', error);
    throw error;
  }
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================

// Get notifications for a user
export async function getNotifications(userId: string) {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// Mark notification as read
export async function markNotificationRead(notificationId: string) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);

  if (error) throw error;
}

// Create notification
export async function createNotification(notification: {
  user_id: string;
  title: string;
  message: string;
  type: string;
}) {
  const { data, error } = await supabase
    .from('notifications')
    .insert([{
      ...notification,
      is_read: false,
    }])
    .select();

  if (error) throw error;
  return data;
}