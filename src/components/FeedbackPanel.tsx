// RLHF Feedback Panel Component - Star ratings and feedback for AI-generated content
import { useState } from 'react';
import {
  Star,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  TrendingUp,
  Brain,
  X,
  CheckCircle,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { SectionRating, LearningInsight } from '../types/rlhf';

interface FeedbackPanelProps {
  sectionKey: string;
  sectionTitle: string;
  documentId: string;
  content: string;
  isAIGenerated: boolean;
  onSubmitRating: (rating: number, categories: SectionRating['ratingCategories'], comment?: string) => void;
  learnings?: LearningInsight[];
  onClose?: () => void;
}

const ratingLabels: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

const categoryLabels: Record<string, { label: string; description: string }> = {
  accuracy: { label: 'Accuracy', description: 'Factual correctness of the content' },
  completeness: { label: 'Completeness', description: 'Coverage of all required elements' },
  relevance: { label: 'Relevance', description: 'Appropriateness to the context' },
  formatting: { label: 'Formatting', description: 'Structure and readability' },
  clinicalAppropriate: { label: 'Clinical Tone', description: 'Professional medical language' },
};

export default function FeedbackPanel({
  sectionKey: _sectionKey,
  sectionTitle,
  documentId: _documentId,
  content: _content,
  isAIGenerated,
  onSubmitRating,
  learnings = [],
  onClose,
}: FeedbackPanelProps) {
  const [overallRating, setOverallRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [categories, setCategories] = useState<SectionRating['ratingCategories']>({
    accuracy: 3,
    completeness: 3,
    relevance: 3,
    formatting: 3,
    clinicalAppropriate: 3,
  });
  const [comment, setComment] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showLearnings, setShowLearnings] = useState(false);

  const handleStarClick = (rating: number) => {
    setOverallRating(rating);
    // Auto-adjust category ratings based on overall
    setCategories({
      accuracy: rating,
      completeness: rating,
      relevance: rating,
      formatting: rating,
      clinicalAppropriate: rating,
    });
  };

  const handleCategoryChange = (category: keyof typeof categories, value: number) => {
    setCategories((prev) => ({ ...prev, [category]: value }));
  };

  const handleSubmit = () => {
    onSubmitRating(overallRating, categories, comment || undefined);
    setSubmitted(true);
    setTimeout(() => {
      onClose?.();
    }, 2000);
  };

  const handleQuickFeedback = (isPositive: boolean) => {
    const rating = isPositive ? 5 : 2;
    setOverallRating(rating);
    setCategories({
      accuracy: rating,
      completeness: rating,
      relevance: rating,
      formatting: rating,
      clinicalAppropriate: rating,
    });
    onSubmitRating(rating, {
      accuracy: rating,
      completeness: rating,
      relevance: rating,
      formatting: rating,
      clinicalAppropriate: rating,
    });
    setSubmitted(true);
    setTimeout(() => {
      onClose?.();
    }, 2000);
  };

  if (!isAIGenerated) {
    return null;
  }

  if (submitted) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-4 animate-in fade-in slide-in-from-top-2">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="font-medium text-green-800">Thank you for your feedback!</p>
            <p className="text-sm text-green-600">Your input helps improve future AI generations.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5" />
            <span className="font-semibold">Rate AI-Generated Content</span>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <p className="text-blue-100 text-sm mt-1">
          Help us improve by rating this {sectionTitle} draft
        </p>
      </div>

      {/* Quick Feedback */}
      <div className="p-4 border-b border-blue-200">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-gray-700">Quick Feedback:</p>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => handleQuickFeedback(true)}
              className="flex items-center space-x-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
            >
              <ThumbsUp className="w-4 h-4" />
              <span className="text-sm font-medium">Good</span>
            </button>
            <button
              onClick={() => handleQuickFeedback(false)}
              className="flex items-center space-x-1 px-3 py-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
            >
              <ThumbsDown className="w-4 h-4" />
              <span className="text-sm font-medium">Needs Work</span>
            </button>
          </div>
        </div>
      </div>

      {/* Star Rating */}
      <div className="p-4">
        <div className="text-center">
          <p className="text-sm font-medium text-gray-700 mb-3">Overall Rating</p>
          <div className="flex items-center justify-center space-x-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => handleStarClick(star)}
                onMouseEnter={() => setHoveredRating(star)}
                onMouseLeave={() => setHoveredRating(0)}
                className="p-1 transition-transform hover:scale-110"
              >
                <Star
                  className={`w-8 h-8 transition-colors ${
                    star <= (hoveredRating || overallRating)
                      ? 'text-yellow-400 fill-yellow-400'
                      : 'text-gray-300'
                  }`}
                />
              </button>
            ))}
          </div>
          {(hoveredRating || overallRating) > 0 && (
            <p className="text-sm text-gray-600 mt-2">
              {ratingLabels[hoveredRating || overallRating]}
            </p>
          )}
        </div>

        {/* Detailed Categories Toggle */}
        {overallRating > 0 && (
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="w-full mt-4 flex items-center justify-center space-x-2 text-sm text-blue-600 hover:text-blue-700"
          >
            <span>Detailed Ratings</span>
            {showDetails ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        )}

        {/* Detailed Category Ratings */}
        {showDetails && overallRating > 0 && (
          <div className="mt-4 space-y-3 bg-white/50 rounded-lg p-3">
            {Object.entries(categoryLabels).map(([key, { label, description }]) => (
              <div key={key}>
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <span className="text-sm font-medium text-gray-700">{label}</span>
                    <p className="text-xs text-gray-500">{description}</p>
                  </div>
                  <div className="flex items-center space-x-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() =>
                          handleCategoryChange(
                            key as keyof typeof categories,
                            star
                          )
                        }
                        className="p-0.5"
                      >
                        <Star
                          className={`w-4 h-4 transition-colors ${
                            star <= categories[key as keyof typeof categories]
                              ? 'text-yellow-400 fill-yellow-400'
                              : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Comment */}
        {overallRating > 0 && (
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <MessageSquare className="w-4 h-4 inline mr-1" />
              Additional Comments (optional)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What could be improved? What worked well?"
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>
        )}

        {/* Submit Button */}
        {overallRating > 0 && (
          <button
            onClick={handleSubmit}
            className="w-full mt-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 transition-all flex items-center justify-center space-x-2"
          >
            <TrendingUp className="w-4 h-4" />
            <span>Submit Feedback</span>
          </button>
        )}
      </div>

      {/* Learnings Applied Section */}
      {learnings.length > 0 && (
        <div className="border-t border-blue-200">
          <button
            onClick={() => setShowLearnings(!showLearnings)}
            className="w-full px-4 py-3 flex items-center justify-between text-sm text-gray-600 hover:bg-blue-100/50 transition-colors"
          >
            <div className="flex items-center space-x-2">
              <Brain className="w-4 h-4 text-purple-500" />
              <span>{learnings.length} learnings applied to this generation</span>
            </div>
            {showLearnings ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showLearnings && (
            <div className="px-4 pb-4 space-y-2">
              {learnings.map((learning) => (
                <div
                  key={learning.id}
                  className="bg-white/60 rounded-lg p-2 text-xs"
                >
                  <div className="flex items-start space-x-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-700">
                      {learning.insightType}
                    </span>
                    <p className="text-gray-600 flex-1">{learning.description}</p>
                  </div>
                  <p className="text-gray-400 mt-1">
                    Applied {learning.appliedCount} times • {Math.round(learning.confidence * 100)}% confidence
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Compact inline rating component for section headers
export function InlineRating({
  rating,
  onRate,
  size = 'sm',
}: {
  rating?: number;
  onRate: (rating: number) => void;
  size?: 'sm' | 'md';
}) {
  const [hovered, setHovered] = useState(0);
  const starSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <div className="flex items-center space-x-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          onClick={() => onRate(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          className="p-0.5 transition-transform hover:scale-110"
        >
          <Star
            className={`${starSize} transition-colors ${
              star <= (hovered || rating || 0)
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-gray-300'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

// Badge showing AI generation with rating
export function AIGeneratedBadge({
  rating,
  onOpenFeedback,
}: {
  rating?: number;
  onOpenFeedback: () => void;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onOpenFeedback();
      }}
      className="inline-flex items-center space-x-1.5 px-2 py-1 bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-700 rounded-full text-xs font-medium hover:from-blue-200 hover:to-indigo-200 transition-colors"
    >
      <Sparkles className="w-3 h-3" />
      <span>AI Generated</span>
      {rating && (
        <>
          <span className="text-blue-400">•</span>
          <div className="flex items-center space-x-0.5">
            <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
            <span>{rating.toFixed(1)}</span>
          </div>
        </>
      )}
    </button>
  );
}
