// RLHF (Reinforcement Learning with Human Feedback) API Routes
import { Router } from 'express';
import {
  submitFeedback,
  submitRating,
  getLearningsForSection,
  getAllLearnings,
  getRLHFStats,
  formatLearningsForPrompt,
  toggleLearning,
  deleteLearning,
  getDocumentFeedback,
} from '../../services/rlhfService.js';
import type { FeedbackSubmission } from '../../types/rlhf.js';

const router = Router();

// Submit feedback for a section modification
router.post('/feedback', async (req, res) => {
  try {
    const submission: FeedbackSubmission = req.body;
    const userId = req.headers['x-user-id'] as string || 'anonymous';
    const userName = req.headers['x-user-name'] as string || 'Anonymous User';

    if (!submission.documentId || !submission.sectionKey) {
      return res.status(400).json({
        success: false,
        error: 'documentId and sectionKey are required',
      });
    }

    const feedback = await submitFeedback(submission, userId, userName);

    res.json({
      success: true,
      data: feedback,
      message: 'Feedback submitted successfully',
    });
  } catch (error) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit feedback',
    });
  }
});

// Submit a rating for a section
router.post('/rating', async (req, res) => {
  try {
    const submission: FeedbackSubmission = req.body;
    const userId = req.headers['x-user-id'] as string || 'anonymous';
    const userName = req.headers['x-user-name'] as string || 'Anonymous User';

    if (!submission.documentId || !submission.sectionKey || submission.rating === undefined) {
      return res.status(400).json({
        success: false,
        error: 'documentId, sectionKey, and rating are required',
      });
    }

    const rating = await submitRating(submission, userId, userName);

    res.json({
      success: true,
      data: rating,
      message: 'Rating submitted successfully',
    });
  } catch (error) {
    console.error('Error submitting rating:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit rating',
    });
  }
});

// Get all learnings
router.get('/learnings', (_req, res) => {
  try {
    const learnings = getAllLearnings();

    res.json({
      success: true,
      data: learnings,
    });
  } catch (error) {
    console.error('Error fetching learnings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch learnings',
    });
  }
});

// Get learnings for a specific section
router.get('/learnings/:sectionKey', (req, res) => {
  try {
    const { sectionKey } = req.params;
    const learnings = getLearningsForSection(sectionKey);

    res.json({
      success: true,
      data: learnings,
    });
  } catch (error) {
    console.error('Error fetching section learnings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch section learnings',
    });
  }
});

// Get learnings formatted for AI prompt
router.get('/learnings/:sectionKey/prompt', (req, res) => {
  try {
    const { sectionKey } = req.params;
    const promptContext = formatLearningsForPrompt(sectionKey);

    res.json({
      success: true,
      data: {
        sectionKey,
        promptContext,
      },
    });
  } catch (error) {
    console.error('Error formatting learnings for prompt:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to format learnings for prompt',
    });
  }
});

// Get RLHF statistics
router.get('/stats', (_req, res) => {
  try {
    const stats = getRLHFStats();

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Error fetching RLHF stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch RLHF stats',
    });
  }
});

// Toggle a learning's active state
router.patch('/learnings/:learningId/toggle', (req, res) => {
  try {
    const { learningId } = req.params;
    const learning = toggleLearning(learningId);

    if (!learning) {
      return res.status(404).json({
        success: false,
        error: 'Learning not found',
      });
    }

    res.json({
      success: true,
      data: learning,
      message: `Learning ${learning.isActive ? 'activated' : 'deactivated'}`,
    });
  } catch (error) {
    console.error('Error toggling learning:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to toggle learning',
    });
  }
});

// Delete a learning
router.delete('/learnings/:learningId', (req, res) => {
  try {
    const { learningId } = req.params;
    const deleted = deleteLearning(learningId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Learning not found',
      });
    }

    res.json({
      success: true,
      message: 'Learning deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting learning:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete learning',
    });
  }
});

// Get feedback for a specific document
router.get('/document/:documentId/feedback', (req, res) => {
  try {
    const { documentId } = req.params;
    const feedback = getDocumentFeedback(documentId);

    res.json({
      success: true,
      data: feedback,
    });
  } catch (error) {
    console.error('Error fetching document feedback:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch document feedback',
    });
  }
});

export default router;
