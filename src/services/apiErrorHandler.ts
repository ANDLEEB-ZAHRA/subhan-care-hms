// src/services/apiErrorHandler.ts

import { NavigateFunction } from 'react-router-dom';

let navigateFn: NavigateFunction | null = null;

export const setNavigate = (navigate: NavigateFunction) => {
    navigateFn = navigate;
};

export const getNavigate = () => navigateFn;

/**
 * Handle API errors and redirect to appropriate error page
 */
export const handleApiError = (error: any, context?: string) => {
    console.error(`❌ API Error in ${context || 'unknown'}:`, error);

    // Check if browser is offline
    if (!navigator.onLine) {
        console.log('🌐 Network is offline, redirecting to network-error page');
        redirectTo('/network-error');
        return true;
    }

    // Check error message for network issues
    const errorMessage = error?.message?.toLowerCase() || '';

    if (
        errorMessage.includes('failed to fetch') ||
        errorMessage.includes('networkerror') ||
        errorMessage.includes('network') ||
        errorMessage.includes('econnaborted') ||
        errorMessage.includes('err_network') ||
        errorMessage.includes('offline') ||
        errorMessage.includes('timeout') ||
        errorMessage.includes('internet')
    ) {
        console.log('🌐 Network error detected, redirecting to network-error page');
        redirectTo('/network-error');
        return true;
    }

    // Check for 401 Unauthorized
    if (
        error?.status === 401 ||
        error?.code === 'PGRST301' ||
        errorMessage.includes('401') ||
        errorMessage.includes('unauthorized') ||
        errorMessage.includes('unauthenticated')
    ) {
        console.log('🔒 Unauthorized access, redirecting to 401 page');
        redirectTo('/unauthorized');
        return true;
    }

    // Check for 403 Forbidden
    if (
        error?.status === 403 ||
        error?.code === 'PGRST403' ||
        errorMessage.includes('403') ||
        errorMessage.includes('forbidden') ||
        errorMessage.includes('permission denied') ||
        errorMessage.includes('access denied')
    ) {
        console.log('🚫 Forbidden access, redirecting to 403 page');
        redirectTo('/forbidden');
        return true;
    }

    // Check for 404 Not Found
    if (
        error?.status === 404 ||
        error?.code === 'PGRST404' ||
        errorMessage.includes('404') ||
        errorMessage.includes('not found')
    ) {
        console.log('📄 Resource not found, redirecting to 404 page');
        redirectTo('/404');
        return true;
    }

    // Check for 500 Server Error
    if (
        error?.status === 500 ||
        error?.code === 'PGRST500' ||
        errorMessage.includes('500') ||
        errorMessage.includes('internal server') ||
        errorMessage.includes('server error')
    ) {
        console.log('⚠️ Server error, redirecting to 500 page');
        redirectTo('/error-500');
        return true;
    }

    // Check for Supabase specific errors
    if (error?.code) {
        const code = String(error.code);
        if (code.startsWith('42')) {
            console.log('⚠️ Database error, redirecting to 500 page');
            redirectTo('/error-500');
            return true;
        }
    }

    // Check for validation errors (400)
    if (error?.status === 400 || errorMessage.includes('400') || errorMessage.includes('bad request')) {
        console.log('📝 Bad request, redirecting to 404 page');
        redirectTo('/404');
        return true;
    }

    // Default: show network error for unknown errors
    console.log('❓ Unknown error, redirecting to network-error page');
    redirectTo('/network-error');
    return true;
};

const redirectTo = (path: string) => {
    // Use navigate function if available, otherwise use window.location
    if (navigateFn) {
        console.log(`🔀 Redirecting to: ${path}`);
        navigateFn(path);
    } else {
        console.log(`🔀 Redirecting to: ${path} (using window.location)`);
        window.location.href = path;
    }
};

// Helper to check if error is network related
export const isNetworkError = (error: any): boolean => {
    if (!navigator.onLine) return true;

    const message = error?.message?.toLowerCase() || '';
    return (
        message.includes('failed to fetch') ||
        message.includes('networkerror') ||
        message.includes('network') ||
        message.includes('offline') ||
        message.includes('timeout') ||
        message.includes('internet')
    );
};

// Helper to get error status
export const getErrorStatus = (error: any): number | null => {
    if (error?.status) return error.status;
    if (error?.code) {
        const code = String(error.code);
        if (code.startsWith('PGRST')) {
            const status = parseInt(code.replace('PGRST', ''));
            if (!isNaN(status)) return status;
        }
    }
    return null;
};