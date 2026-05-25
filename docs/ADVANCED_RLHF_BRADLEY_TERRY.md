# Advanced RLHF: Bradley-Terry Model for the HHE Agentic Application

## Overview

This document describes how **Reinforcement Learning with Human Feedback (RLHF)** can be enhanced in the HHE application using a **Bradley-Terry model** for pairwise preference ranking. This approach provides a statistically principled way to learn from user edits and feedback, improving AI-generated document quality over time.

---

## 1. What is RLHF?

**Reinforcement Learning with Human Feedback (RLHF)** is a machine learning paradigm where human preferences are used to guide and improve AI model outputs.

### Traditional RLHF Pipeline

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                        Traditional RLHF Pipeline                                │
│                                                                                 │
│   ┌──────────────┐      ┌──────────────┐      ┌──────────────┐                  │
│   │ 1. Supervised│ ──▶  │ 2. Reward    │ ──▶  │ 3. RL Fine-  │                  │
│   │ Fine-Tuning  │      │ Model Train  │      │ Tuning (PPO) │                  │
│   │ (SFT)        │      │              │      │              │                  │
│   └──────────────┘      └──────────────┘      └──────────────┘                  │
│         │                     │                     │                           │
│         ▼                     ▼                     ▼                           │
│   Human-labeled         Pairwise preference    Policy optimized                 │
│   demonstrations        comparisons            to maximize reward               │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### RLHF Variants

| Variant                        | Description                                                    |
|--------------------------------|----------------------------------------------------------------|
| **Traditional RLHF (PPO)**     | Train reward model, then fine-tune LLM with PPO                |
| **Direct Preference Optimization (DPO)** | Skip reward model, directly optimize from preferences |
| **In-Context RLHF**            | Inject learnings into prompts (no model retraining)            |
| **Online RLHF**                | Learn continuously from real-time user feedback                |

---

## 2. What is the Bradley-Terry Model?

The **Bradley-Terry model** is a probabilistic model for pairwise comparisons. It estimates the "quality" or "strength" of each item based on which items are preferred over others.

### Mathematical Formulation

Given two items $i$ and $j$ with quality scores $\pi_i$ and $\pi_j$, the probability that item $i$ is preferred over item $j$ is:

$$
P(i > j) = \frac{\pi_i}{\pi_i + \pi_j}
$$

Or, using log-scores $\beta_i = \log(\pi_i)$:

$$
P(i > j) = \frac{1}{1 + e^{-(\beta_i - \beta_j)}} = \sigma(\beta_i - \beta_j)
$$

where $\sigma$ is the sigmoid function.

### Why Bradley-Terry for RLHF?

- **Pairwise feedback is natural**: When a user edits AI content, they implicitly prefer their version over the AI's.
- **Handles inconsistency**: Different users may have different preferences; Bradley-Terry aggregates them.
- **Produces a ranking**: All learnings/sections can be ranked by estimated quality.

---

## 3. Applying Bradley-Terry to HHE

### 3.1 The Preference Signal

In HHE, every time a user edits an AI-generated section, we have a **pairwise preference**:

- **Loser**: Original AI-generated content
- **Winner**: User-modified content

We can also extract which **learnings** (patterns, preferences, corrections) were present in each version.

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│  User Edit Creates a Pairwise Preference                                       │
│                                                                                 │
│   ┌───────────────────────────┐      ┌───────────────────────────┐              │
│   │ AI-Generated (Original)   │  <   │ User-Edited (Modified)    │              │
│   │ - No guideline reference  │      │ - Added NCCN reference    │              │
│   │ - Generic language        │      │ - Specific terminology    │              │
│   └───────────────────────────┘      └───────────────────────────┘              │
│                                                                                 │
│   Implicit preference: User version is BETTER                                   │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Tracking Learning "Wins" and "Losses"

For each learning (e.g., "Reference NCCN guidelines"), track:

- **Win**: User edit added or preserved this pattern
- **Loss**: User edit removed this pattern, or AI included it but user removed it

```typescript
interface LearningBTScore {
  learningId: string;
  wins: number;      // User edits that added/preserved this pattern
  losses: number;    // User edits that removed this pattern
  btScore: number;   // Estimated Bradley-Terry quality score
}
```

### 3.3 Estimating Bradley-Terry Scores

For each learning, estimate the quality score using maximum likelihood:

$$
\hat{\beta}_i = \log\left(\frac{\text{wins}_i + \epsilon}{\text{losses}_i + \epsilon}\right)
$$

where $\epsilon$ is a small smoothing constant (e.g., 1) to avoid division by zero.

**Or**, use iterative MLE (for more accuracy with many learnings):

```
repeat until convergence:
    for each learning i:
        β_i = log( wins_i / (sum over j of P(i > j) for all comparisons involving i) )
```

---

## 4. Implementation in HHE

### 4.1 Data Structures

```typescript
// Bradley-Terry score for each learning
interface LearningBTScore {
  learningId: string;
  sectionKey: string;
  wins: number;
  losses: number;
  btScore: number;      // log-odds, higher = better
  confidence: number;   // based on total comparisons
  updatedAt: Date;
}

// Pairwise comparison record
interface PairwiseComparison {
  id: string;
  sectionKey: string;
  winnerId: string;     // learning or content version that "won"
  loserId: string;      // learning or content version that "lost"
  userId: string;
  timestamp: Date;
  context?: string;     // e.g., document type, product family
}
```

### 4.2 Updating Scores on Feedback

```typescript
/**
 * Update Bradley-Terry scores when a user edits a section.
 * @param originalContent - AI-generated content
 * @param modifiedContent - User-edited content
 * @param sectionKey - The section being edited
 */
function updateBradleyTerryScores(
  originalContent: string,
  modifiedContent: string,
  sectionKey: string
): void {
  // 1. Detect which learnings are present in each version
  const originalLearnings = detectLearnings(originalContent, sectionKey);
  const modifiedLearnings = detectLearnings(modifiedContent, sectionKey);

  // 2. Learnings added by user = wins
  const added = modifiedLearnings.filter(l => !originalLearnings.includes(l));
  for (const learningId of added) {
    incrementWin(learningId);
  }

  // 3. Learnings removed by user = losses
  const removed = originalLearnings.filter(l => !modifiedLearnings.includes(l));
  for (const learningId of removed) {
    incrementLoss(learningId);
  }

  // 4. Recompute Bradley-Terry scores
  recomputeBTScores();
}

/**
 * Recompute Bradley-Terry scores for all learnings.
 * Uses simple log-odds estimator with smoothing.
 */
function recomputeBTScores(): void {
  const epsilon = 1; // Laplace smoothing
  for (const learning of btScoreStore) {
    learning.btScore = Math.log((learning.wins + epsilon) / (learning.losses + epsilon));
    learning.confidence = Math.min(1, (learning.wins + learning.losses) / 20); // Saturates at 20 comparisons
    learning.updatedAt = new Date();
  }
}
```

### 4.3 Using Scores for Prompt Injection

When generating a section, select the **top-ranked learnings** by Bradley-Terry score:

```typescript
/**
 * Get the best learnings for a section, ranked by Bradley-Terry score.
 */
function getTopLearningsForPrompt(sectionKey: string, topN: number = 3): LearningInsight[] {
  return btScoreStore
    .filter(s => s.sectionKey === sectionKey && s.btScore > 0)
    .sort((a, b) => b.btScore - a.btScore)
    .slice(0, topN)
    .map(s => getLearningById(s.learningId));
}
```

---

## 5. Full Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                        Bradley-Terry RLHF Data Flow                             │
│                                                                                 │
│   ┌──────────────┐      ┌──────────────┐      ┌──────────────┐                  │
│   │ User Edits   │ ──▶  │ Detect       │ ──▶  │ Record Win/  │                  │
│   │ Section      │      │ Learnings    │      │ Loss per     │                  │
│   │              │      │ (orig/mod)   │      │ Learning     │                  │
│   └──────────────┘      └──────────────┘      └──────┬───────┘                  │
│                                                      │                          │
│                                                      ▼                          │
│   ┌──────────────┐      ┌──────────────┐      ┌──────────────┐                  │
│   │ Inject Top   │ ◀──  │ Rank by      │ ◀──  │ Recompute    │                  │
│   │ Learnings    │      │ BT Score     │      │ BT Scores    │                  │
│   │ into Prompt  │      │              │      │              │                  │
│   └──────────────┘      └──────────────┘      └──────────────┘                  │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Example: Learning Ranking

| Learning                                 | Wins | Losses | BT Score | Rank |
|------------------------------------------|------|--------|----------|------|
| Reference NCCN guidelines                | 18   | 2      | 2.20     | 1    |
| Include lot numbers                      | 12   | 3      | 1.39     | 2    |
| Use CTCAE grading                        | 8    | 4      | 0.69     | 3    |
| Add FDA safety communication references  | 5    | 5      | 0.00     | 4    |
| Use generic clinical language            | 2    | 10     | -1.39    | 5    |

**Interpretation:**  
Learnings with positive BT scores are preferred by users; those with negative scores are actively removed. Only top-scoring learnings are injected into prompts.

---

## 7. Advantages of Bradley-Terry for HHE

| Advantage                        | Explanation                                                    |
|----------------------------------|----------------------------------------------------------------|
| **Principled ranking**           | Statistically grounded, not just heuristic counts              |
| **Handles conflicting feedback** | Aggregates preferences from multiple users                     |
| **Confidence estimation**        | More comparisons = higher confidence                           |
| **Interpretable**                | Log-odds scores are easy to explain                            |
| **Extensible**                   | Can add contextual factors (product, section, user role)       |

---

## 8. Extensions and Future Work

### 8.1 Contextual Bradley-Terry

Add context features (product family, section type, user role) to estimate context-specific scores:

$$
P(i > j | x) = \sigma(\beta_i(x) - \beta_j(x))
$$

### 8.2 Thompson Sampling for Exploration

Instead of always using the top learnings, sample from the posterior to explore new/uncertain learnings:

```typescript
function sampleLearningByThompson(sectionKey: string): LearningInsight {
  // Sample from Beta(wins+1, losses+1) for each learning
  // Select the one with the highest sample
}
```

### 8.3 Integration with Reward Model

Train a neural reward model on (content, rating) pairs, use Bradley-Terry to rank content versions, and combine both signals.

---

## 9. Comparison: Current RLHF vs. Bradley-Terry

| Aspect                  | Current System                | With Bradley-Terry             |
|-------------------------|-------------------------------|--------------------------------|
| Learning ranking        | `appliedCount` (simple count) | Log-odds from pairwise prefs   |
| Conflicting feedback    | Not handled                   | Aggregated statistically       |
| Confidence estimation   | Fixed increment               | Based on # comparisons         |
| Exploration/exploitation| None                          | Can add Thompson Sampling      |
| Explainability          | Low                           | High (log-odds, win/loss)      |

---

## 10. References

- **Bradley, R. A., & Terry, M. E. (1952)**. Rank Analysis of Incomplete Block Designs: I. The Method of Paired Comparisons. *Biometrika*.
- **Christiano, P., et al. (2017)**. Deep Reinforcement Learning from Human Preferences. *NeurIPS*.
- **Ouyang, L., et al. (2022)**. Training language models to follow instructions with human feedback. *OpenAI*.
- **Rafailov, R., et al. (2023)**. Direct Preference Optimization: Your Language Model is Secretly a Reward Model. *NeurIPS*.

---

## 11. Detailed RLHF System Architecture

This section provides a comprehensive, end-to-end view of how feedback flows through the HHE RLHF system—from user actions to model improvement.

---

### 11.1 Complete System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 HHE RLHF SYSTEM ARCHITECTURE                                        │
│                                                                                                     │
│  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐   │
│  │                                    USER INTERFACE LAYER                                      │   │
│  │                                                                                              │   │
│  │   ┌────────────────────┐   ┌────────────────────┐   ┌────────────────────┐                  │   │
│  │   │   STAR RATING      │   │   CONTENT EDIT     │   │   QUICK FEEDBACK   │                  │   │
│  │   │   ★★★★☆ (4/5)      │   │   [Original] →     │   │   👍 Thumbs Up     │                  │   │
│  │   │                    │   │   [Modified]       │   │   👎 Thumbs Down   │                  │   │
│  │   │   + Category Scores│   │                    │   │                    │                  │   │
│  │   │   - Accuracy: 4    │   │   + Summary of     │   │   (Quick accept/   │                  │   │
│  │   │   - Completeness: 5│   │     changes        │   │    reject)         │                  │   │
│  │   │   - Relevance: 4   │   │   - "Added NCCN"   │   │                    │                  │   │
│  │   │   - Formatting: 3  │   │   - "Added lot #"  │   │                    │                  │   │
│  │   │   - Clinical: 5    │   │                    │   │                    │                  │   │
│  │   │                    │   │                    │   │                    │                  │   │
│  │   │   + Comment        │   │                    │   │                    │                  │   │
│  │   └─────────┬──────────┘   └─────────┬──────────┘   └─────────┬──────────┘                  │   │
│  │             │                        │                        │                             │   │
│  └─────────────┼────────────────────────┼────────────────────────┼─────────────────────────────┘   │
│                │                        │                        │                                  │
│                ▼                        ▼                        ▼                                  │
│  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐   │
│  │                                    FEEDBACK COLLECTION LAYER                                 │   │
│  │                                                                                              │   │
│  │   ┌─────────────────────────────────────────────────────────────────────────────────────┐   │   │
│  │   │                              POST /api/rlhf/feedback                                 │   │   │
│  │   │                              POST /api/rlhf/rating                                   │   │   │
│  │   └─────────────────────────────────────────────────────────────────────────────────────┘   │   │
│  │                                            │                                                 │   │
│  │                                            ▼                                                 │   │
│  │   ┌─────────────────────────────────────────────────────────────────────────────────────┐   │   │
│  │   │                         FEEDBACK NORMALIZATION & STORAGE                             │   │   │
│  │   │                                                                                      │   │   │
│  │   │   SectionFeedback {                    SectionRating {                               │   │   │
│  │   │     documentId: "doc-123"                documentId: "doc-123"                       │   │   │
│  │   │     sectionKey: "clinicalContext"        sectionKey: "clinicalContext"              │   │   │
│  │   │     originalContent: "..."               rating: 4                                  │   │   │
│  │   │     modifiedContent: "..."               ratingCategories: {                        │   │   │
│  │   │     feedbackType: "modification"           accuracy: 4,                             │   │   │
│  │   │     modificationSummary: "Added NCCN"      completeness: 5,                         │   │   │
│  │   │     userId: "dr-smith"                     relevance: 4,                            │   │   │
│  │   │     timestamp: 2026-02-17                  formatting: 3,                           │   │   │
│  │   │   }                                        clinicalAppropriate: 5                   │   │   │
│  │   │                                          }                                          │   │   │
│  │   │                                          comment: "Good but needs formatting"       │   │   │
│  │   │                                        }                                            │   │   │
│  │   └─────────────────────────────────────────────────────────────────────────────────────┘   │   │
│  │                                                                                              │   │
│  └──────────────────────────────────────────────┬───────────────────────────────────────────────┘   │
│                                                 │                                                   │
│                                                 ▼                                                   │
│  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐   │
│  │                                    LEARNING EXTRACTION LAYER                                 │   │
│  │                                                                                              │   │
│  │   ┌───────────────────────────────────────────────────────────────────────────────────┐     │   │
│  │   │                           FEATURE EXTRACTION                                       │     │   │
│  │   │                                                                                    │     │   │
│  │   │   Original Content                      Modified Content                           │     │   │
│  │   │   ───────────────                       ────────────────                           │     │   │
│  │   │   "This procedure is commonly           "Per NCCN Guidelines v3.2025,              │     │   │
│  │   │    used for liver tumors."               microwave ablation is recommended         │     │   │
│  │   │                                          for unresectable HCC lesions ≤3cm."       │     │   │
│  │   │                                                                                    │     │   │
│  │   │   Extracted Features (Binary):          Extracted Features (Binary):              │     │   │
│  │   │   ┌─────────────────────────┐           ┌─────────────────────────┐               │     │   │
│  │   │   │ has_nccn_ref:      0    │           │ has_nccn_ref:      1    │               │     │   │
│  │   │   │ has_ctcae_grade:   0    │           │ has_ctcae_grade:   0    │               │     │   │
│  │   │   │ has_lot_number:    0    │           │ has_lot_number:    0    │               │     │   │
│  │   │   │ has_ifu_ref:       0    │           │ has_ifu_ref:       0    │               │     │   │
│  │   │   │ has_fda_ref:       0    │           │ has_fda_ref:       0    │               │     │   │
│  │   │   │ has_specific_size: 0    │           │ has_specific_size: 1    │ (≤3cm)        │     │   │
│  │   │   │ word_count:        8    │           │ word_count:        15   │               │     │   │
│  │   │   └─────────────────────────┘           └─────────────────────────┘               │     │   │
│  │   │                                                                                    │     │   │
│  │   │   DIFF: has_nccn_ref +1, has_specific_size +1, word_count +7                      │     │   │
│  │   └───────────────────────────────────────────────────────────────────────────────────┘     │   │
│  │                                            │                                                 │   │
│  │                                            ▼                                                 │   │
│  │   ┌───────────────────────────────────────────────────────────────────────────────────┐     │   │
│  │   │                        PAIRWISE COMPARISON GENERATION                              │     │   │
│  │   │                                                                                    │     │   │
│  │   │   For each feature that changed:                                                   │     │   │
│  │   │                                                                                    │     │   │
│  │   │   ┌─────────────────────────────────────────────────────────────────────────────┐ │     │   │
│  │   │   │  Feature: "has_nccn_ref"                                                    │ │     │   │
│  │   │   │  Original: 0 (absent)  →  Modified: 1 (present)                             │ │     │   │
│  │   │   │  Verdict: WIN for learning "Reference NCCN guidelines"                      │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │  PairwiseComparison {                                                       │ │     │   │
│  │   │   │    winnerId: "learning-002" // NCCN guideline learning                      │ │     │   │
│  │   │   │    loserId: "baseline"      // No guideline reference                       │ │     │   │
│  │   │   │    sectionKey: "clinicalContext"                                            │ │     │   │
│  │   │   │    weight: 1.0                                                              │ │     │   │
│  │   │   │  }                                                                          │ │     │   │
│  │   │   └─────────────────────────────────────────────────────────────────────────────┘ │     │   │
│  │   │                                                                                    │     │   │
│  │   └───────────────────────────────────────────────────────────────────────────────────┘     │   │
│  │                                            │                                                 │   │
│  │                                            ▼                                                 │   │
│  │   ┌───────────────────────────────────────────────────────────────────────────────────┐     │   │
│  │   │                        RATING → REWARD SIGNAL CONVERSION                           │     │   │
│  │   │                                                                                    │     │   │
│  │   │   Star Rating (1-5) → Normalized Reward Signal                                    │     │   │
│  │   │                                                                                    │     │   │
│  │   │   ┌─────────────────────────────────────────────────────────────────────────────┐ │     │   │
│  │   │   │  Rating: 4/5                                                                │ │     │   │
│  │   │   │  Normalized: (4 - 3) / 2 = 0.5  (range: -1 to +1)                           │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │  Category Breakdown:                                                        │ │     │   │
│  │   │   │  ┌──────────────────────┬─────────┬────────────┬─────────────────────────┐  │ │     │   │
│  │   │   │  │ Category             │ Rating  │ Normalized │ Weight                  │  │ │     │   │
│  │   │   │  ├──────────────────────┼─────────┼────────────┼─────────────────────────┤  │ │     │   │
│  │   │   │  │ Accuracy             │ 4       │ +0.5       │ 0.25                    │  │ │     │   │
│  │   │   │  │ Completeness         │ 5       │ +1.0       │ 0.20                    │  │ │     │   │
│  │   │   │  │ Relevance            │ 4       │ +0.5       │ 0.20                    │  │ │     │   │
│  │   │   │  │ Formatting           │ 3       │  0.0       │ 0.15                    │  │ │     │   │
│  │   │   │  │ Clinical Appropriate │ 5       │ +1.0       │ 0.20                    │  │ │     │   │
│  │   │   │  └──────────────────────┴─────────┴────────────┴─────────────────────────┘  │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │  Weighted Reward = 0.25(0.5) + 0.20(1.0) + 0.20(0.5) + 0.15(0) + 0.20(1.0)  │ │     │   │
│  │   │   │                  = 0.125 + 0.20 + 0.10 + 0 + 0.20 = 0.625                   │ │     │   │
│  │   │   └─────────────────────────────────────────────────────────────────────────────┘ │     │   │
│  │   │                                                                                    │     │   │
│  │   └───────────────────────────────────────────────────────────────────────────────────┘     │   │
│  │                                                                                              │   │
│  └──────────────────────────────────────────────┬───────────────────────────────────────────────┘   │
│                                                 │                                                   │
│                                                 ▼                                                   │
│  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐   │
│  │                                    MODEL TRAINING LAYER                                      │   │
│  │                                                                                              │   │
│  │   ┌───────────────────────────────────────────────────────────────────────────────────┐     │   │
│  │   │                         BRADLEY-TERRY SCORE UPDATE                                 │     │   │
│  │   │                                                                                    │     │   │
│  │   │   For each learning i with new pairwise comparison:                                │     │   │
│  │   │                                                                                    │     │   │
│  │   │   ┌─────────────────────────────────────────────────────────────────────────────┐ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   IF user added feature → INCREMENT wins[i]                                 │ │     │   │
│  │   │   │   IF user removed feature → INCREMENT losses[i]                             │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   RECOMPUTE Bradley-Terry Score:                                            │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │           ⎛ wins_i + ε ⎞                                                    │ │     │   │
│  │   │   │   β_i = ln⎜────────────⎟     where ε = 1 (Laplace smoothing)                │ │     │   │
│  │   │   │           ⎝ losses_i + ε⎠                                                   │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   Example:                                                                  │ │     │   │
│  │   │   │   Learning "Reference NCCN guidelines": wins=19, losses=2                   │ │     │   │
│  │   │   │   β = ln((19+1)/(2+1)) = ln(20/3) = ln(6.67) = 1.90                         │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   └─────────────────────────────────────────────────────────────────────────────┘ │     │   │
│  │   │                                                                                    │     │   │
│  │   └───────────────────────────────────────────────────────────────────────────────────┘     │   │
│  │                                            │                                                 │   │
│  │                                            ▼                                                 │   │
│  │   ┌───────────────────────────────────────────────────────────────────────────────────┐     │   │
│  │   │                         RIDGE REGRESSION (OPTIONAL)                                │     │   │
│  │   │                                                                                    │     │   │
│  │   │   Train model to predict rating from content features:                             │     │   │
│  │   │                                                                                    │     │   │
│  │   │   rating = w₀ + w₁·has_nccn + w₂·has_ctcae + w₃·has_lot + ... + λ||w||²           │     │   │
│  │   │                                                                                    │     │   │
│  │   │   Training Data:                                                                   │     │   │
│  │   │   ┌─────────────────────────────────────────────────────────────────────────────┐ │     │   │
│  │   │   │ has_nccn │ has_ctcae │ has_lot │ has_ifu │ word_count │ → │ rating │        │ │     │   │
│  │   │   ├──────────┼───────────┼─────────┼─────────┼────────────┼───┼────────┤        │ │     │   │
│  │   │   │    1     │     0     │    1    │    1    │    150     │ → │  4.5   │        │ │     │   │
│  │   │   │    1     │     1     │    0    │    0    │    120     │ → │  4.2   │        │ │     │   │
│  │   │   │    0     │     0     │    0    │    0    │     80     │ → │  2.8   │        │ │     │   │
│  │   │   │    1     │     1     │    1    │    1    │    180     │ → │  4.8   │        │ │     │   │
│  │   │   └─────────────────────────────────────────────────────────────────────────────┘ │     │   │
│  │   │                                                                                    │     │   │
│  │   │   Learned Weights (Example):                                                       │     │   │
│  │   │   ┌─────────────────────────────────────────────────────────────────────────────┐ │     │   │
│  │   │   │ Feature       │ Weight (w) │ Interpretation                                 │ │     │   │
│  │   │   ├───────────────┼────────────┼────────────────────────────────────────────────┤ │     │   │
│  │   │   │ has_nccn_ref  │   +0.82    │ Strong positive impact on quality              │ │     │   │
│  │   │   │ has_ctcae     │   +0.65    │ Moderate positive impact                       │ │     │   │
│  │   │   │ has_lot_num   │   +0.45    │ Positive impact                                │ │     │   │
│  │   │   │ has_ifu_ref   │   +0.38    │ Positive impact                                │ │     │   │
│  │   │   │ word_count    │   +0.01    │ Slight positive (more detail = better)         │ │     │   │
│  │   │   │ intercept     │   +2.50    │ Baseline quality                               │ │     │   │
│  │   │   └─────────────────────────────────────────────────────────────────────────────┘ │     │   │
│  │   │                                                                                    │     │   │
│  │   └───────────────────────────────────────────────────────────────────────────────────┘     │   │
│  │                                            │                                                 │   │
│  │                                            ▼                                                 │   │
│  │   ┌───────────────────────────────────────────────────────────────────────────────────┐     │   │
│  │   │                         LEARNING STORE UPDATE                                      │     │   │
│  │   │                                                                                    │     │   │
│  │   │   LearningInsight {                                                                │     │   │
│  │   │     id: "learning-002"                                                             │     │   │
│  │   │     sectionKey: "clinicalContext"                                                  │     │   │
│  │   │     description: "Reference NCCN guidelines"                                       │     │   │
│  │   │     insightType: "preference"                                                      │     │   │
│  │   │                                                                                    │     │   │
│  │   │     // Bradley-Terry Stats                                                         │     │   │
│  │   │     wins: 19                                                                       │     │   │
│  │   │     losses: 2                                                                      │     │   │
│  │   │     btScore: 1.90                                                                  │     │   │
│  │   │                                                                                    │     │   │
│  │   │     // Ridge Regression Stats                                                      │     │   │
│  │   │     featureWeight: 0.82                                                            │     │   │
│  │   │                                                                                    │     │   │
│  │   │     // Combined Score (for ranking)                                                │     │   │
│  │   │     combinedScore: 0.6 * normalize(btScore) + 0.4 * normalize(featureWeight)       │     │   │
│  │   │                  = 0.6 * 0.85 + 0.4 * 0.82 = 0.84                                   │     │   │
│  │   │                                                                                    │     │   │
│  │   │     confidence: min(1, (wins + losses) / 20) = min(1, 21/20) = 1.0                 │     │   │
│  │   │     isActive: true                                                                 │     │   │
│  │   │   }                                                                                │     │   │
│  │   │                                                                                    │     │   │
│  │   └───────────────────────────────────────────────────────────────────────────────────┘     │   │
│  │                                                                                              │   │
│  └──────────────────────────────────────────────┬───────────────────────────────────────────────┘   │
│                                                 │                                                   │
│                                                 ▼                                                   │
│  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐   │
│  │                                    PROMPT INJECTION LAYER                                    │   │
│  │                                                                                              │   │
│  │   ┌───────────────────────────────────────────────────────────────────────────────────┐     │   │
│  │   │                         LEARNING SELECTION (Thompson Sampling)                     │     │   │
│  │   │                                                                                    │     │   │
│  │   │   For each learning, sample from posterior:                                        │     │   │
│  │   │                                                                                    │     │   │
│  │   │   sample_i ~ Beta(wins_i + 1, losses_i + 1)                                        │     │   │
│  │   │                                                                                    │     │   │
│  │   │   ┌─────────────────────────────────────────────────────────────────────────────┐ │     │   │
│  │   │   │ Learning                          │ Beta(α, β)   │ Sample │ Selected?       │ │     │   │
│  │   │   ├───────────────────────────────────┼──────────────┼────────┼─────────────────┤ │     │   │
│  │   │   │ Reference NCCN guidelines         │ Beta(20, 3)  │ 0.87   │ ✓ (Top 1)       │ │     │   │
│  │   │   │ Include lot numbers               │ Beta(13, 4)  │ 0.72   │ ✓ (Top 2)       │ │     │   │
│  │   │   │ Use CTCAE grading                 │ Beta(9, 5)   │ 0.58   │ ✓ (Top 3)       │ │     │   │
│  │   │   │ Add FDA safety refs               │ Beta(6, 6)   │ 0.45   │ ✗               │ │     │   │
│  │   │   │ Generic clinical language         │ Beta(3, 11)  │ 0.21   │ ✗               │ │     │   │
│  │   │   └─────────────────────────────────────────────────────────────────────────────┘ │     │   │
│  │   │                                                                                    │     │   │
│  │   │   Selected: Top 3 by sampled score (balances exploitation + exploration)          │     │   │
│  │   └───────────────────────────────────────────────────────────────────────────────────┘     │   │
│  │                                            │                                                 │   │
│  │                                            ▼                                                 │   │
│  │   ┌───────────────────────────────────────────────────────────────────────────────────┐     │   │
│  │   │                         PROMPT CONSTRUCTION                                        │     │   │
│  │   │                                                                                    │     │   │
│  │   │   ┌─────────────────────────────────────────────────────────────────────────────┐ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   SYSTEM PROMPT:                                                            │ │     │   │
│  │   │   │   You are the Clinical Context Agent...                                     │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   ## User Preferences and Learnings (Apply these patterns):                 │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   1. Reference specific clinical guidelines (NCCN, SIR) rather than         │ │     │   │
│  │   │   │      general statements                                                     │ │     │   │
│  │   │   │      - Example: "This procedure is commonly used..." →                      │ │     │   │
│  │   │   │        "Per NCCN Guidelines v3.2025, microwave ablation is recommended..."  │ │     │   │
│  │   │   │      - Confidence: HIGH (19 wins, 2 losses)                                 │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   2. Include specific device model numbers and lot numbers when describing  │ │     │   │
│  │   │   │      device-related issues                                                  │ │     │   │
│  │   │   │      - Example: "The device malfunctioned..." →                             │ │     │   │
│  │   │   │        "The NeuWave Certus 140 Probe (Lot #NW2025-1142) experienced..."     │ │     │   │
│  │   │   │      - Confidence: HIGH (12 wins, 3 losses)                                 │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   3. Quantify harm severity using CTCAE grading criteria                    │ │     │   │
│  │   │   │      - Example: "significant pain" → "Grade 3 pain (CTCAE v5.0)"            │ │     │   │
│  │   │   │      - Confidence: MEDIUM (8 wins, 4 losses)                                │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   USER MESSAGE:                                                             │ │     │   │
│  │   │   │   Generate the Clinical Context section for...                              │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   └─────────────────────────────────────────────────────────────────────────────┘ │     │   │
│  │   │                                                                                    │     │   │
│  │   └───────────────────────────────────────────────────────────────────────────────────┘     │   │
│  │                                            │                                                 │   │
│  │                                            ▼                                                 │   │
│  │   ┌───────────────────────────────────────────────────────────────────────────────────┐     │   │
│  │   │                         LLM GENERATION (Azure OpenAI)                              │     │   │
│  │   │                                                                                    │     │   │
│  │   │   ┌─────────────────────────────────────────────────────────────────────────────┐ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   Model: GPT-4.1 / GPT-5.2                                                  │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   Input: System prompt with learnings + User message                        │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   │   Output: AI-generated section content                                      │ │     │   │
│  │   │   │           (now reflects learned preferences!)                               │ │     │   │
│  │   │   │                                                                             │ │     │   │
│  │   │   └─────────────────────────────────────────────────────────────────────────────┘ │     │   │
│  │   │                                                                                    │     │   │
│  │   └───────────────────────────────────────────────────────────────────────────────────┘     │   │
│  │                                                                                              │   │
│  └──────────────────────────────────────────────────────────────────────────────────────────────┘   │
│                                                                                                     │
└─────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### 11.2 Training Pipeline Summary

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                              RLHF TRAINING PIPELINE (Online)                                        │
│                                                                                                     │
│   ┌───────────┐      ┌───────────┐      ┌───────────┐      ┌───────────┐      ┌───────────┐        │
│   │  USER     │      │  FEEDBACK │      │  FEATURE  │      │  MODEL    │      │  PROMPT   │        │
│   │  ACTION   │ ──▶  │  STORAGE  │ ──▶  │  EXTRACT  │ ──▶  │  UPDATE   │ ──▶  │  INJECT   │        │
│   └───────────┘      └───────────┘      └───────────┘      └───────────┘      └───────────┘        │
│        │                  │                  │                  │                  │               │
│        ▼                  ▼                  ▼                  ▼                  ▼               │
│   - Star rating      - Feedback DB      - Detect         - Bradley-Terry    - Select top        │
│   - Edit content     - Ratings DB       learnings        score update       learnings           │
│   - Thumbs up/down   - Comparisons DB   - Extract        - Ridge weights    - Format for        │
│   - Comment                             features         - Confidence       prompt              │
│                                                                                                     │
└─────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### 11.3 Feedback Types and How They're Used

| Feedback Type        | Data Captured                                  | How It's Used                                |
|----------------------|------------------------------------------------|----------------------------------------------|
| **Star Rating (1-5)**| Overall quality score                          | Ridge regression target, trend analysis      |
| **Category Ratings** | Accuracy, Completeness, Relevance, Formatting, Clinical | Feature importance, targeted improvement     |
| **Content Edit**     | Original vs. modified text                     | Pairwise preference for Bradley-Terry        |
| **Thumbs Up/Down**   | Binary accept/reject                           | Quick pairwise signal (Win/Loss)             |
| **Comment**          | Free-text feedback                             | Qualitative analysis, future NLP extraction  |

---

### 11.4 Mathematical Details

#### Bradley-Terry Score Update

For learning $i$ with $w_i$ wins and $l_i$ losses:

$$
\beta_i = \ln\left(\frac{w_i + \epsilon}{l_i + \epsilon}\right)
$$

where $\epsilon = 1$ (Laplace smoothing).

**Interpretation:**
- $\beta_i > 0$: Users prefer this pattern (add it more than remove it)
- $\beta_i < 0$: Users dislike this pattern (remove it more than add it)
- $\beta_i \approx 0$: Neutral

#### Ridge Regression for Feature Weighting

$$
\min_w \sum_{j=1}^{n} \left( r_j - w^T x_j \right)^2 + \lambda \|w\|^2
$$

where:
- $r_j$ = rating for sample $j$
- $x_j$ = feature vector for sample $j$
- $\lambda$ = regularization strength

**Closed-form solution:**

$$
w^* = (X^T X + \lambda I)^{-1} X^T r
$$

#### Thompson Sampling for Exploration

For each learning $i$ with $w_i$ wins and $l_i$ losses:

1. Sample $\theta_i \sim \text{Beta}(w_i + 1, l_i + 1)$
2. Select top-$k$ learnings by $\theta_i$

This balances:
- **Exploitation**: Learnings with high win rates are likely to be sampled high
- **Exploration**: Learnings with few comparisons have high variance, so may be tried

---

## 12. Summary

The Bradley-Terry model provides a **statistically principled, interpretable, and extensible** approach to ranking learnings in the HHE RLHF system. By treating user edits as pairwise preferences, we can:

1. **Rank learnings by quality** (not just frequency)
2. **Handle conflicting feedback** from multiple users
3. **Estimate confidence** based on the number of comparisons
4. **Explore new learnings** via Thompson Sampling

This approach bridges the gap between simple heuristics and full reward model training, making it ideal for enterprise AI applications where model fine-tuning is not always feasible.

---

*For implementation details, see `src/services/rlhfService.ts` and `src/types/rlhf.ts`.*
