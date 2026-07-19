// src/pages/errors/Error403.tsx

import React from 'react';
import { Lock, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import ErrorLayout from './ErrorLayout';

export default function Error403() {
    return (
        <ErrorLayout
            code={403}
            title="Access Forbidden"
            message="You don't have permission to access this page. Please contact your administrator if you believe this is an error."
            icon={<Lock size={32} className="text-red-500 dark:text-red-400" />}
        >
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
                <div className="flex items-start gap-3">
                    <AlertTriangle size={18} className="text-red-500 dark:text-red-400 mt-0.5 shrink-0" />
                    <div>
                        <p className="text-sm font-medium text-red-700 dark:text-red-400">
                            Role-based access is enforced
                        </p>
                        <p className="text-sm text-red-600 dark:text-red-400/80 mt-0.5">
                            Your current role doesn't have permission to view this page.
                        </p>
                    </div>
                </div>
            </div>
            <Link
                to="/dashboard"
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all duration-200 text-sm font-medium shadow-lg shadow-primary-600/25"
            >
                Return to Dashboard
            </Link>
        </ErrorLayout>
    );
}