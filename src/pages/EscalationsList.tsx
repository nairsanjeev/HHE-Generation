import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import {
  Clock,
  User,
  Tag,
  ChevronRight,
  Play,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { Escalation } from '../types';
import { AgentStatusViewer, OrchestrationStatus, AgentStatus } from '../components/AgentStatusViewer';

// Initial agent status
const initialAgents: AgentStatus[] = [
  { agentId: 'clinical-context', agentName: 'Clinical Context', status: 'pending' },
  { agentId: 'direct-consequence', agentName: 'Direct Consequence', status: 'pending' },
  { agentId: 'clinical-text', agentName: 'Clinical Text', status: 'pending' },
  { agentId: 'ifu', agentName: 'IFU Reference', status: 'pending' },
  { agentId: 'issue-description', agentName: 'Issue Description', status: 'pending' },
  { agentId: 'zava-data', agentName: 'Zava Data', status: 'pending' },
  { agentId: 'zava-perspective', agentName: 'Zava Perspective', status: 'pending' },
  { agentId: 'relevance-filtering', agentName: 'Relevance Filter', status: 'pending' },
];

export default function EscalationsList() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);
  const [selectedEscalation, setSelectedEscalation] = useState<Escalation | null>(null);
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showAgentStatus, setShowAgentStatus] = useState(false);
  const [orchestrationStatus, setOrchestrationStatus] = useState<OrchestrationStatus>({
    phase: 'idle',
    currentStep: 0,
    totalSteps: 8,
    agents: initialAgents,
    overallProgress: 0,
  });

  // Socket.IO for agent status updates
  useEffect(() => {
    const socket = io('/', { path: '/socket.io' });
    socketRef.current = socket;

    socket.on('generation-started', () => {
      setShowAgentStatus(true);
      setOrchestrationStatus({
        phase: 'initializing',
        currentStep: 0,
        totalSteps: 8,
        agents: initialAgents.map(a => ({ ...a, status: 'pending' as const })),
        overallProgress: 0,
        startTime: Date.now(),
      });
    });

    socket.on('agent-started', (data) => {
      setOrchestrationStatus((prev) => ({
        ...prev,
        phase: 'analyzing',
        currentStep: data.step || prev.currentStep,
        agents: prev.agents.map((a) =>
          a.agentId === data.agentId
            ? { ...a, status: 'running' as const, message: data.message, startTime: Date.now() }
            : a
        ),
        overallProgress: Math.min(95, ((data.step || prev.currentStep) / 8) * 100),
      }));
    });

    socket.on('agent-completed', (data) => {
      setOrchestrationStatus((prev) => ({
        ...prev,
        agents: prev.agents.map((a) =>
          a.agentId === data.agentId
            ? { ...a, status: 'completed' as const, endTime: Date.now(), outputPreview: data.preview }
            : a
        ),
      }));
    });

    socket.on('generation-completed', () => {
      setOrchestrationStatus((prev) => ({
        ...prev,
        phase: 'completed',
        currentStep: 8,
        overallProgress: 100,
        agents: prev.agents.map((a) => ({ ...a, status: 'completed' as const })),
      }));
    });

    socket.on('generation-error', (data) => {
      setOrchestrationStatus((prev) => ({
        ...prev,
        phase: 'error',
        agents: prev.agents.map((a) =>
          a.status === 'running' ? { ...a, status: 'error' as const, message: data.error } : a
        ),
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const { data: escalations, isLoading } = useQuery({
    queryKey: ['escalations'],
    queryFn: async () => {
      const res = await fetch('/api/escalations');
      const data = await res.json();
      return data.data as Escalation[];
    },
  });

  // Select escalation from URL param
  useEffect(() => {
    if (id && escalations) {
      const escalation = escalations.find(e => e.id === id || e.escalationNumber === id);
      if (escalation) {
        setSelectedEscalation(escalation);
      }
    }
  }, [id, escalations]);

  const generateHHEMutation = useMutation({
    mutationFn: async (escalation: Escalation) => {
      const res = await fetch('/api/documents/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ escalation }),
      });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.success && data.data.id) {
        queryClient.invalidateQueries({ queryKey: ['escalations'] });
        navigate(`/documents/${data.data.id}`);
      }
    },
  });

  const handleGenerateHHE = async () => {
    if (!selectedEscalation) return;
    setIsGenerating(true);
    setShowAgentStatus(true);
    
    // Reset orchestration status
    setOrchestrationStatus({
      phase: 'initializing',
      currentStep: 0,
      totalSteps: 8,
      overallProgress: 0,
      agents: initialAgents,
    });
    
    try {
      await generateHHEMutation.mutateAsync(selectedEscalation);
    } finally {
      setIsGenerating(false);
    }
  };

  const filteredEscalations = escalations?.filter(e => {
    if (filterPriority !== 'all' && e.priority !== filterPriority) return false;
    if (filterStatus !== 'all' && e.status !== filterStatus) return false;
    if (searchQuery && !e.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !e.escalationNumber.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  }) || [];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-500 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      case 'low': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-purple-100 text-purple-800';
      case 'assigned': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-amber-100 text-amber-800';
      case 'hhe_draft': return 'bg-orange-100 text-orange-800';
      case 'hhe_review': return 'bg-cyan-100 text-cyan-800';
      case 'hhe_approved': return 'bg-green-100 text-green-800';
      case 'closed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)]">
      {/* Agent Status Viewer Modal */}
      {showAgentStatus && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-auto">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">HHE Document Generation</h2>
              {orchestrationStatus.phase === 'completed' && (
                <button
                  onClick={() => setShowAgentStatus(false)}
                  className="px-4 py-2 bg-zava-red text-white rounded-lg hover:bg-zava-darkred"
                >
                  Continue to Document
                </button>
              )}
            </div>
            <AgentStatusViewer status={orchestrationStatus} isVisible={showAgentStatus} />
          </div>
        </div>
      )}

      {/* Left Panel - Escalations List */}
      <div className={`${selectedEscalation ? 'w-1/2 lg:w-2/5' : 'w-full'} flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden transition-all`}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-xl font-bold text-gray-900">Escalations</h1>
          <p className="text-sm text-gray-500 mt-1">Review and manage safety escalations</p>
        </div>

        {/* Filters */}
        <div className="px-6 py-3 border-b border-gray-100 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search escalations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zava-red focus:border-transparent"
            />
          </div>
          <div className="flex space-x-2">
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zava-red"
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zava-red"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="hhe_draft">HHE Draft</option>
              <option value="hhe_review">HHE Review</option>
            </select>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-6 text-center text-gray-500">Loading escalations...</div>
          ) : filteredEscalations.length === 0 ? (
            <div className="p-6 text-center text-gray-500">No escalations found</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredEscalations.map((escalation) => (
                <div
                  key={escalation.id}
                  onClick={() => {
                    setSelectedEscalation(escalation);
                    navigate(`/escalations/${escalation.id}`);
                  }}
                  className={`px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedEscalation?.id === escalation.id ? 'bg-red-50 border-l-4 border-zava-red' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getPriorityColor(escalation.priority)}`}>
                          {escalation.priority}
                        </span>
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(escalation.status)}`}>
                          {escalation.status.replace('_', ' ')}
                        </span>
                      </div>
                      <h3 className="text-sm font-medium text-gray-900 truncate">
                        {escalation.title}
                      </h3>
                      <div className="mt-1 flex items-center text-xs text-gray-500 space-x-3">
                        <span>{escalation.escalationNumber}</span>
                        <span>•</span>
                        <span>{escalation.productInfo.productName}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel - Escalation Detail */}
      {selectedEscalation && (
        <div className="flex-1 ml-6 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
          {/* Detail Header */}
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getPriorityColor(selectedEscalation.priority)}`}>
                  {selectedEscalation.priority}
                </span>
                <span className="text-sm text-gray-500">{selectedEscalation.escalationNumber}</span>
              </div>
              <h2 className="mt-1 text-lg font-semibold text-gray-900">{selectedEscalation.title}</h2>
            </div>
            <button
              onClick={() => setSelectedEscalation(null)}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Detail Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Product Info */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Product Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Product Name</span>
                  <p className="font-medium text-gray-900">{selectedEscalation.productInfo.productName}</p>
                </div>
                <div>
                  <span className="text-gray-500">Product Code</span>
                  <p className="font-medium text-gray-900">{selectedEscalation.productInfo.productCode}</p>
                </div>
                <div>
                  <span className="text-gray-500">Device Type</span>
                  <p className="font-medium text-gray-900">{selectedEscalation.productInfo.deviceType}</p>
                </div>
                <div>
                  <span className="text-gray-500">Regulatory Class</span>
                  <p className="font-medium text-gray-900">{selectedEscalation.productInfo.regulatoryClass}</p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Description</h3>
              <p className="text-sm text-gray-700 leading-relaxed">{selectedEscalation.description}</p>
            </div>

            {/* Complaint Details */}
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Complaint Details</h3>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-sm text-gray-700 leading-relaxed">{selectedEscalation.complaint.eventDescription}</p>
                <div className="mt-3 flex items-center space-x-4 text-xs text-gray-500">
                  <span>Complaint ID: {selectedEscalation.complaint.complaintId}</span>
                  <span>Reporter: {selectedEscalation.complaint.reporterType}</span>
                </div>
              </div>
            </div>

            {/* Patient Outcome */}
            {selectedEscalation.complaint.patientOutcome && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Patient Outcome</h3>
                <p className="text-sm text-gray-700">{selectedEscalation.complaint.patientOutcome}</p>
              </div>
            )}

            {/* Dates & Assignment */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center text-gray-500 mb-1">
                  <Clock className="w-4 h-4 mr-2" />
                  <span className="text-xs">Due Date</span>
                </div>
                <p className="text-sm font-medium text-gray-900">
                  {new Date(selectedEscalation.dueDate).toLocaleDateString()}
                </p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center text-gray-500 mb-1">
                  <User className="w-4 h-4 mr-2" />
                  <span className="text-xs">Assigned To</span>
                </div>
                <p className="text-sm font-medium text-gray-900">
                  {selectedEscalation.assignedTo.length > 0
                    ? selectedEscalation.assignedTo.join(', ')
                    : 'Unassigned'}
                </p>
              </div>
            </div>

            {/* Tags */}
            {selectedEscalation.tags.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-2">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedEscalation.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                    >
                      <Tag className="w-3 h-3 mr-1" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Actions Footer */}
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            {selectedEscalation.hheDocumentId ? (
              <Link
                to={`/documents/${selectedEscalation.hheDocumentId}`}
                className="w-full flex items-center justify-center px-4 py-3 bg-zava-red text-white font-medium rounded-lg hover:bg-zava-darkred transition-colors"
              >
                <FileText className="w-5 h-5 mr-2" />
                View HHE Document
              </Link>
            ) : (
              <button
                onClick={handleGenerateHHE}
                disabled={isGenerating}
                className="w-full flex items-center justify-center px-4 py-3 bg-zava-red text-white font-medium rounded-lg hover:bg-zava-darkred transition-colors disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Generating HHE...
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 mr-2" />
                    Generate HHE Document
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
