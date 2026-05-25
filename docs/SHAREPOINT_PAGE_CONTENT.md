# HHE Agentic Document Generation Platform
## Zava MedTech - Interventional Oncology Medical Safety

---

## The Business Problem

### What is a Health Hazard Evaluation (HHE)?

A **Health Hazard Evaluation (HHE)** is a mandatory regulatory document required whenever a safety signal, adverse event, or product complaint is identified for a medical device. It is a critical component of post-market surveillance and patient safety obligations under FDA 21 CFR Part 803, EU MDR Article 87, and other global regulatory frameworks.

HHE documents must provide a comprehensive clinical and scientific assessment of the potential harm a device issue may pose to patients and healthcare providers.

---

### When Does an HHE Get Triggered?

An HHE is triggered when any of the following events occur:

| Trigger Type | Description | Example |
|---|---|---|
| **Safety Signal** | A pattern of adverse events suggesting a product issue | Multiple reports of catheter fracture during procedures |
| **Adverse Event Report** | A single serious injury or death potentially related to the device | Patient burn during microwave ablation procedure |
| **Product Complaint** | A complaint indicating potential device malfunction | Drug-eluting microspheres degrading prematurely |
| **Product Defect** | QA or manufacturing finding of a systemic defect | Lot-wide calibration error in ablation probes |
| **Regulatory Inquiry** | A regulatory body requests a formal hazard assessment | FDA request for supplemental safety analysis |

These escalations come from multiple source systems including **ETQ** (Quality Management), **Quinn** (Complaints), **Agile** (Product Lifecycle), and **Accuris** (Standards & Regulatory Intelligence).

---

### Why HHEs Are Critically Important

**Patient Safety is Non-Negotiable.**

When a safety issue is identified with a medical device used in interventional oncology — such as microwave ablation probes treating liver tumors, drug-eluting microspheres used in chemoembolization, or cryoablation systems treating kidney cancer — the consequences of delayed or inadequate evaluation can be devastating:

- **Direct patient harm**: Incomplete ablation of tumors, unintended tissue damage, burns, or death
- **Delayed recalls or field actions**: Every day of delay is a day patients are exposed to a potentially harmful device
- **Regulatory non-compliance**: Missed reporting deadlines result in FDA Warning Letters, consent decrees, and criminal liability
- **Loss of market authorization**: Repeated failures to respond appropriately can result in product withdrawal

**The regulatory clock starts ticking immediately.** Under FDA regulations, companies have **30 days** to file MDR reports for serious injuries and **5 days** for events requiring remedial action. The HHE is a prerequisite to determining if these filings are needed.

---

### The Current Pain Points (Before This Application)

| Challenge | Impact |
|---|---|
| Takes **3–5 days** per HHE document | Delayed safety response, regulatory risk |
| Manual review of 5+ disparate data sources | Inconsistent analysis quality |
| 4–6 revision cycles between MSOs and approvers | Extended timelines |
| Variable formatting and structure | Regulatory pushback and rework |
| Approval bottlenecks (one approver, many documents) | Compliance risk, missed deadlines |
| No learning from past HHEs | Same mistakes repeated |
| Siloed knowledge across MSO teams | Institutional knowledge loss |

**Scale of the problem at Zava MedTech:**
- ~4,000 HHE documents generated per month across the organization
- 10,000+ active users in regulatory, clinical, and QA functions
- Products span interventional oncology, orthopedics, surgical robotics, and cardiovascular

---

### Who Are the Users?

**Medical Safety Officers (MSOs)** — licensed physicians (MDs) with deep clinical expertise in specific therapeutic areas. These doctors are responsible for:

- Reviewing safety escalations and determining clinical significance
- Authoring HHE documents with medical judgment and clinical reasoning
- Collaborating with peers on complex cases
- Submitting documents for senior approval

**Senior MSOs / Approvers** — experienced physicians who review, challenge, and approve HHE documents before regulatory submission.

These are highly trained, highly compensated medical professionals whose time is best spent on **clinical judgment** — not on manual research, formatting, and administrative tasks.

---

## The Solution: AI-Powered HHE Generation

### What This Application Does

The **HHE Agentic Document Generation Platform** transforms HHE creation from a **3–5 day manual process** into a **60–90 second AI-assisted first draft**, while preserving full physician oversight and medical judgment.

**Key capabilities:**

1. **Automated First Draft Generation** — 8 specialized AI agents collaborate to produce a comprehensive HHE document in ~60 seconds
2. **Real-Time Multi-MSO Collaboration** — Multiple doctors can work on the same document simultaneously with live updates
3. **AI-Assisted Editing** — Inline CopilotKit integration for refining, expanding, or rewriting sections
4. **Built-in Approval Workflow** — Structured review and approval process with audit trails
5. **Continuous Learning (RLHF)** — The system learns from every MSO edit, getting better over time
6. **RAG-Powered Research** — Automatically pulls relevant data from ETQ, OpenEvidence, Quinn, Agile, and Accuris

---

## Technical Architecture

### Why Agentic Architecture?

Traditional single-prompt AI approaches fail for HHE generation because:

1. **Complexity** — An HHE requires synthesizing information from clinical literature, product IFUs, complaint databases, historical HHEs, and regulatory standards. No single prompt can handle this breadth.
2. **Specialization** — Each section requires different expertise: clinical knowledge, regulatory awareness, data analysis, risk assessment. Specialized agents outperform generalist approaches.
3. **Quality** — By decomposing the task into specialist agents, each section benefits from focused prompting, domain-specific RAG retrieval, and targeted quality checks.
4. **Transparency** — The orchestrator pattern provides full visibility into which agent generated which content, enabling auditability and trust.
5. **Scalability** — New agents can be added without modifying existing ones. The architecture grows with requirements.

---

### The Magentic-One Orchestration Pattern

The application implements the **Magentic-One** pattern — a multi-agent orchestration architecture inspired by Microsoft Research's work on collaborative AI systems:

```
                        ┌─────────────────────────────────┐
                        │       Orchestrator Agent         │
                        │  (Plans, Coordinates, Aggregates)│
                        └───────────────┬─────────────────┘
                                        │
        ┌──────────────┬────────────────┼────────────────┬──────────────┐
        │              │                │                │              │
        ▼              ▼                ▼                ▼              ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ Issue        │ │ Clinical     │ │ IFU Agent    │ │ Zava Data     │ │ Relevance    │
│ Description  │ │ Context Agent│ │              │ │ Agent        │ │ Filtering    │
│ Agent        │ │              │ │              │ │              │ │ Agent        │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
```

**The 8 Specialized Agents:**

| Agent | Role | What It Does |
|---|---|---|
| **Issue Description Agent** | First Responder | Formulates a precise, regulatory-grade description of the safety issue |
| **Clinical Context Agent** | Medical Expert | Researches clinical guidelines, standard of care, and relevant medical context |
| **Clinical Text Agent** | Medical Writer | Crafts professional clinical documentation with appropriate medical terminology |
| **IFU Agent** | Compliance Checker | Cross-references product Instructions for Use and labeling claims |
| **Direct Consequence Agent** | Risk Analyst | Assesses immediate patient harm and clinical consequences |
| **Zava Perspective Agent** | Strategic Advisor | Aligns assessment with Zava's safety standards and corporate position |
| **Zava Data Agent** | Data Analyst | Retrieves and analyzes historical complaint data, batch records, and trends |
| **Relevance Filtering Agent** | Quality Controller | Filters and prioritizes information, ensuring only relevant content is included |

---

### Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18, TypeScript, Tailwind CSS, Vite | Modern, responsive UI with real-time updates |
| **Real-Time** | Socket.IO | Live collaboration, agent progress streaming |
| **Backend** | Node.js, Express, TypeScript | API server, agent orchestration |
| **AI/LLM** | Azure OpenAI (GPT-4.1) | Agent reasoning, content generation |
| **AI Integration** | CopilotKit | Inline AI editing assistance |
| **RAG** | Custom RAG Service | Multi-source document retrieval |
| **Learning** | RLHF Service | Continuous improvement from user feedback |
| **State** | Zustand, TanStack React Query | Client-side state management |
| **Deployment** | Docker, Azure Container Apps | Cloud-native containerized deployment |

---

### Data Sources (RAG Integration)

The application integrates with multiple Zava data systems to provide comprehensive context:

| Source | Data Type |
|---|---|
| **ETQ** | Escalations, HHE history, product issue assessments |
| **OpenEvidence** | Medical journals, clinical studies, systematic reviews |
| **Quinn** | Product complaints, customer feedback |
| **Agile** | Product lifecycle data, design history files |
| **Accuris** | Regulatory standards, IEC/ISO requirements |

---

### RLHF (Reinforcement Learning with Human Feedback)

The system continuously improves through a feedback loop:

1. **AI generates** a section draft
2. **MSO reviews** and edits the content
3. **System captures** the delta between AI output and final version
4. **Learnings are extracted** — patterns, preferences, corrections
5. **Future generations** incorporate these learnings into prompts

This means the system gets smarter with every document — learning each MSO's writing style, preferred terminology, and quality standards.

---

## Application Access

### Live Application URL

**Production:** [https://your-app.azurecontainerapps.io/](https://your-app.azurecontainerapps.io/)

---

### Login Credentials (Demo Environment)

| User | Email | Password | Role | Description |
|---|---|---|---|---|
| Dr. Sarah Chen | sarah.chen@zava.com | demo123 | MSO | Medical Safety Officer — Interventional Oncology specialist |
| Dr. Michael Torres | michael.torres@zava.com | demo123 | MSO | Medical Safety Officer — Ablation systems expert |
| Dr. Jennifer Wu | jennifer.wu@zava.com | demo123 | Senior MSO (Approver) | Senior Medical Safety Officer — Reviews and approves HHEs |

---

### How to Use the Application

1. **Login** with any of the credentials above
2. **View Dashboard** — See assigned escalations, workload metrics, and priority indicators
3. **Open an Escalation** — Review the safety event details, product info, complaint data
4. **Generate HHE** — Click "Generate HHE Document" and watch 8 AI agents collaborate in real-time
5. **Edit & Refine** — Use the rich text editor and AI chat panel to refine any section
6. **Collaborate** — Multiple MSOs can work on the same document simultaneously
7. **Submit for Approval** — Route to Senior MSO for final review
8. **Approve & Export** — Approved documents can be exported to Word format

---

## Key Metrics & Value Proposition

| Metric | Before (Manual) | After (AI-Assisted) | Improvement |
|---|---|---|---|
| Time to first draft | 3–5 days | 60–90 seconds | **99% reduction** |
| Revision cycles | 4–6 rounds | 1–2 rounds | **70% reduction** |
| Data sources consulted | 1–2 (manual lookup) | 5+ (automated RAG) | **Comprehensive coverage** |
| Format consistency | Variable | Standardized | **100% compliance** |
| Collaboration | Sequential (email) | Real-time (live editing) | **Parallel workflow** |
| Learning from past HHEs | None | Continuous (RLHF) | **Cumulative improvement** |

---

## Enterprise Cost Estimate (At Scale)

For Zava MedTech scale deployment (4,000 documents/month, 10,000 users):

| Component | Monthly Cost |
|---|---|
| Azure OpenAI (GPT-4.1) | ~$1,800 |
| Azure Container Apps | ~$2,000 |
| Azure Cosmos DB | ~$1,500 |
| Azure AI Search (RAG) | ~$1,000 |
| Supporting services | ~$500 |
| **Total** | **~$6,800/month** |

**ROI**: At 4,000 documents/month, reducing MSO time from 3 days to 2 hours per document saves ~**48,000 physician-hours/month** — translating to millions in productivity gains.

---

## Summary

The HHE Agentic Document Generation Platform represents a transformational approach to medical device safety documentation. By combining:

- **Multi-agent AI orchestration** for comprehensive, specialized content generation
- **Real-time collaboration** for team-based workflows
- **Continuous learning** to improve quality over time
- **Full audit trails** for regulatory compliance

...we enable Zava's Medical Safety Officers to focus on what they do best — **applying expert clinical judgment** — while AI handles the research, drafting, and formatting that previously consumed the majority of their time.

**This is not about replacing doctors. It's about giving doctors superpowers.**

---

*For questions or access requests, contact the Medical Safety AI Platform team.*
