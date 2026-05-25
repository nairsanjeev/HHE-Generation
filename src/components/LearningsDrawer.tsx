// RLHF Learnings Drawer - View and manage accumulated learnings
import { useState, useEffect } from 'react';
import {
  Brain,
  X,
  TrendingUp,
  Star,
  BookOpen,
  CheckCircle,
  AlertTriangle,
  Lightbulb,
  GitMerge,
  ToggleLeft,
  ToggleRight,
  Trash2,
  RefreshCw,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import type { LearningInsight, RLHFStats } from '../types/rlhf';

interface LearningsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const insightTypeConfig: Record<string, { icon: any; color: string; bgColor: string }> = {
  pattern: { icon: GitMerge, color: 'text-blue-600', bgColor: 'bg-blue-100' },
  preference: { icon: BookOpen, color: 'text-purple-600', bgColor: 'bg-purple-100' },
  correction: { icon: AlertTriangle, color: 'text-orange-600', bgColor: 'bg-orange-100' },
  enhancement: { icon: Lightbulb, color: 'text-green-600', bgColor: 'bg-green-100' },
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

export default function LearningsDrawer({ isOpen, onClose }: LearningsDrawerProps) {
  const [learnings, setLearnings] = useState<LearningInsight[]>([]);
  const [stats, setStats] = useState<RLHFStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedLearning, setExpandedLearning] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'learnings' | 'stats'>('learnings');
  const [filterSection, setFilterSection] = useState<string>('all');

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [learningsRes, statsRes] = await Promise.all([
        fetch('/api/rlhf/learnings'),
        fetch('/api/rlhf/stats'),
      ]);

      const learningsData = await learningsRes.json();
      const statsData = await statsRes.json();

      if (learningsData.success) {
        setLearnings(learningsData.data);
      }
      if (statsData.success) {
        setStats(statsData.data);
      }
    } catch (error) {
      console.error('Error fetching RLHF data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLearning = async (learningId: string) => {
    try {
      const res = await fetch(`/api/rlhf/learnings/${learningId}/toggle`, {
        method: 'PATCH',
      });
      const data = await res.json();
      if (data.success) {
        setLearnings((prev) =>
          prev.map((l) => (l.id === learningId ? { ...l, isActive: data.data.isActive } : l))
        );
      }
    } catch (error) {
      console.error('Error toggling learning:', error);
    }
  };

  const handleDeleteLearning = async (learningId: string) => {
    if (!confirm('Are you sure you want to delete this learning?')) return;

    try {
      const res = await fetch(`/api/rlhf/learnings/${learningId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setLearnings((prev) => prev.filter((l) => l.id !== learningId));
      }
    } catch (error) {
      console.error('Error deleting learning:', error);
    }
  };

  const filteredLearnings = filterSection === 'all'
    ? learnings
    : learnings.filter((l) => l.sectionKey === filterSection);

  const uniqueSections = [...new Set(learnings.map((l) => l.sectionKey))];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="absolute inset-y-0 right-0 w-full max-w-xl bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">AI Learning Insights</h2>
                <p className="text-purple-200 text-sm">
                  {learnings.length} learnings from your feedback
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex mt-4 space-x-2">
            <button
              onClick={() => setActiveTab('learnings')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'learnings'
                  ? 'bg-white/20 text-white'
                  : 'text-purple-200 hover:text-white hover:bg-white/10'
              }`}
            >
              <BookOpen className="w-4 h-4 inline mr-1" />
              Learnings
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'stats'
                  ? 'bg-white/20 text-white'
                  : 'text-purple-200 hover:text-white hover:bg-white/10'
              }`}
            >
              <BarChart3 className="w-4 h-4 inline mr-1" />
              Statistics
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <RefreshCw className="w-8 h-8 text-purple-500 animate-spin" />
            </div>
          ) : activeTab === 'learnings' ? (
            <div className="p-4 space-y-4">
              {/* Section Filter */}
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium text-gray-600">Filter by section:</label>
                <select
                  value={filterSection}
                  onChange={(e) => setFilterSection(e.target.value)}
                  className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500"
                >
                  <option value="all">All Sections</option>
                  {uniqueSections.map((section) => (
                    <option key={section} value={section}>
                      {sectionLabels[section] || section}
                    </option>
                  ))}
                </select>
              </div>

              {/* Learnings List */}
              {filteredLearnings.length === 0 ? (
                <div className="text-center py-12">
                  <Brain className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No learnings yet</p>
                  <p className="text-sm text-gray-400">
                    Edit AI-generated content to create learnings
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredLearnings.map((learning) => {
                    const config = insightTypeConfig[learning.insightType] || insightTypeConfig.pattern;
                    const Icon = config.icon;
                    const isExpanded = expandedLearning === learning.id;

                    return (
                      <div
                        key={learning.id}
                        className={`border rounded-xl overflow-hidden transition-all ${
                          learning.isActive
                            ? 'border-purple-200 bg-white'
                            : 'border-gray-200 bg-gray-50 opacity-60'
                        }`}
                      >
                        {/* Learning Header */}
                        <div
                          className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                          onClick={() => setExpandedLearning(isExpanded ? null : learning.id)}
                        >
                          <div className="flex items-start space-x-3">
                            <div className={`w-8 h-8 rounded-lg ${config.bgColor} flex items-center justify-center flex-shrink-0`}>
                              <Icon className={`w-4 h-4 ${config.color}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${config.bgColor} ${config.color}`}>
                                  {learning.insightType}
                                </span>
                                <span className="text-xs text-gray-400">
                                  {sectionLabels[learning.sectionKey] || learning.sectionKey}
                                </span>
                              </div>
                              <p className="text-sm text-gray-700 mt-1 line-clamp-2">
                                {learning.description}
                              </p>
                              <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                                <span className="flex items-center">
                                  <CheckCircle className="w-3 h-3 mr-1 text-green-500" />
                                  Applied {learning.appliedCount}x
                                </span>
                                <span className="flex items-center">
                                  <TrendingUp className="w-3 h-3 mr-1 text-blue-500" />
                                  {Math.round(learning.confidence * 100)}% confidence
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              {isExpanded ? (
                                <ChevronUp className="w-5 h-5 text-gray-400" />
                              ) : (
                                <ChevronDown className="w-5 h-5 text-gray-400" />
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Expanded Content */}
                        {isExpanded && (
                          <div className="px-4 pb-4 border-t border-gray-100">
                            {/* Examples */}
                            {learning.examples.length > 0 && (
                              <div className="mt-4">
                                <p className="text-xs font-medium text-gray-500 mb-2">Example Corrections:</p>
                                {learning.examples.slice(0, 2).map((example, idx) => (
                                  <div key={idx} className="bg-gray-50 rounded-lg p-3 mb-2 text-xs">
                                    <div className="flex items-start space-x-2 mb-2">
                                      <span className="text-red-500 font-medium">Before:</span>
                                      <p className="text-gray-600 italic">{example.original}</p>
                                    </div>
                                    <div className="flex items-start space-x-2">
                                      <span className="text-green-500 font-medium">After:</span>
                                      <p className="text-gray-700">{example.corrected}</p>
                                    </div>
                                    {example.context && (
                                      <p className="text-gray-400 mt-2 text-xs">
                                        💡 {example.context}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Actions */}
                            <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleLearning(learning.id);
                                }}
                                className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                                  learning.isActive
                                    ? 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                }`}
                              >
                                {learning.isActive ? (
                                  <>
                                    <ToggleRight className="w-4 h-4" />
                                    <span>Active</span>
                                  </>
                                ) : (
                                  <>
                                    <ToggleLeft className="w-4 h-4" />
                                    <span>Inactive</span>
                                  </>
                                )}
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteLearning(learning.id);
                                }}
                                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* Statistics Tab */
            <div className="p-4 space-y-6">
              {stats ? (
                <>
                  {/* Overall Stats */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                          <Brain className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-purple-700">{stats.totalLearnings}</p>
                          <p className="text-sm text-purple-500">Active Learnings</p>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                          <TrendingUp className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-blue-700">{stats.totalFeedbackItems}</p>
                          <p className="text-sm text-blue-500">Feedback Items</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Average Rating */}
                  <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-orange-600 font-medium">Average AI Rating</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <p className="text-3xl font-bold text-orange-700">
                            {stats.averageRating.toFixed(1)}
                          </p>
                          <div className="flex items-center">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-5 h-5 ${
                                  star <= Math.round(stats.averageRating)
                                    ? 'text-yellow-400 fill-yellow-400'
                                    : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <Sparkles className="w-12 h-12 text-orange-300" />
                    </div>
                  </div>

                  {/* Rating Distribution */}
                  <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <p className="text-sm font-medium text-gray-700 mb-4">Rating Distribution</p>
                    <div className="space-y-2">
                      {[5, 4, 3, 2, 1].map((rating) => {
                        const count = stats.ratingDistribution[rating] || 0;
                        const total = Object.values(stats.ratingDistribution).reduce((a, b) => a + b, 0);
                        const percentage = total > 0 ? (count / total) * 100 : 0;

                        return (
                          <div key={rating} className="flex items-center space-x-3">
                            <div className="flex items-center space-x-1 w-16">
                              <span className="text-sm text-gray-600">{rating}</span>
                              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            </div>
                            <div className="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-yellow-400 to-orange-400 transition-all"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <span className="text-sm text-gray-500 w-12 text-right">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section Performance */}
                  {Object.keys(stats.sectionPerformance).length > 0 && (
                    <div className="bg-white rounded-xl border border-gray-200 p-4">
                      <p className="text-sm font-medium text-gray-700 mb-4">Section Performance</p>
                      <div className="space-y-3">
                        {Object.entries(stats.sectionPerformance).map(([key, perf]) => (
                          <div key={key} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">
                              {sectionLabels[key] || key}
                            </span>
                            <div className="flex items-center space-x-3">
                              <div className="flex items-center space-x-1">
                                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                <span className="text-sm font-medium text-gray-700">
                                  {perf.averageRating.toFixed(1)}
                                </span>
                              </div>
                              <div className={`flex items-center text-xs ${
                                perf.improvementTrend > 0
                                  ? 'text-green-600'
                                  : perf.improvementTrend < 0
                                  ? 'text-red-600'
                                  : 'text-gray-400'
                              }`}>
                                {perf.improvementTrend > 0 ? (
                                  <TrendingUp className="w-3 h-3 mr-1" />
                                ) : perf.improvementTrend < 0 ? (
                                  <TrendingUp className="w-3 h-3 mr-1 rotate-180" />
                                ) : null}
                                {perf.improvementTrend !== 0 && (
                                  <span>{(perf.improvementTrend * 100).toFixed(0)}%</span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Top Learnings */}
                  {stats.topLearnings.length > 0 && (
                    <div className="bg-white rounded-xl border border-gray-200 p-4">
                      <p className="text-sm font-medium text-gray-700 mb-4">Most Applied Learnings</p>
                      <div className="space-y-2">
                        {stats.topLearnings.slice(0, 3).map((learning, idx) => (
                          <div key={learning.id} className="flex items-start space-x-3 p-2 bg-gray-50 rounded-lg">
                            <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-medium text-xs">
                              {idx + 1}
                            </div>
                            <div className="flex-1">
                              <p className="text-sm text-gray-700 line-clamp-2">{learning.description}</p>
                              <p className="text-xs text-gray-400 mt-1">
                                Applied {learning.appliedCount} times
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No statistics available yet</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
          <p className="text-xs text-gray-500 text-center">
            💡 Learnings are automatically created from your edits to AI-generated content.
            They help improve future generations.
          </p>
        </div>
      </div>
    </div>
  );
}
