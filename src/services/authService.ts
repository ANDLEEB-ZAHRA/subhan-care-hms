import { supabase } from './supabase';
import type { UserProfile, UserRole } from '../types';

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

// Save contact message
export async function saveContactMessage(
  fullName: string,
  email: string,
  subject: string,
  message: string
) {
  const { error } = await supabase
    .from('contact_messages')
    .insert([{ full_name: fullName, email, subject, message }]);
  if (error) throw error;
}

// Get all contact messages (admin only)
export async function getContactMessages() {
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

// Update contact message resolved status
export async function updateContactMessage(id: string, isResolved: boolean) {
  const { error } = await supabase
    .from('contact_messages')
    .update({ is_resolved: isResolved })
    .eq('id', id);
  if (error) throw error;
}

// Delete contact message
export async function deleteContactMessage(id: string) {
  const { error } = await supabase
    .from('contact_messages')
    .delete()
    .eq('id', id);
  if (error) throw error;
}
