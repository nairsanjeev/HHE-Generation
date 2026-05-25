# HHE RLHF System - Slide-Ready Diagrams

## Diagram 1: High-Level RLHF Flow (Fits on one slide)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                        HHE RLHF FEEDBACK LOOP                                │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│    ┌─────────────┐         ┌─────────────┐         ┌─────────────┐          │
│    │  AI AGENT   │         │    USER     │         │  LEARNING   │          │
│    │  Generates  │ ──────▶ │  Reviews &  │ ──────▶ │  Extracted  │          │
│    │  Content    │         │  Edits/Rates│         │             │          │
│    └─────────────┘         └─────────────┘         └──────┬──────┘          │
│          ▲                                                │                  │
│          │                                                │                  │
│          │              ┌─────────────┐                   │                  │
│          └───────────── │  IMPROVED   │ ◀─────────────────┘                  │
│                         │  PROMPTS    │                                      │
│                         └─────────────┘                                      │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Diagram 2: Feedback Types (Compact)

```
┌────────────────────────────────────────────────────────────────┐
│                     USER FEEDBACK TYPES                        │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ★★★★☆           ✏️ EDIT              👍 👎                    │
│  STAR RATING     CONTENT              QUICK FEEDBACK           │
│                                                                │
│  • Overall 1-5   • Original→Modified  • Accept/Reject          │
│  • Categories:   • Auto-detected      • Binary signal          │
│    - Accuracy      patterns           • Fast iteration         │
│    - Completeness  - Added NCCN ref                            │
│    - Relevance     - Added lot #                               │
│    - Formatting    - Added grading                             │
│    - Clinical                                                  │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Diagram 3: Bradley-Terry Model (Compact)

```
┌────────────────────────────────────────────────────────────────┐
│                    BRADLEY-TERRY SCORING                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│   USER EDIT = PAIRWISE PREFERENCE                              │
│   ┌─────────────────┐      ┌─────────────────┐                 │
│   │ Original (AI)   │  <   │ Modified (User) │                 │
│   │ "generic text"  │      │ "NCCN guideline"│                 │
│   └─────────────────┘      └─────────────────┘                 │
│         LOSER                    WINNER                        │
│                                                                │
│   ┌────────────────────────────────────────────────────────┐   │
│   │ Learning           │ Wins │ Losses │ Score │ Rank     │   │
│   ├────────────────────┼──────┼────────┼───────┼──────────┤   │
│   │ Add NCCN refs      │  18  │   2    │ +2.20 │   #1     │   │
│   │ Include lot #      │  12  │   3    │ +1.39 │   #2     │   │
│   │ Use CTCAE grading  │   8  │   4    │ +0.69 │   #3     │   │
│   │ Generic language   │   2  │  10    │ -1.39 │   #5     │   │
│   └────────────────────────────────────────────────────────┘   │
│                                                                │
│   Score = ln(wins / losses)  →  Higher = Better                │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Diagram 4: End-to-End Pipeline (Slide-Ready)

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        RLHF TRAINING PIPELINE                              │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────┐ │
│  │  USER    │    │ FEEDBACK │    │ FEATURE  │    │  MODEL   │    │PROMPT│ │
│  │  ACTION  │───▶│ STORAGE  │───▶│ EXTRACT  │───▶│  UPDATE  │───▶│INJECT│ │
│  └──────────┘    └──────────┘    └──────────┘    └──────────┘    └──────┘ │
│       │               │               │               │              │     │
│       ▼               ▼               ▼               ▼              ▼     │
│   • Rating        • Store         • Detect        • Bradley-     • Top-3   │
│   • Edit          • feedback      • patterns      • Terry        • learnings│
│   • Accept        • to DB         • Extract       • score        • in      │
│                                   • features      • update       • prompt  │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## Diagram 5: Model Training Detail (Slide-Ready)

```
┌────────────────────────────────────────────────────────────────┐
│                     MODEL TRAINING                             │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  1️⃣ PAIRWISE COMPARISONS (Bradley-Terry)                      │
│     ┌─────────────────────────────────────────────────────┐    │
│     │ Original ──vs── Modified  →  Win/Loss per learning  │    │
│     │ Score = ln((wins + 1) / (losses + 1))               │    │
│     └─────────────────────────────────────────────────────┘    │
│                                                                │
│  2️⃣ RATING PREDICTION (Ridge Regression)                      │
│     ┌─────────────────────────────────────────────────────┐    │
│     │ rating = w₁·has_nccn + w₂·has_ctcae + ... + λ||w||² │    │
│     │ Learns which features → higher ratings              │    │
│     └─────────────────────────────────────────────────────┘    │
│                                                                │
│  3️⃣ EXPLORATION (Thompson Sampling)                           │
│     ┌─────────────────────────────────────────────────────┐    │
│     │ Sample θ ~ Beta(wins+1, losses+1) per learning      │    │
│     │ Balances: exploit proven + explore uncertain        │    │
│     └─────────────────────────────────────────────────────┘    │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Diagram 6: Prompt Injection (Slide-Ready)

```
┌────────────────────────────────────────────────────────────────┐
│                    PROMPT INJECTION                            │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ SYSTEM PROMPT                                            │  │
│  │ ─────────────                                            │  │
│  │ You are the Clinical Context Agent...                    │  │
│  │                                                          │  │
│  │ ## User Preferences (Apply these):                       │  │
│  │                                                          │  │
│  │ 1. Reference NCCN guidelines (Confidence: HIGH)          │  │
│  │    "commonly used" → "Per NCCN Guidelines v3.2025..."    │  │
│  │                                                          │  │
│  │ 2. Include lot numbers (Confidence: HIGH)                │  │
│  │    "device failed" → "NeuWave (Lot #NW2025-1142)..."     │  │
│  │                                                          │  │
│  │ 3. Use CTCAE grading (Confidence: MEDIUM)                │  │
│  │    "significant pain" → "Grade 3 pain (CTCAE v5.0)"      │  │
│  └──────────────────────────────────────────────────────────┘  │
│                              │                                 │
│                              ▼                                 │
│                     ┌────────────────┐                         │
│                     │  LLM (GPT-4)   │                         │
│                     │  Generates     │                         │
│                     │  with learnings│                         │
│                     └────────────────┘                         │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Diagram 7: Complete Flow (Single Slide)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                     HHE RLHF: COMPLETE FLOW                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   ┌─────────┐      ┌─────────┐      ┌─────────┐      ┌─────────┐           │
│   │ GENERATE│      │ REVIEW  │      │ LEARN   │      │ IMPROVE │           │
│   │         │ ───▶ │         │ ───▶ │         │ ───▶ │         │ ──┐       │
│   └─────────┘      └─────────┘      └─────────┘      └─────────┘   │       │
│        │                │                │                │        │       │
│        ▼                ▼                ▼                ▼        │       │
│   AI creates       User rates       Extract          Inject       │       │
│   HHE section      ★★★★☆            patterns         top          │       │
│                    User edits       Bradley-Terry    learnings    │       │
│                    User accepts     Ridge weights    into prompt  │       │
│                                                                    │       │
│   ◀────────────────────────────────────────────────────────────────┘       │
│                         CONTINUOUS IMPROVEMENT                              │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Diagram 8: Rating → Reward Conversion (Compact)

```
┌────────────────────────────────────────────────────────────────┐
│                  RATING → REWARD SIGNAL                        │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│   User Rating: ★★★★☆ (4/5)                                     │
│                                                                │
│   ┌────────────────────┬────────┬────────────┬────────┐        │
│   │ Category           │ Rating │ Normalized │ Weight │        │
│   ├────────────────────┼────────┼────────────┼────────┤        │
│   │ Accuracy           │   4    │   +0.5     │  0.25  │        │
│   │ Completeness       │   5    │   +1.0     │  0.20  │        │
│   │ Relevance          │   4    │   +0.5     │  0.20  │        │
│   │ Formatting         │   3    │    0.0     │  0.15  │        │
│   │ Clinical Tone      │   5    │   +1.0     │  0.20  │        │
│   └────────────────────┴────────┴────────────┴────────┘        │
│                                                                │
│   Weighted Reward = Σ(normalized × weight) = 0.625             │
│                                                                │
│   Used to: Train Ridge model, weight learning importance       │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Usage Notes

- **Font**: Use monospace font (Consolas, Courier New) for proper alignment
- **Size**: Each diagram fits in a standard 16:9 slide at 12-14pt font
- **Colors**: Add color coding in your presentation software:
  - Blue: AI/System components
  - Green: User actions
  - Orange: Learning/Training
  - Purple: Prompt/Output

