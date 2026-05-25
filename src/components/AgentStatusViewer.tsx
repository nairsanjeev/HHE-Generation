import React from 'react';
import { 
  Brain, 
  FileText, 
  Search, 
  Database, 
  Building2, 
  AlertTriangle,
  BookOpen,
  Filter,
  CheckCircle2,
  Loader2,
  Clock,
  Sparkles,
  ArrowRight,
  Zap
} from 'lucide-react';

export interface AgentStatus {
  agentId: string;
  agentName: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  message?: string;
  startTime?: number;
  endTime?: number;
  outputPreview?: string;
}

export interface OrchestrationStatus {
  phase: 'idle' | 'initializing' | 'gathering' | 'analyzing' | 'synthesizing' | 'finalizing' | 'completed' | 'error';
  currentStep: number;
  totalSteps: number;
  agents: AgentStatus[];
  overallProgress: number;
  startTime?: number;
  estimatedTimeRemaining?: number;
}

interface AgentStatusViewerProps {
  status: OrchestrationStatus;
  isVisible: boolean;
}

const agentIcons: Record<string, React.ReactNode> = {
  'clinical-context': <Brain className="w-5 h-5" />,
  'clinical-text': <FileText className="w-5 h-5" />,
  'direct-consequence': <AlertTriangle className="w-5 h-5" />,
  'ifu': <BookOpen className="w-5 h-5" />,
  'issue-description': <Search className="w-5 h-5" />,
  'zava-data': <Database className="w-5 h-5" />,
  'zava-perspective': <Building2 className="w-5 h-5" />,
  'relevance-filtering': <Filter className="w-5 h-5" />,
  'orchestrator': <Sparkles className="w-5 h-5" />,
};

const agentDescriptions: Record<string, string> = {
  'clinical-context': 'Analyzing clinical context from medical literature and guidelines',
  'clinical-text': 'Generating professional clinical language and terminology',
  'direct-consequence': 'Identifying potential patient safety consequences',
  'ifu': 'Referencing Instructions for Use and product documentation',
  'issue-description': 'Formulating precise issue description based on signals',
  'zava-data': 'Retrieving relevant Zava internal data and historical cases',
  'zava-perspective': 'Adding Zava corporate perspective and recommendations',
  'relevance-filtering': 'Filtering and prioritizing most relevant information',
  'orchestrator': 'Coordinating multi-agent workflow',
};

const phaseDescriptions: Record<string, string> = {
  'idle': 'Ready to generate HHE document',
  'initializing': 'Initializing multi-agent orchestration system',
  'gathering': 'Gathering data from multiple sources',
  'analyzing': 'Analyzing clinical and safety signals',
  'synthesizing': 'Synthesizing information across agents',
  'finalizing': 'Finalizing HHE document sections',
  'completed': 'HHE document generation complete',
  'error': 'An error occurred during generation',
};

export const AgentStatusViewer: React.FC<AgentStatusViewerProps> = ({ status, isVisible }) => {
  if (!isVisible || status.phase === 'idle') return null;

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const getStatusColor = (agentStatus: AgentStatus['status']) => {
    switch (agentStatus) {
      case 'running': return 'text-blue-500 bg-blue-50 border-blue-200';
      case 'completed': return 'text-green-600 bg-green-50 border-green-200';
      case 'error': return 'text-red-500 bg-red-50 border-red-200';
      default: return 'text-gray-400 bg-gray-50 border-gray-200';
    }
  };

  const getPhaseColor = (phase: OrchestrationStatus['phase']) => {
    switch (phase) {
      case 'initializing': return 'from-purple-500 to-indigo-500';
      case 'gathering': return 'from-blue-500 to-cyan-500';
      case 'analyzing': return 'from-cyan-500 to-teal-500';
      case 'synthesizing': return 'from-teal-500 to-green-500';
      case 'finalizing': return 'from-green-500 to-emerald-500';
      case 'completed': return 'from-emerald-500 to-green-600';
      case 'error': return 'from-red-500 to-rose-500';
      default: return 'from-gray-400 to-gray-500';
    }
  };

  const elapsedTime = status.startTime ? Date.now() - status.startTime : 0;

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className={`bg-gradient-to-r ${getPhaseColor(status.phase)} px-6 py-4`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-lg">Multi-Agent Orchestration</h3>
              <p className="text-white/80 text-sm">{phaseDescriptions[status.phase]}</p>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center space-x-2 text-white/90">
              <Clock className="w-4 h-4" />
              <span className="text-sm font-medium">{formatTime(elapsedTime)}</span>
            </div>
            <div className="text-white/70 text-xs mt-1">
              Step {status.currentStep} of {status.totalSteps}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div 
              className="h-full bg-white rounded-full transition-all duration-500 ease-out"
              style={{ width: `${status.overallProgress}%` }}
            />
          </div>
          <div className="flex justify-between mt-1 text-xs text-white/70">
            <span>Progress</span>
            <span>{Math.round(status.overallProgress)}%</span>
          </div>
        </div>
      </div>

      {/* Agent Pipeline Visualization */}
      <div className="p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Zap className="w-5 h-5 text-zava-red" />
          <h4 className="font-semibold text-gray-800">Agent Pipeline</h4>
        </div>

        {/* Agent Flow Diagram */}
        <div className="relative">
          {/* Connection Lines */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
            <defs>
              <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#e5e7eb" />
                <stop offset="100%" stopColor="#9ca3af" />
              </linearGradient>
            </defs>
          </svg>

          {/* Agent Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {status.agents.map((agent, index) => (
              <div
                key={agent.agentId}
                className={`relative p-4 rounded-lg border-2 transition-all duration-300 ${getStatusColor(agent.status)}`}
              >
                {/* Running Indicator */}
                {agent.status === 'running' && (
                  <div className="absolute -top-1 -right-1">
                    <span className="flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
                    </span>
                  </div>
                )}

                {/* Agent Icon & Name */}
                <div className="flex items-center space-x-2 mb-2">
                  <div className={`p-1.5 rounded ${agent.status === 'running' ? 'bg-blue-100' : agent.status === 'completed' ? 'bg-green-100' : 'bg-gray-100'}`}>
                    {agentIcons[agent.agentId] || <Brain className="w-5 h-5" />}
                  </div>
                  <span className="font-medium text-sm truncate">{agent.agentName}</span>
                </div>

                {/* Status */}
                <div className="flex items-center space-x-1.5">
                  {agent.status === 'pending' && (
                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                  )}
                  {agent.status === 'running' && (
                    <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin" />
                  )}
                  {agent.status === 'completed' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                  )}
                  {agent.status === 'error' && (
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                  )}
                  <span className="text-xs capitalize">{agent.status}</span>
                </div>

                {/* Agent Description */}
                <p className="text-xs text-gray-500 mt-2 line-clamp-2">
                  {agentDescriptions[agent.agentId] || agent.message}
                </p>

                {/* Output Preview */}
                {agent.status === 'completed' && agent.outputPreview && (
                  <div className="mt-2 p-2 bg-white rounded border text-xs text-gray-600 line-clamp-2">
                    {agent.outputPreview}
                  </div>
                )}

                {/* Connection Arrow */}
                {index < status.agents.length - 1 && index % 4 !== 3 && (
                  <div className="hidden md:block absolute -right-3 top-1/2 transform -translate-y-1/2 z-10">
                    <ArrowRight className={`w-4 h-4 ${agent.status === 'completed' ? 'text-green-400' : 'text-gray-300'}`} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Current Activity */}
        {status.phase !== 'completed' && (
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center space-x-3">
              <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
              <div>
                <p className="text-sm font-medium text-blue-800">
                  {status.agents.find(a => a.status === 'running')?.message || 'Processing...'}
                </p>
                <p className="text-xs text-blue-600 mt-0.5">
                  The orchestrator is coordinating multiple specialized AI agents to generate your HHE document
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Completion Message */}
        {status.phase === 'completed' && (
          <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
            <div className="flex items-center space-x-3">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <div>
                <p className="text-sm font-medium text-green-800">
                  HHE Document Generated Successfully
                </p>
                <p className="text-xs text-green-600 mt-0.5">
                  All {status.agents.filter(a => a.status === 'completed').length} agents completed their tasks. 
                  Total time: {formatTime(elapsedTime)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Architecture Explanation */}
      <div className="px-6 pb-6">
        <details className="group">
          <summary className="flex items-center justify-between cursor-pointer text-sm font-medium text-gray-700 hover:text-zava-red">
            <span>How does multi-agent orchestration work?</span>
            <span className="ml-2 text-xs text-gray-400 group-open:hidden">Click to expand</span>
          </summary>
          <div className="mt-3 text-sm text-gray-600 space-y-2 bg-gray-50 p-4 rounded-lg">
            <p>
              <strong>Multi-Agent Architecture:</strong> This system uses 8 specialized AI agents, 
              each with a specific role in generating the HHE document:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li><strong>Clinical Context Agent:</strong> Retrieves relevant medical literature and clinical guidelines</li>
              <li><strong>Direct Consequence Agent:</strong> Analyzes potential patient safety impacts</li>
              <li><strong>Clinical Text Agent:</strong> Ensures proper medical terminology and language</li>
              <li><strong>IFU Agent:</strong> References product Instructions for Use</li>
              <li><strong>Issue Description Agent:</strong> Formulates precise problem descriptions</li>
              <li><strong>Zava Data Agent:</strong> Pulls internal company data and historical cases</li>
              <li><strong>Zava Perspective Agent:</strong> Adds corporate context and recommendations</li>
              <li><strong>Relevance Filtering Agent:</strong> Prioritizes most relevant information</li>
            </ul>
            <p className="mt-2">
              The <strong>Orchestrator</strong> coordinates these agents, combining their outputs into a 
              comprehensive, well-structured HHE document that meets regulatory requirements.
            </p>
          </div>
        </details>
      </div>
    </div>
  );
};

export default AgentStatusViewer;
