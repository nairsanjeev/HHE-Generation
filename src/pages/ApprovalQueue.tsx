import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  User,
  ChevronRight,
  Filter,
  Search,
  MessageSquare,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import { HHEDocument } from '../types';
import { useAuth } from '../hooks/useAuth';

interface ApprovalItem {
  document: HHEDocument;
  requestedAt: string;
  requestedBy: { id: string; name: string };
  priority: 'high' | 'medium' | 'low';
  dueDate: string;
}

export default function ApprovalQueue() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [selectedItem, setSelectedItem] = useState<ApprovalItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  // Fetch approval queue
  const { data: approvalItems, isLoading } = useQuery({
    queryKey: ['approval-queue'],
    queryFn: async () => {
      const res = await fetch('/api/workflow/approvals');
      const data = await res.json();
      return data.data as ApprovalItem[];
    },
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: async (documentId: string) => {
      const res = await fetch(`/api/workflow/approve/${documentId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approverId: user?.id }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-queue'] });
      setSelectedItem(null);
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ documentId, reason }: { documentId: string; reason: string }) => {
      const res = await fetch(`/api/workflow/reject/${documentId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewerId: user?.id, reason }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-queue'] });
      setSelectedItem(null);
      setShowRejectModal(false);
      setRejectionReason('');
    },
  });

  const handleApprove = () => {
    if (selectedItem) {
      approveMutation.mutate(selectedItem.document.id);
    }
  };

  const handleReject = () => {
    if (selectedItem && rejectionReason.trim()) {
      rejectMutation.mutate({ documentId: selectedItem.document.id, reason: rejectionReason });
    }
  };

  const filteredItems = approvalItems?.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return item.document.status === 'in_review';
    if (filter === 'approved') return item.document.status === 'approved';
    if (filter === 'rejected') return item.document.status === 'draft';
    return true;
  }) || [];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getDaysUntilDue = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Approval Queue</h1>
          <p className="text-gray-500 mt-1">Review and approve HHE documents</p>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-500">
            {filteredItems.length} items pending review
          </span>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Pending Review</p>
              <p className="text-2xl font-bold text-gray-900">
                {approvalItems?.filter(i => i.document.status === 'in_review').length || 0}
              </p>
            </div>
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Approved Today</p>
              <p className="text-2xl font-bold text-gray-900">3</p>
            </div>
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Needs Revision</p>
              <p className="text-2xl font-bold text-gray-900">2</p>
            </div>
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <XCircle className="w-5 h-5 text-red-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Due This Week</p>
              <p className="text-2xl font-bold text-gray-900">
                {approvalItems?.filter(i => getDaysUntilDue(i.dueDate) <= 7).length || 0}
              </p>
            </div>
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Calendar className="w-5 h-5 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-1 px-4" aria-label="Tabs">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  filter === tab
                    ? 'border-zava-red text-zava-red'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>
        </div>

        {/* Approval List */}
        <div className="divide-y divide-gray-100">
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">Loading...</div>
          ) : filteredItems.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <FileText className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p>No items in the approval queue</p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const daysUntilDue = getDaysUntilDue(item.dueDate);
              const isOverdue = daysUntilDue < 0;
              const isDueSoon = daysUntilDue <= 3 && daysUntilDue >= 0;

              return (
                <div
                  key={item.document.id}
                  onClick={() => setSelectedItem(item)}
                  className={`px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedItem?.document.id === item.document.id ? 'bg-red-50' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-1">
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getPriorityColor(item.priority)}`}>
                          {item.priority}
                        </span>
                        {isOverdue && (
                          <span className="flex items-center px-2 py-0.5 text-xs font-medium rounded-full bg-red-100 text-red-800">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Overdue
                          </span>
                        )}
                        {isDueSoon && !isOverdue && (
                          <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-amber-100 text-amber-800">
                            Due Soon
                          </span>
                        )}
                      </div>
                      <h3 className="font-medium text-gray-900">{item.document.title}</h3>
                      <div className="mt-1 flex items-center text-sm text-gray-500 space-x-4">
                        <span className="flex items-center">
                          <User className="w-4 h-4 mr-1" />
                          {item.requestedBy.name}
                        </span>
                        <span className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {new Date(item.requestedAt).toLocaleDateString()}
                        </span>
                        <span>
                          v{item.document.version}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Selected Item Actions */}
      {selectedItem && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{selectedItem.document.title}</h3>
              <p className="text-sm text-gray-500 mt-1">
                Submitted by {selectedItem.requestedBy.name} on{' '}
                {new Date(selectedItem.requestedAt).toLocaleDateString()}
              </p>
            </div>
            <Link
              to={`/documents/${selectedItem.document.id}`}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              View Full Document
            </Link>
          </div>

          {/* Document Preview */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6 max-h-64 overflow-y-auto">
            <h4 className="text-sm font-semibold text-gray-700 mb-2">Issue Description</h4>
            <p className="text-sm text-gray-600 leading-relaxed">
              {selectedItem.document.sections?.issueDescription?.content || 'No content'}
            </p>
          </div>

          {/* Approval Actions */}
          <div className="flex items-center justify-end space-x-3">
            <button
              onClick={() => setShowRejectModal(true)}
              disabled={rejectMutation.isPending}
              className="flex items-center px-4 py-2 text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
            >
              <XCircle className="w-4 h-4 mr-2" />
              Request Revision
            </button>
            <button
              onClick={handleApprove}
              disabled={approveMutation.isPending}
              className="flex items-center px-4 py-2 text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              {approveMutation.isPending ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
              ) : (
                <CheckCircle className="w-4 h-4 mr-2" />
              )}
              Approve
            </button>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Request Revision</h3>
            <p className="text-sm text-gray-500 mb-4">
              Please provide a reason for requesting revision. This will be shared with the author.
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter revision notes..."
              className="w-full h-32 px-3 py-2 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-zava-red"
            />
            <div className="flex justify-end space-x-3 mt-4">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectionReason('');
                }}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={!rejectionReason.trim() || rejectMutation.isPending}
                className="px-4 py-2 text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
