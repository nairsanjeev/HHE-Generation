import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import {
  Save,
  Send,
  MessageSquare,
  Clock,
  CheckCircle,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Edit3,
  Eye,
  RefreshCw,
  Sparkles,
  FileText,
  ArrowLeft,
  Maximize2,
  Minimize2,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  AlignLeft,
  X,
  FileDown,
  Pencil,
  Check,
  UserCheck,
  XCircle,
  Shield,
  Brain,
  Star,
} from 'lucide-react';
import { HHEDocument } from '../types';
import { useAuth } from '../hooks/useAuth';
import { AgentStatusViewer, OrchestrationStatus, AgentStatus } from '../components/AgentStatusViewer';
import AIChatPanel from '../components/AIChatPanel';
import WordEditor from '../components/WordEditor';
import { downloadWordDocument } from '../services/wordExportService';
import FeedbackPanel, { AIGeneratedBadge } from '../components/FeedbackPanel';
import LearningsDrawer from '../components/LearningsDrawer';
import type { SectionRating, LearningInsight } from '../types/rlhf';

interface CollaboratorPresence {
  userId: string;
  name: string;
  avatar?: string;
  activeSection?: string;
  cursor?: { x: number; y: number };
}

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

// Main Document Editor component - no CopilotKit dependency
export default function DocumentEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const socketRef = useRef<Socket | null>(null);

  const [activeSection, setActiveSection] = useState<keyof HHEDocument['sections'] | null>('issueDescription');
  const [editMode, setEditMode] = useState<'edit' | 'view'>('edit');
  const [showComments, setShowComments] = useState(false);
  const [showCopilotChat, setShowCopilotChat] = useState(false);
  const [collaborators, setCollaborators] = useState<CollaboratorPresence[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['issueDescription', 'clinicalContext']));
  const [fullScreenSection, setFullScreenSection] = useState<string | null>(null);
  const [showWordEditor, setShowWordEditor] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editingTitleValue, setEditingTitleValue] = useState('');
  const editorRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  
  // Agent orchestration status
  const [orchestrationStatus, setOrchestrationStatus] = useState<OrchestrationStatus>({
    phase: 'idle',
    currentStep: 0,
    totalSteps: 8,
    agents: initialAgents,
    overallProgress: 0,
  });
  const [showAgentStatus, setShowAgentStatus] = useState(false);

  // RLHF (Reinforcement Learning with Human Feedback) state
  const [showLearningsDrawer, setShowLearningsDrawer] = useState(false);
  const [showFeedbackPanel, setShowFeedbackPanel] = useState<string | null>(null); // sectionKey or null
  const [sectionLearnings, setSectionLearnings] = useState<Record<string, LearningInsight[]>>({});
  const [sectionRatings, setSectionRatings] = useState<Record<string, number>>({});
  const [originalSectionContent, setOriginalSectionContent] = useState<Record<string, string>>({});
  // Fetch document
  const { data: document, isLoading, error } = useQuery({
    queryKey: ['document', id],
    queryFn: async () => {
      const res = await fetch(`/api/documents/${id}`);
      if (!res.ok) throw new Error('Document not found');
      const data = await res.json();
      return data.data as HHEDocument;
    },
  });

  // Local document state for editing
  const [localDoc, setLocalDoc] = useState<HHEDocument | null>(null);

  useEffect(() => {
    if (document && !localDoc) {
      setLocalDoc(document);
    }
  }, [document]);

  // Socket.IO connection for real-time collaboration
  useEffect(() => {
    if (!id || !user) return;

    const socket = io('/', { path: '/socket.io' });
    socketRef.current = socket;

    socket.emit('join-document', { documentId: id, user });

    socket.on('user-joined', (data) => {
      setCollaborators((prev) => {
        if (prev.find((c) => c.userId === data.user.id)) return prev;
        return [...prev, { userId: data.user.id, name: data.user.name, avatar: data.user.avatar }];
      });
    });

    socket.on('user-left', (data) => {
      setCollaborators((prev) => prev.filter((c) => c.userId !== data.userId));
    });

    socket.on('document-updated', (data) => {
      if (data.userId !== user.id) {
        setLocalDoc(data.document);
      }
    });

    socket.on('cursor-update', (data) => {
      setCollaborators((prev) =>
        prev.map((c) =>
          c.userId === data.userId ? { ...c, activeSection: data.section, cursor: data.cursor } : c
        )
      );
    });

    socket.on('new-comment', (data) => {
      if (localDoc) {
        setLocalDoc((prev) => {
          if (!prev) return prev;
          const section = data.sectionKey as keyof HHEDocument['sections'];
          return {
            ...prev,
            sections: {
              ...prev.sections,
              [section]: {
                ...prev.sections[section],
                comments: [...(prev.sections[section]?.comments || []), data.comment],
              },
            },
          };
        });
      }
    });

    // Orchestration status events
    socket.on('generation-started', (_data) => {
      setShowAgentStatus(true);
      setOrchestrationStatus({
        phase: 'initializing',
        currentStep: 0,
        totalSteps: 8,
        agents: initialAgents,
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

    socket.on('generation-completed', (_data) => {
      setOrchestrationStatus((prev) => ({
        ...prev,
        phase: 'completed',
        currentStep: 8,
        overallProgress: 100,
        agents: prev.agents.map((a) => ({ ...a, status: 'completed' as const })),
      }));
      // Refresh the document
      queryClient.invalidateQueries({ queryKey: ['document', id] });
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
      socket.emit('leave-document', { documentId: id, userId: user.id });
      socket.disconnect();
    };
  }, [id, user, queryClient]);

  // Save document mutation
  const saveMutation = useMutation({
    mutationFn: async (doc: HHEDocument) => {
      const res = await fetch(`/api/documents/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(doc),
      });
      return res.json();
    },
    onSuccess: () => {
      setLastSaved(new Date());
      queryClient.invalidateQueries({ queryKey: ['document', id] });
      // Emit to other collaborators
      socketRef.current?.emit('document-change', { documentId: id, document: localDoc, userId: user?.id });
    },
  });

  // Update title mutation
  const updateTitleMutation = useMutation({
    mutationFn: async (title: string) => {
      const res = await fetch(`/api/documents/${id}/title`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) throw new Error('Failed to update title');
      return res.json();
    },
    onSuccess: (data) => {
      setIsEditingTitle(false);
      setEditingTitleValue('');
      queryClient.invalidateQueries({ queryKey: ['document', id] });
      if (data.data && localDoc) {
        setLocalDoc({ ...localDoc, title: data.data.title });
      }
    },
  });

  const handleStartEditTitle = () => {
    setIsEditingTitle(true);
    setEditingTitleValue(localDoc?.title || '');
  };

  const handleSaveTitle = () => {
    if (editingTitleValue.trim()) {
      updateTitleMutation.mutate(editingTitleValue.trim());
    }
  };

  const handleCancelEditTitle = () => {
    setIsEditingTitle(false);
    setEditingTitleValue('');
  };

  // RLHF: Track original content when document loads for modification tracking
  useEffect(() => {
    if (localDoc && Object.keys(originalSectionContent).length === 0) {
      const originalContent: Record<string, string> = {};
      Object.entries(localDoc.sections).forEach(([key, section]) => {
        originalContent[key] = section.content || '';
      });
      setOriginalSectionContent(originalContent);
    }
  }, [localDoc, originalSectionContent]);

  // RLHF: Fetch learnings for a section
  const fetchSectionLearnings = useCallback(async (sectionKey: string) => {
    try {
      const res = await fetch(`/api/rlhf/learnings/${sectionKey}`);
      const data = await res.json();
      if (data.success) {
        setSectionLearnings((prev) => ({ ...prev, [sectionKey]: data.data }));
      }
    } catch (error) {
      console.error('Error fetching section learnings:', error);
    }
  }, []);

  // RLHF: Submit rating for a section
  const handleSubmitRating = useCallback(async (
    sectionKey: string,
    rating: number,
    categories: SectionRating['ratingCategories'],
    comment?: string
  ) => {
    if (!localDoc || !user) return;

    try {
      const section = localDoc.sections[sectionKey as keyof typeof localDoc.sections];
      await fetch('/api/rlhf/rating', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
          'x-user-name': user.name,
        },
        body: JSON.stringify({
          documentId: localDoc.id,
          sectionKey,
          sectionTitle: sectionLabels[sectionKey] || sectionKey,
          originalContent: section?.content || '',
          rating,
          ratingCategories: categories,
          comment,
          feedbackType: 'rating',
        }),
      });

      // Update local rating
      setSectionRatings((prev) => ({ ...prev, [sectionKey]: rating }));
      setShowFeedbackPanel(null);
    } catch (error) {
      console.error('Error submitting rating:', error);
    }
  }, [localDoc, user]);

  // RLHF: Submit feedback when section content is modified
  const submitSectionModificationFeedback = useCallback(async (
    sectionKey: string,
    originalContent: string,
    modifiedContent: string
  ) => {
    if (!localDoc || !user || originalContent === modifiedContent) return;

    try {
      await fetch('/api/rlhf/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
          'x-user-name': user.name,
        },
        body: JSON.stringify({
          documentId: localDoc.id,
          sectionKey,
          sectionTitle: sectionLabels[sectionKey] || sectionKey,
          originalContent,
          modifiedContent,
          feedbackType: 'modification',
        }),
      });
    } catch (error) {
      console.error('Error submitting modification feedback:', error);
    }
  }, [localDoc, user]);

  // Auto-save
  const handleSave = useCallback(async () => {
    if (!localDoc) return;
    setIsSaving(true);
    try {
      // RLHF: Submit feedback for any modified sections before saving
      for (const [sectionKey, section] of Object.entries(localDoc.sections)) {
        const originalContent = originalSectionContent[sectionKey] || '';
        const currentContent = section?.content || '';
        if (section?.aiGenerated && originalContent !== currentContent) {
          // Only submit feedback for AI-generated content that was modified
          await submitSectionModificationFeedback(sectionKey, originalContent, currentContent);
        }
      }
      
      await saveMutation.mutateAsync(localDoc);
      
      // Update original content after successful save
      const newOriginalContent: Record<string, string> = {};
      Object.entries(localDoc.sections).forEach(([key, section]) => {
        newOriginalContent[key] = section?.content || '';
      });
      setOriginalSectionContent(newOriginalContent);
    } finally {
      setIsSaving(false);
    }
  }, [localDoc, saveMutation, originalSectionContent, submitSectionModificationFeedback]);

  // Update section content
  const updateSection = useCallback((sectionKey: keyof HHEDocument['sections'], content: string) => {
    setLocalDoc((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: {
          ...prev.sections,
          [sectionKey]: {
            ...prev.sections[sectionKey],
            content,
            lastModified: new Date().toISOString(),
            modifiedBy: user?.id || '',
          },
        },
      };
    });

    // Notify collaborators of cursor position
    socketRef.current?.emit('cursor-move', {
      documentId: id,
      userId: user?.id,
      section: sectionKey,
    });
  }, [id, user]);

  // Add comment
  const addComment = useCallback((sectionKey: keyof HHEDocument['sections']) => {
    if (!newComment.trim() || !user) return;

    const comment = {
      id: `comment-${Date.now()}`,
      authorId: user.id,
      author: user.name,
      userName: user.name,
      content: newComment,
      timestamp: new Date().toISOString(),
      createdAt: new Date(),
      resolved: false,
      replies: [],
      mentions: [],
      sectionId: sectionKey as string,
      position: { paragraph: 0, offset: 0 },
    };

    setLocalDoc((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sections: {
          ...prev.sections,
          [sectionKey]: {
            ...prev.sections[sectionKey],
            comments: [...(prev.sections[sectionKey]?.comments || []), comment],
          },
        },
      };
    });

    socketRef.current?.emit('add-comment', { documentId: id, sectionKey, comment });
    setNewComment('');
  }, [newComment, user, id]);

  // Copilot hooks are rendered via CopilotHooksProvider component below when withCopilot is true

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(section)) {
        next.delete(section);
      } else {
        next.add(section);
      }
      return next;
    });
  };

  const sectionLabels: Record<string, string> = {
    issueDescription: 'Issue Description',
    clinicalContext: 'Clinical Context',
    relevantClinicalFacts: 'Relevant Clinical Facts',
    contraindications: 'Contraindications',
    cautionsAndWarnings: 'Cautions and Warnings',
    directClinicalConsequences: 'Direct Clinical Consequences',
    indirectClinicalConsequences: 'Indirect Clinical Consequences',
    clinicalFactFinding: 'Clinical Fact Finding',
    harmAnalysis: 'Harm Analysis',
    medicalJudgment: 'Medical Judgment',
    publicHealthImpact: 'Public Health Impact',
    conclusion: 'Conclusion',
  };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'needs_revision':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Edit3 className="w-4 h-4 text-gray-400" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-zava-red"></div>
      </div>
    );
  }

  if (error || !localDoc) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <FileText className="w-16 h-16 text-gray-300 mb-4" />
        <h2 className="text-xl font-semibold text-gray-900">Document not found</h2>
        <p className="text-gray-500 mt-2">The document you're looking for doesn't exist.</p>
        <button
          onClick={() => navigate('/documents')}
          className="mt-4 px-4 py-2 bg-zava-red text-white rounded-lg hover:bg-zava-darkred"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-6rem)]">
      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden ${showComments ? 'mr-80' : ''}`}>
        {/* Document Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                {isEditingTitle ? (
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={editingTitleValue}
                      onChange={(e) => setEditingTitleValue(e.target.value)}
                      className="px-3 py-1.5 text-lg font-semibold text-gray-900 border border-zava-red rounded-lg focus:outline-none focus:ring-2 focus:ring-zava-red min-w-[300px]"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveTitle();
                        else if (e.key === 'Escape') handleCancelEditTitle();
                      }}
                    />
                    <button
                      onClick={handleSaveTitle}
                      className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg"
                      title="Save Title"
                    >
                      <Check className="w-5 h-5" />
                    </button>
                    <button
                      onClick={handleCancelEditTitle}
                      className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg"
                      title="Cancel"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center group">
                    <h1 className="text-lg font-semibold text-gray-900">{localDoc.title || 'Untitled Document'}</h1>
                    <button
                      onClick={handleStartEditTitle}
                      className="ml-2 p-1 text-gray-400 hover:text-zava-red hover:bg-red-50 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Edit Title"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <div className="flex items-center space-x-3 mt-1 text-sm text-gray-500">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    localDoc.status === 'approved' ? 'bg-green-100 text-green-800' :
                    localDoc.status === 'in_review' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {localDoc.status.replace('_', ' ')}
                  </span>
                  <span>v{localDoc.version}</span>
                  {lastSaved && (
                    <span className="flex items-center">
                      <Clock className="w-3 h-3 mr-1" />
                      Saved {lastSaved.toLocaleTimeString()}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              {/* Collaborators */}
              {collaborators.length > 0 && (
                <div className="flex items-center -space-x-2">
                  {collaborators.slice(0, 3).map((collab) => (
                    <div
                      key={collab.userId}
                      className="w-8 h-8 rounded-full bg-zava-red text-white flex items-center justify-center text-sm font-medium border-2 border-white"
                      title={collab.name}
                    >
                      {collab.name.charAt(0)}
                    </div>
                  ))}
                  {collaborators.length > 3 && (
                    <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-xs font-medium border-2 border-white">
                      +{collaborators.length - 3}
                    </div>
                  )}
                </div>
              )}

              {/* View Toggle */}
              <div className="flex items-center bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setEditMode('edit')}
                  className={`flex items-center px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    editMode === 'edit' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Edit3 className="w-4 h-4 mr-1.5" />
                  Edit
                </button>
                <button
                  onClick={() => setEditMode('view')}
                  className={`flex items-center px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    editMode === 'view' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Eye className="w-4 h-4 mr-1.5" />
                  Preview
                </button>
              </div>

              {/* Comments Toggle */}
              <button
                onClick={() => setShowComments(!showComments)}
                className={`p-2 rounded-lg transition-colors ${
                  showComments ? 'bg-zava-red text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <MessageSquare className="w-5 h-5" />
              </button>

              {/* Save Button */}
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center justify-center h-10 px-4 bg-zava-red text-white text-sm font-medium rounded-lg hover:bg-zava-darkred transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {isSaving ? (
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save
              </button>

              {/* Export to Word Button */}
              <button
                onClick={async () => {
                  if (localDoc) {
                    try {
                      await downloadWordDocument(localDoc);
                    } catch (error) {
                      console.error('Failed to export Word document:', error);
                      alert('Failed to export document. Please try again.');
                    }
                  }
                }}
                className="inline-flex items-center justify-center h-10 px-4 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <FileDown className="w-4 h-4 mr-2" />
                Export
              </button>

              {/* AI Learnings Button */}
              <button
                onClick={() => setShowLearningsDrawer(true)}
                className="inline-flex items-center justify-center h-10 px-4 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors whitespace-nowrap"
              >
                <Brain className="w-4 h-4 mr-2" />
                AI Learnings
              </button>

              {/* Open Word Editor Button */}
              <button
                onClick={() => setShowWordEditor(true)}
                className="inline-flex items-center justify-center h-10 px-4 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors whitespace-nowrap"
              >
                <FileText className="w-4 h-4 mr-2" />
                Word Editor
              </button>

              {/* Approval Workflow Buttons */}
              {user?.role === 'mso' && localDoc.status === 'draft' && (
                <button
                  onClick={async () => {
                    if (confirm('Submit this document for Senior MSO approval?')) {
                      try {
                        const response = await fetch(`/api/workflow/document/${id}/submit`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            submittedBy: user?.fullName,
                            comments: 'Submitting for Senior MSO review and approval.'
                          })
                        });
                        if (response.ok) {
                          setLocalDoc(prev => prev ? { ...prev, status: 'pending_approval' } : null);
                          alert('Document submitted for approval!');
                        }
                      } catch (error) {
                        console.error('Failed to submit for approval:', error);
                      }
                    }
                  }}
                  className="inline-flex items-center justify-center h-10 px-4 bg-amber-600 text-white text-sm font-medium rounded-lg hover:bg-amber-700 transition-colors whitespace-nowrap"
                >
                  <UserCheck className="w-4 h-4 mr-2" />
                  Submit for Approval
                </button>
              )}

              {/* Senior MSO Approval/Reject Buttons */}
              {user?.role === 'senior_mso' && localDoc.status === 'pending_approval' && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={async () => {
                      if (confirm('Approve this HHE document?')) {
                        try {
                          const response = await fetch(`/api/workflow/document/${id}/approve`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              approvedBy: user?.fullName,
                              comments: 'Document approved.'
                            })
                          });
                          if (response.ok) {
                            setLocalDoc(prev => prev ? { ...prev, status: 'approved' } : null);
                            alert('Document approved!');
                          }
                        } catch (error) {
                          console.error('Failed to approve:', error);
                        }
                      }
                    }}
                    className="inline-flex items-center justify-center h-10 px-4 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors whitespace-nowrap"
                  >
                    <Shield className="w-4 h-4 mr-2" />
                    Approve
                  </button>
                  <button
                    onClick={async () => {
                      const reason = prompt('Please provide a reason for rejection:');
                      if (reason) {
                        try {
                          const response = await fetch(`/api/workflow/document/${id}/reject`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              rejectedBy: user?.fullName,
                              comments: reason,
                              requestChanges: true
                            })
                          });
                          if (response.ok) {
                            setLocalDoc(prev => prev ? { ...prev, status: 'draft' } : null);
                            alert('Document returned for changes.');
                          }
                        } catch (error) {
                          console.error('Failed to reject:', error);
                        }
                      }
                    }}
                    className="inline-flex items-center justify-center h-10 px-4 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Request Changes
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Document Sections */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="max-w-4xl mx-auto space-y-4">
              {/* Agent Status Viewer - Shows during HHE generation */}
              {showAgentStatus && (
                <div className="mb-6">
                  <AgentStatusViewer 
                    status={orchestrationStatus} 
                    isVisible={showAgentStatus} 
                  />
                </div>
              )}
              
              {Object.entries(localDoc.sections).map(([key, section]) => {
                const sectionKey = key as keyof HHEDocument['sections'];
                const isExpanded = expandedSections.has(key);
                const isActive = activeSection === sectionKey;
                const hasComments = (section?.comments?.length || 0) > 0;

                return (
                  <div
                    key={key}
                    className={`border rounded-xl overflow-hidden transition-all ${
                      isActive ? 'border-zava-red ring-2 ring-zava-red/20' : 'border-gray-200'
                    }`}
                  >
                    {/* Section Header */}
                    <div
                      className={`flex items-center justify-between px-4 py-3 cursor-pointer ${
                        isExpanded ? 'bg-gray-50 border-b border-gray-200' : 'bg-white'
                      }`}
                      onClick={() => toggleSection(key)}
                    >
                      <div className="flex items-center space-x-3">
                        {isExpanded ? (
                          <ChevronDown className="w-5 h-5 text-gray-500" />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-gray-500" />
                        )}
                        <h3 className="font-semibold text-gray-900">{sectionLabels[key] || key}</h3>
                        {getStatusIcon(section?.status)}
                        {/* AI Generated Badge with Rating */}
                        {section?.aiGenerated && (
                          <AIGeneratedBadge
                            rating={sectionRatings[key]}
                            onOpenFeedback={() => {
                              setShowFeedbackPanel(key);
                              fetchSectionLearnings(key);
                            }}
                          />
                        )}
                        {hasComments && (
                          <span className="flex items-center text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                            <MessageSquare className="w-3 h-3 mr-1" />
                            {section?.comments?.length}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        {/* Star Rating Quick Display */}
                        {sectionRatings[key] && (
                          <div className="flex items-center text-xs text-gray-500">
                            <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400 mr-0.5" />
                            {sectionRatings[key].toFixed(1)}
                          </div>
                        )}
                        {collaborators
                          .filter((c) => c.activeSection === key)
                          .map((c) => (
                            <div
                              key={c.userId}
                              className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-medium"
                              title={`${c.name} is editing`}
                            >
                              {c.name.charAt(0)}
                            </div>
                          ))}
                      </div>
                    </div>

                    {/* Section Content */}
                    {isExpanded && (
                      <div className={`${fullScreenSection === key ? 'fixed inset-0 z-50 bg-white p-6 overflow-auto' : 'p-4'}`}>
                        {/* Full Screen Header */}
                        {fullScreenSection === key && (
                          <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
                            <h2 className="text-xl font-bold text-gray-900">{sectionLabels[key] || key}</h2>
                            <button
                              onClick={() => setFullScreenSection(null)}
                              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                              <X className="w-6 h-6 text-gray-600" />
                            </button>
                          </div>
                        )}
                        
                        {editMode === 'edit' ? (
                          <div className="space-y-2">
                            {/* Rich Text Toolbar */}
                            <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-t-lg px-2 py-1">
                              <div className="flex items-center space-x-1">
                                <button
                                  onClick={() => window.document.execCommand('bold')}
                                  className="p-2 hover:bg-gray-200 rounded transition-colors"
                                  title="Bold (Ctrl+B)"
                                >
                                  <Bold className="w-4 h-4 text-gray-600" />
                                </button>
                                <button
                                  onClick={() => window.document.execCommand('italic')}
                                  className="p-2 hover:bg-gray-200 rounded transition-colors"
                                  title="Italic (Ctrl+I)"
                                >
                                  <Italic className="w-4 h-4 text-gray-600" />
                                </button>
                                <button
                                  onClick={() => window.document.execCommand('underline')}
                                  className="p-2 hover:bg-gray-200 rounded transition-colors"
                                  title="Underline (Ctrl+U)"
                                >
                                  <Underline className="w-4 h-4 text-gray-600" />
                                </button>
                                <div className="w-px h-6 bg-gray-300 mx-1" />
                                <button
                                  onClick={() => window.document.execCommand('insertUnorderedList')}
                                  className="p-2 hover:bg-gray-200 rounded transition-colors"
                                  title="Bullet List"
                                >
                                  <List className="w-4 h-4 text-gray-600" />
                                </button>
                                <button
                                  onClick={() => window.document.execCommand('insertOrderedList')}
                                  className="p-2 hover:bg-gray-200 rounded transition-colors"
                                  title="Numbered List"
                                >
                                  <ListOrdered className="w-4 h-4 text-gray-600" />
                                </button>
                                <div className="w-px h-6 bg-gray-300 mx-1" />
                                <button
                                  onClick={() => window.document.execCommand('justifyLeft')}
                                  className="p-2 hover:bg-gray-200 rounded transition-colors"
                                  title="Align Left"
                                >
                                  <AlignLeft className="w-4 h-4 text-gray-600" />
                                </button>
                              </div>
                              <button
                                onClick={() => setFullScreenSection(fullScreenSection === key ? null : key)}
                                className="p-2 hover:bg-gray-200 rounded transition-colors"
                                title={fullScreenSection === key ? 'Exit Full Screen' : 'Full Screen'}
                              >
                                {fullScreenSection === key ? (
                                  <Minimize2 className="w-4 h-4 text-gray-600" />
                                ) : (
                                  <Maximize2 className="w-4 h-4 text-gray-600" />
                                )}
                              </button>
                            </div>
                            
                            {/* Editable Content Area */}
                            <div
                              ref={(el) => { editorRefs.current[key] = el; }}
                              contentEditable
                              className={`w-full border border-gray-200 border-t-0 rounded-b-lg focus:outline-none focus:ring-2 focus:ring-zava-red focus:border-transparent text-gray-800 leading-relaxed overflow-auto hhe-content ${
                                fullScreenSection === key 
                                  ? 'min-h-[calc(100vh-200px)] p-6 text-base' 
                                  : 'min-h-[300px] max-h-[500px] p-4 text-sm'
                              }`}
                              dangerouslySetInnerHTML={{ __html: section?.content || '' }}
                              onBlur={(e) => updateSection(sectionKey, e.currentTarget.innerHTML)}
                              onFocus={() => setActiveSection(sectionKey)}
                            />
                          </div>
                        ) : (
                          <div className={`prose max-w-none text-gray-800 hhe-content ${
                            fullScreenSection === key ? 'prose-lg' : 'prose-sm'
                          }`}>
                            {section?.content ? (
                              <div dangerouslySetInnerHTML={{ __html: section.content }} />
                            ) : (
                              <span className="text-gray-400 italic">No content yet</span>
                            )}
                          </div>
                        )}

                        {/* AI Assist Button */}
                        {editMode === 'edit' && (
                          <div className="mt-3 flex items-center space-x-2">
                            <button
                              onClick={() => {
                                // Open Copilot sidebar for AI assistance
                                setShowCopilotChat(true);
                                // Close comments if open to avoid overlap
                                setShowComments(false);
                              }}
                              className="flex items-center px-3 py-1.5 text-sm text-purple-600 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
                            >
                              <Sparkles className="w-4 h-4 mr-1.5" />
                              AI Assist
                            </button>
                            <button
                              className="flex items-center px-3 py-1.5 text-sm text-gray-600 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                            >
                              <RefreshCw className="w-4 h-4 mr-1.5" />
                              Regenerate
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Comments Sidebar */}
        {showComments && (
          <div className="fixed right-6 top-20 bottom-6 w-72 bg-white rounded-xl shadow-lg border border-gray-200 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
              <h3 className="font-semibold text-gray-900">Comments</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {activeSection ? sectionLabels[activeSection] : 'Select a section'}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {activeSection && localDoc.sections[activeSection]?.comments?.map((comment) => (
                <div
                  key={comment.id}
                  className={`p-3 rounded-lg ${comment.resolved ? 'bg-gray-50' : 'bg-blue-50'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-sm text-gray-900">{comment.userName}</span>
                    <span className="text-xs text-gray-500">
                      {new Date(comment.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700">{comment.content}</p>
                  {comment.resolved && (
                    <span className="inline-flex items-center mt-2 text-xs text-green-600">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Resolved
                    </span>
                  )}
                </div>
              ))}

              {(!activeSection || !localDoc.sections[activeSection]?.comments?.length) && (
                <div className="text-center text-gray-500 text-sm py-8">
                  No comments for this section yet.
                </div>
              )}
            </div>

            {/* Add Comment */}
            {activeSection && (
              <div className="p-4 border-t border-gray-200 bg-gray-50">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addComment(activeSection)}
                    placeholder="Add a comment..."
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zava-red"
                  />
                  <button
                    onClick={() => addComment(activeSection)}
                    disabled={!newComment.trim()}
                    className="p-2 bg-zava-red text-white rounded-lg hover:bg-zava-darkred disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Floating AI Assistant Button */}
        {!showCopilotChat && (
          <button
            onClick={() => {
              setShowCopilotChat(true);
              setShowComments(false);
            }}
            className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-full shadow-lg hover:shadow-xl flex items-center justify-center transition-all hover:scale-105 z-40"
            title="Open AI Assistant"
          >
            <Sparkles className="w-6 h-6" />
          </button>
        )}

        {/* AI Chat Panel */}
        <AIChatPanel
          isOpen={showCopilotChat}
          onClose={() => setShowCopilotChat(false)}
          documentContext={{
            title: localDoc?.title,
            currentSection: activeSection ? sectionLabels[activeSection] : undefined,
            sectionContent: activeSection ? localDoc?.sections?.[activeSection]?.content : undefined,
            productFamily: localDoc?.productInfo?.productFamily,
            productName: localDoc?.productInfo?.productName,
          }}
          onApplyContent={(content: string, sectionKey: string) => {
            // Apply AI-generated content to the section
            const key = Object.entries(sectionLabels).find(([, label]) => label === sectionKey)?.[0] as keyof HHEDocument['sections'];
            if (key) {
              updateSection(key, content);
            }
          }}
        />

        {/* Word Editor Modal */}
        {localDoc && (
          <WordEditor
            document={localDoc}
            isOpen={showWordEditor}
            onClose={() => setShowWordEditor(false)}
          />
        )}

        {/* RLHF Feedback Panel Modal */}
        {showFeedbackPanel && localDoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="max-w-md w-full mx-4">
              <FeedbackPanel
                sectionKey={showFeedbackPanel}
                sectionTitle={sectionLabels[showFeedbackPanel] || showFeedbackPanel}
                documentId={localDoc.id}
                content={localDoc.sections[showFeedbackPanel as keyof typeof localDoc.sections]?.content || ''}
                isAIGenerated={localDoc.sections[showFeedbackPanel as keyof typeof localDoc.sections]?.aiGenerated || false}
                onSubmitRating={(rating, categories, comment) => 
                  handleSubmitRating(showFeedbackPanel, rating, categories, comment)
                }
                learnings={sectionLearnings[showFeedbackPanel] || []}
                onClose={() => setShowFeedbackPanel(null)}
              />
            </div>
          </div>
        )}

        {/* RLHF Learnings Drawer */}
        <LearningsDrawer
          isOpen={showLearningsDrawer}
          onClose={() => setShowLearningsDrawer(false)}
        />
      </div>
  );
}
