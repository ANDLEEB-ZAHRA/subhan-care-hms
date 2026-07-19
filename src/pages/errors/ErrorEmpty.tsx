// src/pages/errors/ErrorEmpty.tsx

import React from 'react';
import { Inbox, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import ErrorLayout from './ErrorLayout';

interface ErrorEmptyProps {
    title?: string;
    message?: string;
    actionText?: string;
    actionLink?: string;
    icon?: React.ReactNode;
}

export default function ErrorEmpty({
    title = "No Data Available",
    message = "There's nothing to display here yet. Start by adding your first item.",
    actionText = "Add New",
    actionLink = "#",
    icon,
}: ErrorEmptyProps) {
    return (
        <ErrorLayout
            code="EMPTY"
            title={title}
            message={message}
            icon={icon || <Inbox size={32} className="text-slate-400 dark:text-slate-500" />}
        >
            <div className="flex flex-col gap-3">
                <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center">
                    <div className="flex flex-col items-center gap-3">
                        <Inbox size={40} className="text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            No items found. Get started by creating one.
                        </p>
                    </div>
                </div>
                {actionLink !== "#" && (
                    <Link
                        to={actionLink}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all duration-200 text-sm font-medium shadow-lg shadow-primary-600/25"
                    >
                        <Plus size={16} />
                        {actionText}
                    </Link>
                )}
            </div>
        </ErrorLayout>
    );
}