// src/pages/dashboard/ContactMessages.tsx

import { useState, useEffect } from 'react';
import { Mail, Search, Trash2, CheckCircle, Clock, XCircle, RefreshCw, MessageSquare, AlertCircle } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Spinner from '../../components/Spinner';
import {
  getContactMessages,
  updateContactMessage,
  deleteContactMessage
} from '../../services/authService';
import { handleApiError } from '../../services/apiErrorHandler';
import { useToast } from '../../hooks/useToast';
import ToastContainer from '../../components/Toast';

interface ContactMessage {
  id: string;
  full_name: string;
  email: string;
  subject: string;
  message: string;
  is_resolved: boolean;
  created_at: string;
}

export default function ContactMessages() {
  const { toasts, addToast, removeToast } = useToast();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'resolved' | 'pending'>('all');
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);

  useEffect(() => {
    loadMessages();
  }, []);

  // Load messages with error handling
  const loadMessages = async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      console.log('Loading messages from public_contact_messages...');
      const data = await getContactMessages();
      console.log('Data received:', data);

      if (data && data.length > 0) {
        setMessages(data);
        addToast('success', `Loaded ${data.length} messages`);
      } else {
        setMessages([]);
        addToast('info', 'No messages found in database');
      }
    } catch (err: any) {
      console.error('Error loading messages:', err);
      const handled = handleApiError(err, 'ContactMessages');
      if (!handled) {
        setError(err.message || 'Failed to load messages');
        addToast('error', `Failed to load messages: ${err.message || 'Unknown error'}`);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    loadMessages(false);
  };

  // Mark message as resolved/unresolved with error handling
  const handleMarkResolved = async (id: string, isResolved: boolean) => {
    try {
      await updateContactMessage(id, isResolved);
      setMessages(prev =>
        prev.map(m => m.id === id ? { ...m, is_resolved: isResolved } : m)
      );
      if (selectedMessage?.id === id) {
        setSelectedMessage(prev => prev ? { ...prev, is_resolved: isResolved } : null);
      }
      addToast('success', isResolved ? 'Message marked as resolved' : 'Message marked as pending');
    } catch (err: any) {
      console.error('Error updating message:', err);
      const handled = handleApiError(err, 'handleMarkResolved');
      if (!handled) {
        addToast('error', `Failed to update message: ${err.message || 'Unknown error'}`);
      }
    }
  };

  // Delete message with error handling
  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this message?')) return;

    try {
      await deleteContactMessage(id);
      setMessages(prev => prev.filter(m => m.id !== id));
      if (selectedMessage?.id === id) {
        setSelectedMessage(null);
      }
      addToast('success', 'Message deleted successfully');
    } catch (err: any) {
      console.error('Error deleting message:', err);
      const handled = handleApiError(err, 'handleDelete');
      if (!handled) {
        addToast('error', `Failed to delete message: ${err.message || 'Unknown error'}`);
      }
    }
  };

  const filteredMessages = messages.filter(m => {
    const searchLower = search.toLowerCase();
    const matchesSearch =
      m.full_name?.toLowerCase().includes(searchLower) ||
      m.email?.toLowerCase().includes(searchLower) ||
      m.subject?.toLowerCase().includes(searchLower) ||
      m.message?.toLowerCase().includes(searchLower);

    const matchesFilter =
      filter === 'all' ||
      (filter === 'resolved' && m.is_resolved) ||
      (filter === 'pending' && !m.is_resolved);

    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: messages.length,
    resolved: messages.filter(m => m.is_resolved).length,
    pending: messages.filter(m => !m.is_resolved).length
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'Invalid date';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'Invalid date';
      return date.toLocaleDateString('en-PK', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return 'Invalid date';
    }
  };

  // Loading state
  if (loading && !refreshing) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" />
          <p className="text-slate-500 text-sm">Loading messages...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-6 p-8">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
            <AlertCircle size={40} className="text-red-500" />
          </div>
          <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-2">
            Something Went Wrong
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            {error}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              variant="primary"
              icon={<RefreshCw size={16} />}
              onClick={handleRefresh}
            >
              Try Again
            </Button>
            <Button
              variant="outline"
              onClick={() => window.location.href = '/dashboard'}
            >
              Go to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Contact Messages</h1>
            <p className="text-slate-500 text-sm mt-1">
              Manage messages from the contact form
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />}
            onClick={handleRefresh}
            disabled={refreshing || loading}
          >
            Refresh
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="flex items-center gap-4">
            <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
              <Mail size={20} className="text-primary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
              <p className="text-sm text-slate-500">Total Messages</p>
            </div>
          </Card>
          <Card className="flex items-center gap-4">
            <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
              <Clock size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{stats.pending}</p>
              <p className="text-sm text-slate-500">Pending</p>
            </div>
          </Card>
          <Card className="flex items-center gap-4">
            <div className="w-10 h-10 bg-secondary-50 rounded-lg flex items-center justify-center">
              <CheckCircle size={20} className="text-secondary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{stats.resolved}</p>
              <p className="text-sm text-slate-500">Resolved</p>
            </div>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email, subject, or message..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-500"
              />
            </div>
            <div className="flex gap-2">
              {[
                { key: 'all', label: 'All' },
                { key: 'pending', label: 'Pending' },
                { key: 'resolved', label: 'Resolved' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setFilter(key as typeof filter)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${filter === key
                    ? 'bg-primary-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Messages List */}
        {filteredMessages.length === 0 ? (
          <Card className="text-center py-12">
            <MessageSquare size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500 text-lg font-medium">
              {messages.length === 0 ? 'No messages in database' : 'No matching messages found'}
            </p>
            <p className="text-slate-400 text-sm mt-1">
              {messages.length === 0
                ? 'Messages from the contact form will appear here'
                : 'Try adjusting your search or filter criteria'}
            </p>
            {messages.length === 0 && (
              <button
                onClick={handleRefresh}
                className="mt-4 text-primary-600 hover:text-primary-700 font-medium inline-flex items-center gap-2"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            )}
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Messages List */}
            <div className="lg:col-span-2">
              <Card padding="none">
                <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
                  {filteredMessages.map(msg => (
                    <div
                      key={msg.id}
                      onClick={() => setSelectedMessage(msg)}
                      className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${selectedMessage?.id === msg.id ? 'bg-primary-50 border-l-4 border-primary-500' : ''
                        }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <p className="font-medium text-slate-800 truncate">{msg.full_name}</p>
                            {msg.is_resolved ? (
                              <span className="px-2 py-0.5 bg-secondary-100 text-secondary-700 text-xs font-medium rounded-full whitespace-nowrap">
                                Resolved
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-medium rounded-full whitespace-nowrap">
                                Pending
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-600 font-medium truncate">{msg.subject}</p>
                          <p className="text-xs text-slate-400 mt-1">{msg.email}</p>
                          {msg.message && (
                            <p className="text-xs text-slate-500 truncate mt-1">
                              {msg.message.substring(0, 80)}
                              {msg.message.length > 80 ? '...' : ''}
                            </p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs text-slate-400">{formatDate(msg.created_at)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Message Detail */}
            <div className="lg:col-span-1">
              {selectedMessage ? (
                <Card>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-slate-800">Message Details</h3>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${selectedMessage.is_resolved
                      ? 'bg-secondary-100 text-secondary-700'
                      : 'bg-amber-100 text-amber-700'
                      }`}>
                      {selectedMessage.is_resolved ? 'Resolved' : 'Pending'}
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider">From</p>
                      <p className="font-medium text-slate-800">{selectedMessage.full_name}</p>
                      <p className="text-sm text-primary-600">{selectedMessage.email}</p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider">Subject</p>
                      <p className="font-medium text-slate-800">{selectedMessage.subject}</p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider">Message</p>
                      <div className="mt-1 p-3 bg-slate-50 rounded-lg border border-slate-100">
                        <p className="text-sm text-slate-600 whitespace-pre-wrap break-words">
                          {selectedMessage.message}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider">Received</p>
                      <p className="text-sm text-slate-600">{formatDate(selectedMessage.created_at)}</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 mt-6 pt-4 border-t border-slate-100">
                    <Button
                      variant={selectedMessage.is_resolved ? 'outline' : 'primary'}
                      size="sm"
                      fullWidth
                      icon={selectedMessage.is_resolved ? <XCircle size={16} /> : <CheckCircle size={16} />}
                      onClick={() => handleMarkResolved(selectedMessage.id, !selectedMessage.is_resolved)}
                    >
                      {selectedMessage.is_resolved ? 'Mark as Pending' : 'Mark as Resolved'}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      fullWidth
                      icon={<Trash2 size={16} />}
                      onClick={() => handleDelete(selectedMessage.id)}
                    >
                      Delete Message
                    </Button>
                  </div>
                </Card>
              ) : (
                <Card className="text-center py-12">
                  <Mail size={48} className="mx-auto text-slate-300 mb-4" />
                  <p className="text-slate-500">Select a message to view details</p>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}