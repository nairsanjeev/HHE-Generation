import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Search,
  Filter,
  Clock,
  CheckCircle,
  AlertTriangle,
  Edit3,
  Eye,
  ChevronRight,
  Calendar,
  User,
  Building2,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { HHEDocument } from '../types';

export default function DocumentsList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterProduct, setFilterProduct] = useState('all');
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editingTitleValue, setEditingTitleValue] = useState('');

  const { data: documents, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      const res = await fetch('/api/documents');
      const data = await res.json();
      return data.data as HHEDocument[];
    },
  });

  // Mutation for updating document title
  const updateTitleMutation = useMutation({
    mutationFn: async ({ id, title }: { id: string; title: string }) => {
      const res = await fetch(`/api/documents/${id}/title`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) throw new Error('Failed to update title');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      setEditingTitleId(null);
      setEditingTitleValue('');
    },
  });

  const handleStartEditTitle = (e: React.MouseEvent, doc: HHEDocument) => {
    e.stopPropagation();
    setEditingTitleId(doc.id);
    setEditingTitleValue(doc.title || '');
  };

  const handleSaveTitle = (e: React.MouseEvent, docId: string) => {
    e.stopPropagation();
    if (editingTitleValue.trim()) {
      updateTitleMutation.mutate({ id: docId, title: editingTitleValue.trim() });
    }
  };

  const handleCancelEditTitle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingTitleId(null);
    setEditingTitleValue('');
  };

  const filteredDocuments = documents?.filter((doc) => {
    // Status filter
    if (filterStatus !== 'all' && doc.status !== filterStatus) return false;
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesTitle = doc.title?.toLowerCase().includes(query);
      const matchesNumber = doc.documentNumber?.toLowerCase().includes(query);
      const matchesProduct = doc.productInfo?.productName?.toLowerCase().includes(query);
      if (!matchesTitle && !matchesNumber && !matchesProduct) return false;
    }
    
    // Product filter
    if (filterProduct !== 'all' && doc.productInfo?.productName !== filterProduct) return false;
    
    return true;
  }) || [];

  // Get unique products for filter dropdown
  const uniqueProducts = [...new Set(documents?.map((d) => d.productInfo?.productName).filter(Boolean) || [])];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle className="w-3 h-3 mr-1" />
            Approved
          </span>
        );
      case 'pending_review':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
            <Clock className="w-3 h-3 mr-1" />
            Pending Review
          </span>
        );
      case 'revision_required':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Revision Required
          </span>
        );
      case 'draft':
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            <Edit3 className="w-3 h-3 mr-1" />
            Draft
          </span>
        );
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">HHE Documents</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and manage all Health Hazard Evaluation documents
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-500">
            {filteredDocuments.length} document{filteredDocuments.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by title, document number, or product..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zava-red focus:border-transparent"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zava-red"
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="pending_review">Pending Review</option>
              <option value="revision_required">Revision Required</option>
              <option value="approved">Approved</option>
            </select>
          </div>

          {/* Product Filter */}
          <select
            value={filterProduct}
            onChange={(e) => setFilterProduct(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zava-red"
          >
            <option value="all">All Products</option>
            {uniqueProducts.map((product) => (
              <option key={product} value={product}>
                {product}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Documents List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-zava-red mx-auto"></div>
            <p className="mt-4 text-sm text-gray-500">Loading documents...</p>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-gray-300 mx-auto" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">No documents found</h3>
            <p className="mt-2 text-sm text-gray-500">
              {searchQuery || filterStatus !== 'all' || filterProduct !== 'all'
                ? 'Try adjusting your filters'
                : 'Generate HHE documents from the Escalations page'}
            </p>
            <Link
              to="/escalations"
              className="mt-4 inline-flex items-center px-4 py-2 bg-zava-red text-white rounded-lg hover:bg-zava-darkred transition-colors"
            >
              Go to Escalations
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredDocuments.map((doc) => (
              <div
                key={doc.id}
                onClick={() => navigate(`/documents/${doc.id}`)}
                className="p-6 hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    {/* Document Header */}
                    <div className="flex items-center space-x-3 mb-2">
                      <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5 text-zava-red" />
                      </div>
                      <div className="flex-1 min-w-0">
                        {editingTitleId === doc.id ? (
                          <div className="flex items-center space-x-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="text"
                              value={editingTitleValue}
                              onChange={(e) => setEditingTitleValue(e.target.value)}
                              className="flex-1 px-2 py-1 text-base font-semibold text-gray-900 border border-zava-red rounded focus:outline-none focus:ring-2 focus:ring-zava-red"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleSaveTitle(e as unknown as React.MouseEvent, doc.id);
                                } else if (e.key === 'Escape') {
                                  handleCancelEditTitle(e as unknown as React.MouseEvent);
                                }
                              }}
                            />
                            <button
                              onClick={(e) => handleSaveTitle(e, doc.id)}
                              className="p-1 text-green-600 hover:bg-green-50 rounded"
                              title="Save"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={handleCancelEditTitle}
                              className="p-1 text-gray-400 hover:bg-gray-100 rounded"
                              title="Cancel"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center group">
                            <h3 className="text-base font-semibold text-gray-900 truncate">
                              {doc.title || 'Untitled Document'}
                            </h3>
                            <button
                              onClick={(e) => handleStartEditTitle(e, doc)}
                              className="ml-2 p-1 text-gray-400 hover:text-zava-red hover:bg-red-50 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                              title="Edit Title"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        <p className="text-sm text-gray-500">{doc.documentNumber}</p>
                      </div>
                    </div>

                    {/* Document Meta */}
                    <div className="ml-13 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                      {doc.productInfo?.productName && (
                        <div className="flex items-center">
                          <Building2 className="w-4 h-4 mr-1" />
                          {doc.productInfo.productName}
                        </div>
                      )}
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        Created: {formatDate(doc.createdAt?.toString())}
                      </div>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        Modified: {formatDate(doc.updatedAt?.toString())}
                      </div>
                      {doc.createdBy && (
                        <div className="flex items-center">
                          <User className="w-4 h-4 mr-1" />
                          {doc.createdBy}
                        </div>
                      )}
                    </div>

                    {/* Escalation Reference */}
                    {doc.escalationId && (
                      <div className="ml-13 mt-2">
                        <span className="text-xs text-gray-400">
                          Escalation: {doc.escalationId}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Right Side - Status & Actions */}
                  <div className="flex items-center space-x-4 ml-4">
                    {getStatusBadge(doc.status)}
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/documents/${doc.id}`);
                        }}
                        className="p-2 text-gray-400 hover:text-zava-red hover:bg-red-50 rounded-lg transition-colors"
                        title="Edit Document"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          // Could open preview modal
                          navigate(`/documents/${doc.id}`);
                        }}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="View Document"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <ChevronRight className="w-5 h-5 text-gray-300" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Stats */}
      {documents && documents.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <div className="text-2xl font-bold text-gray-900">{documents.length}</div>
            <div className="text-sm text-gray-500">Total Documents</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <div className="text-2xl font-bold text-amber-600">
              {documents.filter((d) => d.status === 'pending_approval').length}
            </div>
            <div className="text-sm text-gray-500">Pending Review</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <div className="text-2xl font-bold text-green-600">
              {documents.filter((d) => d.status === 'approved').length}
            </div>
            <div className="text-sm text-gray-500">Approved</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <div className="text-2xl font-bold text-red-600">
              {documents.filter((d) => d.status === 'rejected').length}
            </div>
            <div className="text-sm text-gray-500">Need Revision</div>
          </div>
        </div>
      )}
    </div>
  );
}
