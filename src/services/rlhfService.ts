// Reinforcement Learning with Human Feedback (RLHF) Service
import type {
  SectionFeedback,
  SectionRating,
  LearningInsight,
  RLHFStats,
  FeedbackSubmission,
} from '../types/rlhf.js';

// In-memory storage (would be database in production)
let feedbackStore: SectionFeedback[] = [];
let ratingsStore: SectionRating[] = [];
let learningsStore: LearningInsight[] = [];

// Initialize with some sample learnings to demonstrate the system
const initializeSampleLearnings = () => {
  learningsStore = [
    {
      id: 'learning-001',
      sectionKey: 'issueDescription',
      sectionTitle: 'Issue Description',
      insightType: 'pattern',
      description: 'Include specific device model numbers and lot numbers when describing device-related issues',
      examples: [
        {
          original: 'The device malfunctioned during the procedure.',
          corrected: 'The NeuWave Certus 140 Probe (Lot #NW2025-1142) experienced a thermal regulation malfunction during the ablation procedure.',
          context: 'Device identification improves traceability',
        },
      ],
      confidence: 0.85,
      appliedCount: 12,
      createdAt: new Date('2026-01-15'),
      updatedAt: new Date('2026-02-10'),
      isActive: true,
    },
    {
      id: 'learning-002',
      sectionKey: 'clinicalContext',
      sectionTitle: 'Clinical Context',
      insightType: 'preference',
      description: 'Reference specific clinical guidelines (NCCN, SIR) rather than general statements',
      examples: [
        {
          original: 'This procedure is commonly used for liver tumors.',
          corrected: 'Per NCCN Guidelines v3.2025, microwave ablation is recommended as a first-line treatment for unresectable HCC lesions ≤3cm in patients with Child-Pugh A/B cirrhosis.',
          context: 'Specific guideline references add clinical authority',
        },
      ],
      confidence: 0.92,
      appliedCount: 18,
      createdAt: new Date('2026-01-20'),
      updatedAt: new Date('2026-02-12'),
      isActive: true,
    },
    {
      id: 'learning-003',
      sectionKey: 'directClinicalConsequences',
      sectionTitle: 'Direct Clinical Consequences',
      insightType: 'correction',
      description: 'Quantify harm severity using CTCAE grading criteria when describing adverse events',
      examples: [
        {
          original: 'The patient experienced significant pain after the procedure.',
          corrected: 'The patient experienced Grade 3 pain (CTCAE v5.0) requiring IV opioid intervention, resolving to Grade 1 within 48 hours.',
          context: 'CTCAE grading provides standardized severity assessment',
        },
      ],
      confidence: 0.78,
      appliedCount: 8,
      createdAt: new Date('2026-02-01'),
      updatedAt: new Date('2026-02-13'),
      isActive: true,
    },
    {
      id: 'learning-004',
      sectionKey: 'cautionsAndWarnings',
      sectionTitle: 'Cautions and Warnings',
      insightType: 'enhancement',
      description: 'Cross-reference IFU warnings with FDA safety communications when relevant',
      examples: [
        {
          original: 'Users should follow the IFU warnings.',
          corrected: 'Per IFU Section 5.2 and consistent with FDA Safety Communication dated 2025-03-15, operators must verify thermal monitoring system calibration within 24 hours prior to each procedure.',
          context: 'FDA safety communication references strengthen regulatory compliance',
        },
      ],
      confidence: 0.88,
      appliedCount: 15,
      createdAt: new Date('2026-01-25'),
      updatedAt: new Date('2026-02-11'),
      isActive: true,
    },
  ];
};

// Initialize sample data
initializeSampleLearnings();

// Generate unique ID
const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// Submit feedback when a section is modified
export const submitFeedback = async (
  submission: FeedbackSubmission,
  userId: string,
  userName: string
): Promise<SectionFeedback> => {
  const feedback: SectionFeedback = {
    id: generateId(),
    documentId: submission.documentId,
    sectionKey: submission.sectionKey,
    sectionTitle: submission.sectionTitle,
    originalContent: submission.originalContent,
    modifiedContent: submission.modifiedContent || '',
    feedbackType: submission.feedbackType,
    rating: submission.rating,
    userId,
    userName,
    timestamp: new Date(),
    appliedToLearning: false,
  };

  // Generate modification summary if content was changed
  if (submission.modifiedContent && submission.originalContent !== submission.modifiedContent) {
    feedback.modificationSummary = generateModificationSummary(
      submission.originalContent,
      submission.modifiedContent
    );
  }

  feedbackStore.push(feedback);

  // Process feedback into learnings
  await processIntoLearnings(feedback);

  return feedback;
};

// Submit a rating for a section
export const submitRating = async (
  submission: FeedbackSubmission,
  userId: string,
  userName: string
): Promise<SectionRating> => {
  const rating: SectionRating = {
    id: generateId(),
    documentId: submission.documentId,
    sectionKey: submission.sectionKey,
    sectionTitle: submission.sectionTitle,
    rating: submission.rating || 3,
    ratingCategories: submission.ratingCategories || {
      accuracy: 3,
      completeness: 3,
      relevance: 3,
      formatting: 3,
      clinicalAppropriate: 3,
    },
    comment: submission.comment,
    userId,
    userName,
    timestamp: new Date(),
  };

  ratingsStore.push(rating);

  // Also create a feedback entry
  await submitFeedback(
    {
      ...submission,
      feedbackType: 'rating',
    },
    userId,
    userName
  );

  return rating;
};

// Generate a summary of what was changed
const generateModificationSummary = (original: string, modified: string): string => {
  const originalWords = original.split(/\s+/).length;
  const modifiedWords = modified.split(/\s+/).length;
  const wordDiff = modifiedWords - originalWords;

  const changes: string[] = [];

  if (wordDiff > 10) {
    changes.push(`Added ${wordDiff} words`);
  } else if (wordDiff < -10) {
    changes.push(`Removed ${Math.abs(wordDiff)} words`);
  }

  // Check for specific patterns
  if (modified.includes('NCCN') && !original.includes('NCCN')) {
    changes.push('Added NCCN guideline reference');
  }
  if (modified.includes('CTCAE') && !original.includes('CTCAE')) {
    changes.push('Added CTCAE grading');
  }
  if (modified.includes('IFU') && !original.includes('IFU')) {
    changes.push('Added IFU reference');
  }
  if (modified.match(/Lot\s*#?\s*[A-Z0-9-]+/i) && !original.match(/Lot\s*#?\s*[A-Z0-9-]+/i)) {
    changes.push('Added lot number');
  }
  if (modified.match(/Grade\s+\d/i) && !original.match(/Grade\s+\d/i)) {
    changes.push('Added severity grading');
  }

  return changes.length > 0 ? changes.join('; ') : 'Content refined';
};

// Process feedback into learnings
const processIntoLearnings = async (feedback: SectionFeedback): Promise<void> => {
  if (feedback.feedbackType !== 'modification' || !feedback.modifiedContent) {
    return;
  }

  // Check if there's an existing learning for this section that matches
  const existingLearning = learningsStore.find(
    (l) =>
      l.sectionKey === feedback.sectionKey &&
      l.isActive &&
      isSimilarPattern(l, feedback)
  );

  if (existingLearning) {
    // Update existing learning with new example
    existingLearning.examples.push({
      original: feedback.originalContent.substring(0, 200),
      corrected: feedback.modifiedContent.substring(0, 200),
    });
    existingLearning.confidence = Math.min(0.99, existingLearning.confidence + 0.02);
    existingLearning.appliedCount++;
    existingLearning.updatedAt = new Date();
    feedback.appliedToLearning = true;
  } else if (shouldCreateNewLearning(feedback)) {
    // Create a new learning insight
    const newLearning: LearningInsight = {
      id: generateId(),
      sectionKey: feedback.sectionKey,
      sectionTitle: feedback.sectionTitle,
      insightType: determineInsightType(feedback),
      description: generateLearningDescription(feedback),
      examples: [
        {
          original: feedback.originalContent.substring(0, 200),
          corrected: feedback.modifiedContent.substring(0, 200),
        },
      ],
      confidence: 0.5,
      appliedCount: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
    };
    learningsStore.push(newLearning);
    feedback.appliedToLearning = true;
  }
};

// Check if feedback matches an existing learning pattern
const isSimilarPattern = (learning: LearningInsight, feedback: SectionFeedback): boolean => {
  const summary = feedback.modificationSummary || '';
  const description = learning.description.toLowerCase();

  // Check for keyword matches
  const keywords = ['guideline', 'reference', 'grading', 'lot', 'severity', 'IFU', 'CTCAE', 'NCCN'];
  return keywords.some(
    (keyword) =>
      summary.toLowerCase().includes(keyword.toLowerCase()) &&
      description.includes(keyword.toLowerCase())
  );
};

// Determine if we should create a new learning
const shouldCreateNewLearning = (feedback: SectionFeedback): boolean => {
  // Only create learnings for substantial modifications
  const originalLen = feedback.originalContent.length;
  const modifiedLen = feedback.modifiedContent.length;
  const diff = Math.abs(modifiedLen - originalLen);

  return diff > 50 || Boolean(feedback.modificationSummary && feedback.modificationSummary !== 'Content refined');
};

// Determine the type of insight
const determineInsightType = (feedback: SectionFeedback): LearningInsight['insightType'] => {
  const summary = feedback.modificationSummary || '';
  
  if (summary.includes('Added')) return 'enhancement';
  if (summary.includes('Removed')) return 'correction';
  if (summary.includes('reference') || summary.includes('guideline')) return 'preference';
  return 'pattern';
};

// Generate a description for the learning
const generateLearningDescription = (feedback: SectionFeedback): string => {
  const summary = feedback.modificationSummary || 'Content was refined';
  return `User preference: ${summary} in ${feedback.sectionTitle} sections`;
};

// Get learnings for a specific section
export const getLearningsForSection = (sectionKey: string): LearningInsight[] => {
  return learningsStore
    .filter((l) => l.sectionKey === sectionKey && l.isActive)
    .sort((a, b) => b.confidence - a.confidence);
};

// Get all active learnings
export const getAllLearnings = (): LearningInsight[] => {
  return learningsStore
    .filter((l) => l.isActive)
    .sort((a, b) => b.appliedCount - a.appliedCount);
};

// Get RLHF statistics
export const getRLHFStats = (): RLHFStats => {
  const sectionPerformance: RLHFStats['sectionPerformance'] = {};

  // Calculate average ratings per section
  const sectionRatings: Record<string, number[]> = {};
  ratingsStore.forEach((r) => {
    if (!sectionRatings[r.sectionKey]) {
      sectionRatings[r.sectionKey] = [];
    }
    sectionRatings[r.sectionKey].push(r.rating);
  });

  Object.entries(sectionRatings).forEach(([key, ratings]) => {
    const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    const recentRatings = ratings.slice(-5);
    const olderRatings = ratings.slice(0, -5);
    
    let trend = 0;
    if (olderRatings.length > 0 && recentRatings.length > 0) {
      const recentAvg = recentRatings.reduce((a, b) => a + b, 0) / recentRatings.length;
      const olderAvg = olderRatings.reduce((a, b) => a + b, 0) / olderRatings.length;
      trend = (recentAvg - olderAvg) / 5; // Normalize to -1 to 1
    }

    sectionPerformance[key] = {
      averageRating: avg,
      feedbackCount: feedbackStore.filter((f) => f.sectionKey === key).length,
      improvementTrend: Math.max(-1, Math.min(1, trend)),
    };
  });

  // Calculate rating distribution
  const ratingDistribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  ratingsStore.forEach((r) => {
    ratingDistribution[r.rating] = (ratingDistribution[r.rating] || 0) + 1;
  });

  const allRatings = ratingsStore.map((r) => r.rating);
  const averageRating = allRatings.length > 0
    ? allRatings.reduce((a, b) => a + b, 0) / allRatings.length
    : 0;

  return {
    totalFeedbackItems: feedbackStore.length,
    totalLearnings: learningsStore.filter((l) => l.isActive).length,
    averageRating,
    ratingDistribution,
    sectionPerformance,
    topLearnings: learningsStore
      .filter((l) => l.isActive)
      .sort((a, b) => b.appliedCount - a.appliedCount)
      .slice(0, 5),
    recentFeedback: feedbackStore
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10),
  };
};

// Format learnings as prompt context for AI generation
export const formatLearningsForPrompt = (sectionKey: string): string => {
  const learnings = getLearningsForSection(sectionKey);
  
  if (learnings.length === 0) {
    return '';
  }

  const formattedLearnings = learnings
    .slice(0, 3) // Top 3 most relevant
    .map((l, i) => {
      const example = l.examples[0];
      return `${i + 1}. ${l.description}
   - Example improvement: "${example?.original?.substring(0, 100)}..." → "${example?.corrected?.substring(0, 100)}..."`;
    })
    .join('\n');

  return `
## User Preferences and Learnings (Apply these patterns):
${formattedLearnings}
`;
};

// Toggle learning active state
export const toggleLearning = (learningId: string): LearningInsight | null => {
  const learning = learningsStore.find((l) => l.id === learningId);
  if (learning) {
    learning.isActive = !learning.isActive;
    learning.updatedAt = new Date();
    return learning;
  }
  return null;
};

// Delete a learning
export const deleteLearning = (learningId: string): boolean => {
  const index = learningsStore.findIndex((l) => l.id === learningId);
  if (index !== -1) {
    learningsStore.splice(index, 1);
    return true;
  }
  return false;
};

// Get recent feedback for a document
export const getDocumentFeedback = (documentId: string): SectionFeedback[] => {
  return feedbackStore
    .filter((f) => f.documentId === documentId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

// Export the stores for testing
export const _getStores = () => ({
  feedbackStore,
  ratingsStore,
  learningsStore,
});

