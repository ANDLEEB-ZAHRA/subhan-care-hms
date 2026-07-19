// src/pages/errors/Error500.tsx

import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import ErrorLayout from './ErrorLayout';

export default function Error500() {
    const handleRefresh = () => {
        window.location.reload();
    };

    return (
        <ErrorLayout
            code={500}
            title="Internal Server Error"
            message="Something went wrong on our end. We're working to fix this issue. Please try again later."
            icon={<AlertCircle size={32} className="text-red-500 dark:text-red-400" />}
        >
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                <p className="text-sm text-red-700 dark:text-red-400">
                    <strong>Error Reference:</strong> You can try refreshing the page or contact support if the issue persists.
                </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
                <button
                    onClick={handleRefresh}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all duration-200 text-sm font-medium shadow-lg shadow-primary-600/25"
                >
                    <RefreshCw size={16} />
                    Try Again
                </button>
                <button
                    onClick={() => window.location.href = '/dashboard'}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200 text-sm font-medium"
                >
                    Go to Dashboard
                </button>
            </div>
        </ErrorLayout>
    );
}