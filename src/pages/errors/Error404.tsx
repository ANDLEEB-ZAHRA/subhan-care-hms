// src/pages/errors/Error404.tsx

import React from 'react';
import { FileSearch, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import ErrorLayout from './ErrorLayout';

export default function Error404() {
    return (
        <ErrorLayout
            code={404}
            title="Page Not Found"
            message="The page you're looking for doesn't exist or has been moved. Check the URL and try again."
            icon={<FileSearch size={32} className="text-primary-600 dark:text-primary-400" />}
        >
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3 border border-slate-200 dark:border-slate-700">
                <Search size={16} className="text-slate-400 dark:text-slate-500" />
                <code className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                    {window.location.pathname || '/unknown-path'}
                </code>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
                <Link
                    to="/dashboard"
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all duration-200 text-sm font-medium shadow-lg shadow-primary-600/25"
                >
                    Go to Dashboard
                </Link>
            </div>
        </ErrorLayout>
    );
}