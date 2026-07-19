// src/pages/errors/Error401.tsx

import React from 'react';
import { ShieldAlert, LogIn } from 'lucide-react';
import { Link } from 'react-router-dom';
import ErrorLayout from './ErrorLayout';

export default function Error401() {
    return (
        <ErrorLayout
            code={401}
            title="Unauthorized Access"
            message="You need to be logged in to access this page. Please sign in to continue."
            icon={<ShieldAlert size={32} className="text-primary-600 dark:text-primary-400" />}
        >
            <div className="flex flex-col gap-3">
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                        <strong>Why am I seeing this?</strong> You either:
                    </p>
                    <ul className="text-sm text-amber-600 dark:text-amber-400/80 list-disc list-inside mt-1 space-y-0.5">
                        <li>Are not logged in</li>
                        <li>Your session has expired</li>
                        <li>You don't have the required permissions</li>
                    </ul>
                </div>
                <Link
                    to="/login"
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all duration-200 text-sm font-medium shadow-lg shadow-primary-600/25"
                >
                    <LogIn size={16} />
                    Sign In
                </Link>
            </div>
        </ErrorLayout>
    );
}