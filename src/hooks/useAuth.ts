import { useAuthContext } from '../context/AuthContext';
import type { UserRole } from '../types';

export function useAuth() {
  const { user, session, profile, loading, refreshProfile } = useAuthContext();

  const isAuthenticated = !!session && !!user;
  const role = profile?.role ?? null;

  const hasRole = (requiredRoles: UserRole[]) => {
    if (!role) return false;
    return requiredRoles.includes(role);
  };

  const isStaff = role !== null && role !== 'patient';
  const isPatient = role === 'patient';

  return {
    user,
    session,
    profile,
    loading,
    isAuthenticated,
    role,
    hasRole,
    isStaff,
    isPatient,
    refreshProfile,
  };
}
