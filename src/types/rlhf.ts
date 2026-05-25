// Reinforcement Learning with Human Feedback (RLHF) Types

export interface SectionFeedback {
  id: string;
  documentId: string;
  sectionKey: string;
  sectionTitle: string;
  originalContent: string;
  modifiedContent: string;
  feedbackType: 'modification' | 'rating' | 'rejection' | 'acceptance';
  rating?: number; // 1-5 stars
  modificationSummary?: string; // AI-generated summary of what was changed
  userId: string;
  userName: string;
  timestamp: Date;
  appliedToLearning: boolean;
}

export interface SectionRating {
  id: string;
  documentId: string;
  sectionKey: string;
  sectionTitle: string;
  rating: number; // 1-5 stars
  ratingCategories: {
    accuracy: number;
    completeness: number;
    relevance: number;
    formatting: number;
    clinicalAppropriate: number;
  };
  comment?: string;
  userId: string;
  userName: string;
  timestamp: Date;
}

export interface LearningInsight {
  id: string;
  sectionKey: string;
  sectionTitle: string;
  insightType: 'pattern' | 'preference' | 'correction' | 'enhancement';
  description: string;
  examples: LearningExample[];
  confidence: number; // 0-1 based on how many times this pattern was seen
  appliedCount: number;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface LearningExample {
  original: string;
  corrected: string;
  context?: string;
}

export interface RLHFStats {
  totalFeedbackItems: number;
  totalLearnings: number;
  averageRating: number;
  ratingDistribution: Record<number, number>;
  sectionPerformance: Record<string, {
    averageRating: number;
    feedbackCount: number;
    improvementTrend: number; // -1 to 1, positive means improving
  }>;
  topLearnings: LearningInsight[];
  recentFeedback: SectionFeedback[];
}

export interface FeedbackSubmission {
  documentId: string;
  sectionKey: string;
  sectionTitle: string;
  originalContent: string;
  modifiedContent?: string;
  rating?: number;
  ratingCategories?: SectionRating['ratingCategories'];
  comment?: string;
  feedbackType: SectionFeedback['feedbackType'];
}

export interface LearningContext {
  sectionKey: string;
  productFamily?: string;
  escalationType?: string;
  previousLearnings: LearningInsight[];
}
