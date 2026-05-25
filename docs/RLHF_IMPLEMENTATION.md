# RLHF (Reinforcement Learning with Human Feedback) in the HHE Agentic Application

## Overview

The HHE application implements a **Reinforcement Learning with Human Feedback (RLHF)** system to continuously improve AI-generated content based on user edits, ratings, and preferences. This feedback loop enables the AI agents to learn from expert corrections and produce higher-quality, domain-appropriate HHE documents over time.

---

## What is RLHF?

**RLHF** is a machine learning paradigm where human feedback is used to guide and refine AI model outputs. In the HHE application, RLHF is implemented as:

- **Feedback Collection**: Capture user edits, ratings, and comments on AI-generated content.
- **Learning Extraction**: Analyze feedback to extract actionable learnings and patterns.
- **Prompt Augmentation**: Inject learnings into AI agent prompts for future document generation.
- **Continuous Improvement**: Track statistics and trends to measure improvement over time.

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         RLHF Feedback Loop                                      │
│                                                                                 │
│   ┌──────────────┐      ┌──────────────┐      ┌──────────────┐                  │
│   │ AI Generates │ ──▶  │ User Reviews │ ──▶  │ User Edits/  │                  │
│   │ Section      │      │ Content      │      │ Rates Content│                  │
│   └──────────────┘      └──────────────┘      └──────┬───────┘                  │
│                                                      │                          │
│                                                      ▼                          │
│   ┌──────────────┐      ┌──────────────┐      ┌──────────────┐                  │
│   │ AI Uses      │ ◀──  │ Learnings    │ ◀──  │ Feedback     │                  │
│   │ Learnings    │      │ Extracted    │      │ Stored       │                  │
│   └──────────────┘      └──────────────┘      └──────────────┘                  │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## RLHF Data Model

### Core Types (`src/types/rlhf.ts`)

| Type               | Description                                                    |
|--------------------|----------------------------------------------------------------|
| `SectionFeedback`  | Records user edits, ratings, and feedback per document section |
| `SectionRating`    | Captures multi-category ratings (accuracy, completeness, etc.) |
| `LearningInsight`  | Extracted learning from feedback (pattern, preference, etc.)   |
| `RLHFStats`        | Aggregate statistics for dashboard and monitoring              |
| `FeedbackSubmission` | Input payload for submitting feedback                        |

### SectionFeedback

```typescript
interface SectionFeedback {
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
```

### LearningInsight

```typescript
interface LearningInsight {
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
```

---

## How RLHF Works in HHE

### 1. Feedback Collection

When a user edits or rates an AI-generated section, the frontend submits feedback to the backend:

- **Modification**: User edits the AI-generated content directly.
- **Rating**: User provides a star rating (1-5) and optional comments.
- **Acceptance/Rejection**: User accepts or rejects a section.

**API Endpoints** (`src/server/routes/rlhf.ts`):

| Endpoint                        | Method | Description                              |
|----------------------------------|--------|------------------------------------------|
| `/api/rlhf/feedback`             | POST   | Submit section modification feedback     |
| `/api/rlhf/rating`               | POST   | Submit section rating                    |
| `/api/rlhf/learnings`            | GET    | Get all active learnings                 |
| `/api/rlhf/learnings/:sectionKey`| GET    | Get learnings for a specific section     |
| `/api/rlhf/learnings/:sectionKey/prompt` | GET | Get learnings formatted for AI prompt |
| `/api/rlhf/stats`                | GET    | Get RLHF statistics                      |
| `/api/rlhf/learnings/:id/toggle` | PATCH  | Enable/disable a learning                |
| `/api/rlhf/learnings/:id`        | DELETE | Delete a learning                        |

---

### 2. Learning Extraction

When feedback is submitted, the service (`src/services/rlhfService.ts`) analyzes the changes and extracts learnings:

- **Modification Summary**: Auto-generates a summary of what was changed (e.g., "Added NCCN guideline reference").
- **Pattern Matching**: Checks if the feedback matches an existing learning.
- **New Learning Creation**: If the modification is substantial and novel, creates a new `LearningInsight`.

**Insight Types:**

| Type         | Description                                      |
|--------------|--------------------------------------------------|
| `pattern`    | Recurring structural or content pattern          |
| `preference` | User/domain preference (e.g., cite guidelines)   |
| `correction` | Error correction pattern                         |
| `enhancement`| Content enrichment pattern                       |

**Example Learning:**

```typescript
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
  isActive: true,
}
```

---

### 3. Prompt Augmentation

Active learnings are injected into agent prompts during document generation. This is done by the `formatLearningsForPrompt` function:

```typescript
export const formatLearningsForPrompt = (sectionKey: string): string => {
  const learnings = getLearningsForSection(sectionKey);
  if (learnings.length === 0) return '';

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
```

**In the orchestrator**, learnings are added to the context before calling each agent:

```typescript
const issueDescLearnings = formatLearningsForPrompt('issueDescription');
const issueDescResponse = await this.issueDescriptionAgent.generateSection({
  ...context,
  learningsContext: issueDescLearnings,
});
```

---

### 4. UI Components

#### Feedback Panel (`src/components/FeedbackPanel.tsx`)

- Displays on AI-generated sections
- Allows users to rate content (1-5 stars)
- Supports quick thumbs up/down feedback
- Collects multi-category ratings (accuracy, completeness, relevance, formatting, clinical tone)
- Shows confirmation after feedback submission

#### Learnings Drawer (`src/components/LearningsDrawer.tsx`)

- Displays all accumulated learnings
- Shows RLHF statistics (average rating, feedback count, improvement trends)
- Allows users to enable/disable or delete learnings
- Filters learnings by section

---

## Data Flow Diagram

```
[User edits/rates AI section]
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  Frontend (FeedbackPanel)                                                       │
│    └─ Calls POST /api/rlhf/feedback or /api/rlhf/rating                        │
└────────────────────────────────────────────┬────────────────────────────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  Backend (routes/rlhf.ts)                                                       │
│    └─ Calls rlhfService.submitFeedback() or submitRating()                     │
└────────────────────────────────────────────┬────────────────────────────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  RLHF Service (services/rlhfService.ts)                                         │
│    └─ Stores feedback, generates modification summary                           │
│    └─ Calls processIntoLearnings() to extract patterns                         │
│    └─ Updates or creates LearningInsight in learningsStore                     │
└────────────────────────────────────────────┬────────────────────────────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  Learnings Store                                                                │
│    └─ In-memory (demo) or DB (production)                                       │
│    └─ Queried by formatLearningsForPrompt() during document generation         │
└────────────────────────────────────────────┬────────────────────────────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  Agent Prompt                                                                   │
│    └─ Learnings injected as context: "User Preferences and Learnings"          │
│    └─ AI generates improved content based on learnings                         │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## RLHF Statistics

The service provides aggregate statistics for monitoring and dashboards:

```typescript
interface RLHFStats {
  totalFeedbackItems: number;
  totalLearnings: number;
  averageRating: number;
  ratingDistribution: Record<number, number>; // {1: n, 2: n, ...}
  sectionPerformance: Record<string, {
    averageRating: number;
    feedbackCount: number;
    improvementTrend: number; // -1 to 1, positive = improving
  }>;
  topLearnings: LearningInsight[];
  recentFeedback: SectionFeedback[];
}
```

---

## Example: End-to-End Flow

1. **User generates an HHE document**.
2. **AI agents produce content** (learnings are injected into prompts if available).
3. **User reviews the Clinical Context section**, edits it to add a specific NCCN guideline reference.
4. **Frontend submits feedback** to `/api/rlhf/feedback` with original and modified content.
5. **RLHF service** stores the feedback, detects "Added NCCN guideline reference", and either:
   - Updates an existing learning (increases confidence/appliedCount), or
   - Creates a new learning insight.
6. **Next time** a Clinical Context section is generated, the orchestrator injects the learning into the agent prompt.
7. **AI agent** produces content that now includes NCCN guideline references by default.

---

## Benefits of RLHF in HHE

- **Continuous Improvement**: AI learns from every user correction.
- **Domain Adaptation**: Captures organization-specific preferences and standards.
- **Transparency**: Users can view and manage all learnings.
- **Measurable Quality**: Statistics and trends show improvement over time.
- **Expert Knowledge Capture**: Codifies expert corrections for future use.

---

## Extending the RLHF System

- **Database Persistence**: Replace in-memory stores with a database for production.
- **Model Fine-Tuning**: Export learnings for offline model fine-tuning.
- **Multi-User Learnings**: Aggregate feedback across users and roles.
- **A/B Testing**: Compare performance with/without specific learnings.

---

## References

- [OpenAI: RLHF for Language Models](https://openai.com/research/learning-from-human-preferences)
- [Azure OpenAI Service](https://learn.microsoft.com/en-us/azure/ai-services/openai/)
- [React Documentation](https://react.dev/)

---

*For more details, see `src/services/rlhfService.ts`, `src/types/rlhf.ts`, and `src/components/FeedbackPanel.tsx`.*
