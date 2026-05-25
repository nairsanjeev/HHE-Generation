import React from 'react';
import {
  Sparkles,
  FileText,
  Stethoscope,
  BookOpen,
  AlertTriangle,
  Building2,
  Database,
  CheckCircle,
  Loader2,
  Filter,
} from 'lucide-react';

interface GenerationProgressProps {
  isGenerating: boolean;
  currentAgent: string;
  progress: number;
  completedAgents: string[];
  message?: string;
  onCancel?: () => void;
}

const agentConfig = [
  { id: 'issue_description', name: 'Issue Description Agent', icon: FileText, color: 'blue' },
  { id: 'clinical_context', name: 'Clinical Context Agent', icon: Stethoscope, color: 'green' },
  { id: 'ifu', name: 'IFU Agent', icon: BookOpen, color: 'purple' },
  { id: 'direct_consequence', name: 'Direct Consequence Agent', icon: AlertTriangle, color: 'orange' },
  { id: 'zava_perspective', name: 'Zava Perspective Agent', icon: Building2, color: 'red' },
  { id: 'zava_data', name: 'Zava Data Agent', icon: Database, color: 'cyan' },
  { id: 'clinical_text', name: 'Clinical Text Agent', icon: Stethoscope, color: 'teal' },
  { id: 'relevance_filtering', name: 'Relevance Filter Agent', icon: Filter, color: 'gray' },
];

export default function GenerationProgress({
  isGenerating,
  currentAgent,
  progress,
  completedAgents,
  message,
  onCancel,
}: GenerationProgressProps) {
  if (!isGenerating && completedAgents.length === 0) return null;

  const getAgentStatus = (agentId: string) => {
    if (completedAgents.includes(agentId)) return 'completed';
    if (currentAgent === agentId) return 'active';
    return 'pending';
  };

  const getStatusColor = (status: string, baseColor: string) => {
    if (status === 'completed') return 'bg-green-100 border-green-500 text-green-700';
    if (status === 'active') return `bg-${baseColor}-100 border-${baseColor}-500 text-${baseColor}-700`;
    return 'bg-gray-50 border-gray-200 text-gray-400';
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-zava-red to-red-700 px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Generating HHE Document</h2>
                <p className="text-red-100 text-sm">Multi-agent AI system in progress</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">{Math.round(progress)}%</p>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-gray-200">
          <div
            className="h-full bg-gradient-to-r from-zava-red to-orange-500 transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Agent Status Grid */}
        <div className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {agentConfig.map((agent) => {
              const status = getAgentStatus(agent.id);
              const Icon = agent.icon;

              return (
                <div
                  key={agent.id}
                  className={`relative p-3 rounded-xl border-2 transition-all duration-300 ${
                    status === 'completed' 
                      ? 'bg-green-50 border-green-500' 
                      : status === 'active' 
                      ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-200' 
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      status === 'completed' 
                        ? 'bg-green-100' 
                        : status === 'active' 
                        ? 'bg-blue-100' 
                        : 'bg-gray-100'
                    }`}>
                      {status === 'completed' ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : status === 'active' ? (
                        <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                      ) : (
                        <Icon className="w-4 h-4 text-gray-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-medium truncate ${
                        status === 'completed' 
                          ? 'text-green-700' 
                          : status === 'active' 
                          ? 'text-blue-700' 
                          : 'text-gray-500'
                      }`}>
                        {agent.name}
                      </p>
                      <p className={`text-xs ${
                        status === 'completed' 
                          ? 'text-green-500' 
                          : status === 'active' 
                          ? 'text-blue-500' 
                          : 'text-gray-400'
                      }`}>
                        {status === 'completed' ? 'Done' : status === 'active' ? 'Working...' : 'Pending'}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Current Status Message */}
          {message && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-700 flex items-center">
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                {message}
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex justify-end space-x-3">
            {onCancel && isGenerating && (
              <button
                onClick={onCancel}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
            )}
            {!isGenerating && completedAgents.length === agentConfig.length && (
              <div className="flex items-center text-green-600">
                <CheckCircle className="w-5 h-5 mr-2" />
                <span className="font-medium">Generation complete!</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
