// src/services/fetchInterceptor.ts

import { getNavigate } from './apiErrorHandler';

let isInterceptorSetup = false;

/**
 * Setup global fetch interceptor to catch all API errors
 */
export const setupFetchInterceptor = () => {
    if (isInterceptorSetup) return;
    isInterceptorSetup = true;

    console.log('🌐 Setting up global fetch interceptor...');

    const originalFetch = window.fetch;

    window.fetch = async function (...args) {
        try {
            // Check if online
            if (!navigator.onLine) {
                console.warn('🌐 Browser is offline');
                throw new Error('NETWORK_OFFLINE');
            }

            // Log request - fixed the URL extraction
            let url = 'unknown';
            if (typeof args[0] === 'string') {
                url = args[0];
            } else if (args[0] instanceof Request) {
                url = args[0].url;
            } else if (args[0] instanceof URL) {
                url = args[0].href;
            }
            console.log(`📡 Fetch: ${url}`);

            const response = await originalFetch.apply(this, args);

            // Check for HTTP errors
            if (!response.ok) {
                const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
                (error as any).status = response.status;
                (error as any).response = response;
                throw error;
            }

            return response;
        } catch (error: any) {
            console.error('❌ Fetch error:', error);

            // Handle network errors
            if (
                error.message === 'NETWORK_OFFLINE' ||
                error.message === 'Failed to fetch' ||
                error.message?.includes('NetworkError') ||
                error.message?.includes('network') ||
                !navigator.onLine
            ) {
                // Use the navigate function from apiErrorHandler
                const navigate = getNavigate();
                if (navigate) {
                    console.log('🔀 Redirecting to network-error page from interceptor');
                    setTimeout(() => {
                        navigate('/network-error');
                    }, 100);
                } else {
                    console.log('🔀 Redirecting to network-error page using window.location');
                    setTimeout(() => {
                        window.location.href = '/network-error';
                    }, 100);
                }

                // Return a mock response to prevent unhandled promise rejection
                return new Response(JSON.stringify({ error: 'Network Error' }), {
                    status: 503,
                    headers: { 'Content-Type': 'application/json' },
                });
            }

            // Re-throw for individual handlers
            throw error;
        }
    };

    console.log('✅ Global fetch interceptor setup complete');
};

/**
 * Clean up fetch interceptor
 */
export const cleanupFetchInterceptor = () => {
    isInterceptorSetup = false;
    // Note: Can't restore original fetch easily, but it's fine for dev
    console.log('🧹 Fetch interceptor cleaned up');
};