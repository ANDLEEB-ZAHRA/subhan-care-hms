// src/pages/errors/ErrorLayout.tsx

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';

interface ErrorLayoutProps {
    title: string;
    message: string;
    code: string | number;
    icon: React.ReactNode;
    children?: React.ReactNode;
}

export default function ErrorLayout({ title, message, code, icon, children }: ErrorLayoutProps) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4">
            <div className="w-full max-w-lg">
                {/* Error Card */}
                <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                    {/* Header with gradient */}
                    <div className="relative h-3 bg-gradient-to-r from-primary-500 via-primary-600 to-primary-700" />

                    <div className="p-8">
                        {/* Error Code */}
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-4">
                                <div className="p-3 rounded-xl bg-primary-50 dark:bg-primary-900/30">
                                    {icon}
                                </div>
                                <span className="text-4xl font-bold text-primary-600 dark:text-primary-400">
                                    {code}
                                </span>
                            </div>
                            <span className="text-xs font-mono text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-700 px-3 py-1 rounded-full">
                                {typeof code === 'number' ? `HTTP ${code}` : code}
                            </span>
                        </div>

                        {/* Title & Message */}
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
                            {title}
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 mb-6">
                            {message}
                        </p>

                        {/* Children / Additional Content */}
                        {children && (
                            <div className="mb-6">
                                {children}
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex flex-col sm:flex-row gap-3 mt-2">
                            <button
                                onClick={() => window.history.back()}
                                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200 text-sm font-medium"
                            >
                                <ArrowLeft size={16} />
                                Go Back
                            </button>
                            <Link
                                to="/dashboard"
                                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all duration-200 text-sm font-medium shadow-lg shadow-primary-600/25 hover:shadow-primary-600/40"
                            >
                                <Home size={16} />
                                Back to Dashboard
                            </Link>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="px-8 py-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
                        <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
                            <span>Subhan Care HMS</span>
                            <span>v1.0.0</span>
                        </div>
                    </div>
                </div>

                {/* Branding */}
                <div className="mt-4 text-center text-sm text-slate-400 dark:text-slate-500">
                    <span className="font-medium text-primary-600 dark:text-primary-400">Subhan Care</span>
                    {' '}· Hospital Management System
                </div>
            </div>
        </div>
    );
}