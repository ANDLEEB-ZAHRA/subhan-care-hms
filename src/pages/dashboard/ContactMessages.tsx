import { useState, useEffect } from 'react';
import { Mail, Search, Trash2, CheckCircle, Clock, XCircle, RefreshCw } from 'lucide-react';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Spinner from '../../components/Spinner';
import { getContactMessages, updateContactMessage, deleteContactMessage } from '../../services/authService';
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
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'resolved' | 'pending'>('all');
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);

  useEffect(() => {
    loadMessages();
  }, []);

  const loadMessages = async () => {
    setLoading(true);
    try {
      const data = await getContactMessages();
      setMessages(data || []);
    } catch (err) {
      addToast('error', 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkResolved = async (id: string, isResolved: boolean) => {
    try {
      await updateContactMessage(id, isResolved);
      setMessages(prev =>
        prev.map(m => m.id === id ? { ...m, is_resolved: isResolved } : m)
      );
      addToast('success', isResolved ? 'Message marked as resolved' : 'Message marked as pending');
    } catch (err) {
      addToast('error', 'Failed to update message');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this message?')) return;
    try {
      await deleteContactMessage(id);
      setMessages(prev => prev.filter(m => m.id !== id));
      setSelectedMessage(null);
      addToast('success', 'Message deleted');
    } catch (err) {
      addToast('error', 'Failed to delete message');
    }
  };

  const filteredMessages = messages.filter(m => {
    const matchesSearch =
      m.full_name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.subject.toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      filter === 'all' ||
      (filter === 'resolved' && m.is_resolved) ||
      (filter === 'pending' && !m.is_resolved);
    return matchesSearch && matchesFilter;
  });

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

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
          <button
            onClick={loadMessages}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="flex items-center gap-4">
            <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
              <Mail size={20} className="text-primary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{messages.length}</p>
              <p className="text-sm text-slate-500">Total Messages</p>
            </div>
          </Card>
          <Card className="flex items-center gap-4">
            <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center">
              <Clock size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{messages.filter(m => !m.is_resolved).length}</p>
              <p className="text-sm text-slate-500">Pending</p>
            </div>
          </Card>
          <Card className="flex items-center gap-4">
            <div className="w-10 h-10 bg-secondary-50 rounded-lg flex items-center justify-center">
              <CheckCircle size={20} className="text-secondary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-800">{messages.filter(m => m.is_resolved).length}</p>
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
                placeholder="Search by name, email, or subject..."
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
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                    filter === key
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
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : filteredMessages.length === 0 ? (
          <Card className="text-center py-12">
            <Mail size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500">No messages found</p>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Messages List */}
            <div className="lg:col-span-2">
              <Card padding="none">
                <div className="divide-y divide-slate-100">
                  {filteredMessages.map(msg => (
                    <div
                      key={msg.id}
                      onClick={() => setSelectedMessage(msg)}
                      className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                        selectedMessage?.id === msg.id ? 'bg-primary-50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium text-slate-800 truncate">{msg.full_name}</p>
                            {msg.is_resolved ? (
                              <span className="px-2 py-0.5 bg-secondary-100 text-secondary-700 text-xs font-medium rounded-full">
                                Resolved
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-medium rounded-full">
                                Pending
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-600 font-medium truncate">{msg.subject}</p>
                          <p className="text-xs text-slate-400 mt-1">{msg.email}</p>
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
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      selectedMessage.is_resolved ? 'bg-secondary-100 text-secondary-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {selectedMessage.is_resolved ? 'Resolved' : 'Pending'}
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-slate-500 uppercase">From</p>
                      <p className="font-medium text-slate-800">{selectedMessage.full_name}</p>
                      <p className="text-sm text-primary-600">{selectedMessage.email}</p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 uppercase">Subject</p>
                      <p className="font-medium text-slate-800">{selectedMessage.subject}</p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 uppercase">Message</p>
                      <p className="text-sm text-slate-600 whitespace-pre-wrap">{selectedMessage.message}</p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500 uppercase">Received</p>
                      <p className="text-sm text-slate-600">{formatDate(selectedMessage.created_at)}</p>
                    </div>
                  </div>

                  <div className="flex gap-2 mt-6 pt-4 border-t border-slate-100">
                    <Button
                      variant={selectedMessage.is_resolved ? 'outline' : 'primary'}
                      size="sm"
                      fullWidth
                      icon={selectedMessage.is_resolved ? <XCircle size={16} /> : <CheckCircle size={16} />}
                      onClick={() => handleMarkResolved(selectedMessage.id, !selectedMessage.is_resolved)}
                    >
                      {selectedMessage.is_resolved ? 'Mark Pending' : 'Mark Resolved'}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      icon={<Trash2 size={16} />}
                      onClick={() => handleDelete(selectedMessage.id)}
                    >
                      Delete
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
