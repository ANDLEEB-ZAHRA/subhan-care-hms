// src/pages/errors/ErrorNoSearch.tsx

import React from 'react';
import { Search, FilterX } from 'lucide-react';
import ErrorLayout from './ErrorLayout';

interface ErrorNoSearchProps {
    searchQuery?: string;
    onClearSearch?: () => void;
    onBack?: () => void;
}

export default function ErrorNoSearch({
    searchQuery = "",
    onClearSearch,
    onBack,
}: ErrorNoSearchProps) {
    return (
        <ErrorLayout
            code="NO RESULTS"
            title="No Results Found"
            message={`We couldn't find any matches for your search. Try adjusting your search terms or filters.`}
            icon={<Search size={32} className="text-slate-400 dark:text-slate-500" />}
        >
            <div className="flex flex-col gap-3">
                {searchQuery && (
                    <div className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500 dark:text-slate-400">
                                Search query: <code className="font-mono text-slate-700 dark:text-slate-300">{searchQuery}</code>
                            </span>
                            {onClearSearch && (
                                <button
                                    onClick={onClearSearch}
                                    className="text-xs text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium flex items-center gap-1"
                                >
                                    <FilterX size={14} />
                                    Clear filters
                                </button>
                            )}
                        </div>
                    </div>
                )}
                <div className="flex flex-col sm:flex-row gap-3">
                    {onClearSearch && (
                        <button
                            onClick={onClearSearch}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all duration-200 text-sm font-medium shadow-lg shadow-primary-600/25"
                        >
                            <FilterX size={16} />
                            Clear Filters
                        </button>
                    )}
                    {onBack && (
                        <button
                            onClick={onBack}
                            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-200 text-sm font-medium"
                        >
                            Go Back
                        </button>
                    )}
                </div>
            </div>
        </ErrorLayout>
    );
}