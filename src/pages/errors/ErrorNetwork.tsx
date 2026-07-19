// src/pages/errors/ErrorNetwork.tsx

import React, { useState } from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import ErrorLayout from './ErrorLayout';

export default function ErrorNetwork() {
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRetry = () => {
        setIsRefreshing(true);
        setTimeout(() => {
            window.location.reload();
        }, 500);
    };

    return (
        <ErrorLayout
            code="NETWORK"
            title="Network Connection Error"
            message="Unable to connect to the server. Please check your internet connection and try again."
            icon={<WifiOff size={32} className="text-amber-500 dark:text-amber-400" />}
        >
            <div className="flex flex-col gap-4">
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
                    <div className="flex items-start gap-3">
                        <Wifi size={18} className="text-amber-500 dark:text-amber-400 mt-0.5 shrink-0" />
                        <div>
                            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                                Connection Issues
                            </p>
                            <ul className="text-sm text-amber-600 dark:text-amber-400/80 list-disc list-inside mt-1 space-y-0.5">
                                <li>Check your internet connection</li>
                                <li>Ensure you're connected to the network</li>
                                <li>Try switching networks (Wi-Fi/Mobile)</li>
                                <li>Contact your network administrator</li>
                            </ul>
                        </div>
                    </div>
                </div>
                <button
                    onClick={handleRetry}
                    disabled={isRefreshing}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-all duration-200 text-sm font-medium shadow-lg shadow-primary-600/25 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                    <RefreshCw size={16} className={`${isRefreshing ? 'animate-spin' : ''}`} />
                    {isRefreshing ? 'Connecting...' : 'Retry Connection'}
                </button>
            </div>
        </ErrorLayout>
    );
}