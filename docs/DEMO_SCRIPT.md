# Zava Health Hazard Evaluation (HHE) Agentic Application
## Complete Demo Script

**Demo URL:** https://your-app.azurecontainerapps.io/

**Duration:** 20-30 minutes

**Login Credentials:**
| User | Email | Password | Role |
|------|-------|----------|------|
| Dr. Sarah Chen | sarah.chen@zava.com | demo123 | MSO |
| Dr. Michael Torres | michael.torres@zava.com | demo123 | MSO |
| Dr. Jennifer Wu | jennifer.wu@zava.com | demo123 | Senior MSO (Approver) |

---

## 🎯 OPENING: The Problem Statement (2 minutes)

### What You Say:

> "Let me paint a picture of a challenge that medical device companies face every single day.
>
> When a safety signal emerges for a medical device—say, a catheter showing unexpected behavior, or an ablation probe with temperature anomalies—regulatory teams must act fast. They need to create a **Health Hazard Evaluation** document, or HHE.
>
> This document must:
> - Analyze the clinical context and patient impact
> - Review Instructions for Use compliance
> - Assess direct and indirect clinical consequences  
> - Evaluate harm potential and public health impact
> - Provide medical judgment and recommendations for regulators"

### The Traditional Pain Points:

| Challenge | Business Impact |
|-----------|-----------------|
| 📅 Takes **3-5 days** per document | Delayed safety response |
| 📚 Manual review of multiple data sources | Inconsistent analysis quality |
| 🔄 4-6 revision cycles | Extended timelines |
| 📝 Variable formatting | Regulatory pushback |
| ⏰ Approval bottlenecks | Compliance risk |

### The Promise:

> "Today, I'm going to show you how we've transformed this process—reducing HHE creation from days to hours, while actually improving quality and enabling real-time collaboration."

---

## 🏥 ACT 1: Meet Dr. Sarah Chen (3 minutes)

### Scene 1: Login & Dashboard

**[ACTION: Navigate to the application URL]**

**[ACTION: Enter login credentials]**
```
Email: sarah.chen@zava.com
Password: demo123
```

### What You Say:

> "Let me introduce you to Dr. Sarah Chen, a Medical Safety Officer at Zava's MedTech division.
>
> Sarah specializes in interventional oncology devices—microwave ablation systems, drug-eluting microspheres, and cryoablation probes. Every day, she's assigned escalations that require expert medical evaluation.
>
> Notice her dashboard here—you can see her workload at a glance. Escalations are automatically prioritized and assigned based on her expertise and current capacity. Critical cases are highlighted in red, high priority in orange."

### What to Point Out:

- [ ] Dashboard overview with workload metrics
- [ ] Priority indicators (Critical/High/Medium)
- [ ] Status badges showing workflow stages
- [ ] Profile section with role badge "MSO"
- [ ] Recent activity and notifications

---

### Scene 2: Reviewing an Escalation

**[ACTION: Navigate to Escalations page]**

**[ACTION: Click on a critical escalation]**

### What You Say:

> "Today, Sarah has been assigned a critical escalation for the OncoSpheres™ Drug-Eluting Microspheres. There are reports of premature degradation during TACE procedures—that's Trans-Arterial Chemo-Embolization, a common treatment for liver cancer.
>
> Look at the escalation details: product information, lot numbers, complaint details, patient outcomes, and a timeline of reported events.
>
> Traditionally, Sarah would now spend the next 3-5 days manually researching, writing, and formatting the HHE document. But watch what happens when we leverage our multi-agent AI system..."

---

## 🤖 ACT 2: The Multi-Agent Orchestration (5 minutes)

### Scene 3: Generating the HHE Document

**[ACTION: Click "Generate HHE Document" button]**

> ⚠️ **IMPORTANT TALKING POINT:** "Please be patient here—this isn't a simple API call. You're watching real-time coordination between multiple AI agents, each analyzing different aspects of the case."

### What You Say:

> "When Sarah clicks 'Generate HHE Document,' she's not just calling a single AI model. She's activating an **orchestrated team of 8 specialized AI agents**, each with expertise in a specific domain.
>
> Watch the Agent Status panel on the right..."

### The Agent Orchestra (explain as each runs):

| Agent | Icon | What It Does |
|-------|------|--------------|
| 🔍 **Issue Description** | First Responder | Formulates precise safety issue description |
| 🏥 **Clinical Context** | Medical Expert | Researches clinical guidelines and standards |
| 📋 **Clinical Text** | Medical Writer | Crafts professional documentation |
| 📖 **IFU Reference** | Compliance Checker | Verifies Instructions for Use alignment |
| ⚠️ **Direct Consequence** | Risk Analyst | Assesses immediate patient harm |
| 🔗 **Indirect Consequence** | Systems Thinker | Evaluates downstream impacts |
| 🗄️ **Zava Data** | Data Analyst | Pulls historical complaint data |
| 🏢 **Zava Perspective** | Strategic Advisor | Aligns with company safety standards |

### What You Say (as agents complete):

> "Think of it like a medical team in an operating room. Each specialist contributes their expertise, but they're all coordinated by an orchestrator working toward the same goal.
>
> The Issue Description Agent has finished—it's formulated a precise description of the safety issue.
>
> Now the Clinical Context Agent is researching relevant clinical guidelines...
>
> The IFU Reference Agent is cross-checking against our product labeling database...
>
> And there we have it! In just over a minute, we've generated a comprehensive first draft that would have taken days to create manually."

**[WAIT: ~60-90 seconds for generation to complete]**

---

## ✏️ ACT 3: The AI-Powered Document Editor (5 minutes)

### Scene 4: Exploring the Generated Document

**[ACTION: Document Editor opens automatically with generated content]**

### What You Say:

> "Let's explore what our AI team has created."

**[ACTION: Scroll through sections, pointing out key elements]**

### Section-by-Section Walkthrough:

| Section | What to Highlight |
|---------|-------------------|
| **Issue Description** | "Notice the precise, regulatory-compliant language. Specific lot numbers are referenced." |
| **Clinical Context** | "References to relevant guidelines—see the NCCN and SIR citations here." |
| **Contraindications** | "Pulled directly from our IFU database, ensuring perfect alignment with approved labeling." |
| **Direct Consequences** | "Severity assessments with clinical rationale based on ISO 14971 framework." |
| **Harm Analysis** | "Risk quantification using standardized methodology." |
| **Conclusion** | "Actionable recommendations ready for regulatory submission." |

### What You Say:

> "Notice the professional formatting throughout—proper HTML tables, bullet lists, bold headers. This document is ready for regulatory review with minimal editing."

---

### Scene 5: AI-Powered Refinement

**[ACTION: Click the purple floating AI button (✨) in bottom-right corner]**

### What You Say:

> "But the AI's job isn't done. Sarah can continue to refine each section using our intelligent assistant."

### Demonstrate the Three Tabs:

**Tab 1: Chat 💬**
> "The Chat tab provides contextual suggestions. Notice how the prompts change based on which section you're editing. For Issue Description, it suggests device-focused improvements. For Clinical Context, it offers evidence-based enhancement options."

**Tab 2: Agents 🤖**
> "The Agents tab provides specialized AI agents for specific tasks:
> - Clinical Literature Review searches for relevant studies
> - IFU Compliance Check verifies product labeling alignment
> - Similar Cases Analysis looks for patterns in the MAUDE database
> - Regulatory Impact Assessment evaluates FDA reporting implications"

**Tab 3: Smart ✨**

**[ACTION: Click "Generate Smart Prompts" button]**

> "This is my favorite feature—Smart Prompts. Watch as the AI reads the current section and generates specific, actionable improvements.
>
> See? It's suggesting: 'Add specific lot numbers from the complaint.' 'Include CTCAE grading for adverse event severity.' 'Cross-reference with 2024 SIR guidelines.'
>
> These aren't generic suggestions—they're tailored to exactly what's in this document right now."

---

### Scene 6: Rich Text Editing

**[ACTION: Demonstrate the editing toolbar]**

### Toolbar Features:

| Button | Function |
|--------|----------|
| **B** | Bold text |
| *I* | Italic text |
| U̲ | Underline |
| • | Bullet list |
| 1. | Numbered list |
| ⤢ | Full-screen mode |

**[ACTION: Click the expand button on a section]**

> "When Sarah needs to focus, she can expand any section to full-screen mode—perfect for detailed medical writing without distractions."

---

## ⭐ ACT 4: Reinforcement Learning with Human Feedback (4 minutes)

### Scene 7: Rating AI-Generated Content

**[ACTION: Click on the blue "AI Generated" badge next to any section header]**

### What You Say:

> "Here's where it gets really interesting. Our system learns from every interaction through **Reinforcement Learning with Human Feedback**, or RLHF."

### The Feedback Panel Features:

| Rating Type | Purpose |
|-------------|---------|
| 👍 👎 Quick Feedback | Rapid thumbs up/down assessment |
| ⭐⭐⭐⭐⭐ Overall Rating | 1-5 stars for quality |
| **Category Ratings:** | |
| → Accuracy | Is the medical information correct? |
| → Completeness | Does it cover all relevant aspects? |
| → Relevance | Is it specific to this case? |
| → Formatting | Is it properly structured? |
| → Clinical Tone | Is the language appropriate for regulators? |

### What You Say:

> "Every rating Sarah provides trains the system. Over time, the AI learns:
> - Her preferred writing style
> - Sections that typically need more detail
> - Common corrections she makes
> - Formatting preferences specific to her team
>
> This creates a **virtuous cycle**: The more Sarah uses the system, the better it gets at producing content she approves of the first time."

---

### Scene 8: AI Learnings Dashboard

**[ACTION: Click the purple "AI Learnings" button in the toolbar]**

### What You Say:

> "All this feedback is captured and displayed in our AI Learnings Dashboard."

### Learnings Drawer Tabs:

**Learnings Tab:**
- Patterns the AI has learned from past edits
- Before/after examples with confidence scores
- Toggle learnings on/off to customize AI behavior

**Statistics Tab:**
- Aggregate ratings across all documents
- Section-by-section performance metrics
- Identifies which sections need the most human refinement

> "Over time, this builds an institutional knowledge base that makes every MSO more effective."

---

## 👥 ACT 5: Team Collaboration (3 minutes)

### Scene 9: Multi-MSO Collaboration

**[ACTION: Click the Comments button to open the sidebar]**

### What You Say:

> "Sarah doesn't work alone. Let's see how the team collaborates."

### What to Point Out:

- [ ] Threaded discussions between Dr. Sarah Chen and Dr. Michael Torres
- [ ] Senior MSO guidance from Dr. Jennifer Wu
- [ ] @mentions for cross-team notifications
- [ ] Section-specific comments linked to content

**[ACTION: Add a new comment to demonstrate]**

> "Comments are section-specific and update in real-time. If Dr. Torres is editing another section right now, you'd see his avatar and cursor position here."

---

### Scene 10: Profile Switching

**[ACTION: Look at the sidebar - "Switch Profile" section]**

### What You Say:

> "For this demo, we have three personas demonstrating the full workflow."

### User Roles:

| User | Role | Capabilities |
|------|------|--------------|
| **Dr. Sarah Chen** | MSO | Draft, edit, comment, submit for approval |
| **Dr. Michael Torres** | MSO | Peer collaboration, review, comment |
| **Dr. Jennifer Wu** | Senior MSO | All above + **Approve/Reject** documents |

**[ACTION: Click to switch to Dr. Michael Torres]**

> "As Dr. Torres, I see the same document but can add my own perspective through comments and edits. Real-time collaboration—no more email chains or version confusion."

---

## 📄 ACT 6: Document Export & Word Integration (2 minutes)

### Scene 11: Export to Word

**[ACTION: Click the blue "Export" button]**

### What You Say:

> "When the document is ready, Sarah can export to Microsoft Word with a single click."

### Export Features:

| Feature | Included |
|---------|----------|
| ✅ Zava branding | Header and footer |
| ✅ Professional formatting | Tables, lists, styling |
| ✅ Page numbers | Automatic numbering |
| ✅ Confidentiality marking | Watermark/header |
| ✅ Regulatory-ready | Proper structure |

---

### Scene 12: Embedded Word Editor

**[ACTION: Click the green "Word Editor" button]**

### What You Say:

> "Or she can use our embedded Word editor to make final adjustments without leaving the application."

### Word Editor Modes:

| Mode | Description |
|------|-------------|
| **View** | Preview exactly how it will look in Word |
| **Edit** | Make changes in familiar Word-like interface |
| **Import** | Upload existing .docx to incorporate external edits |
| **Download** | Export the final version |

> "This eliminates the back-and-forth of downloading, editing externally, and re-uploading."

---

## ✅ ACT 7: Approval Workflow (3 minutes)

### Scene 13: Submitting for Approval

**[ACTION: Ensure logged in as Dr. Sarah Chen]**

**[ACTION: Point to the amber "Submit for Approval" button]**

### What You Say:

> "When Sarah is satisfied with the document, she submits it for Senior MSO approval."

**[ACTION: Click "Submit for Approval"]**

> "The document status changes to 'Pending Approval' and automatically appears in Dr. Jennifer Wu's approval queue."

---

### Scene 14: Senior MSO Review

**[ACTION: Switch to Dr. Jennifer Wu using the sidebar profile switcher]**

**[ACTION: Navigate to Approval Queue]**

### What You Say:

> "Now logged in as Dr. Wu, the Senior MSO, I see a different view. The Approval Queue shows all documents awaiting my review."

### Approval Queue Information:

| Field | Shows |
|-------|-------|
| Priority | Critical / High / Medium |
| Submitting MSO | Who prepared the document |
| Due Date | Regulatory deadline |
| Product | Device family affected |

**[ACTION: Open a pending document]**

> "As Senior MSO, I have two options:"

| Button | Action |
|--------|--------|
| ✅ **Approve** (green) | Document is ready for regulatory submission |
| ↩️ **Request Changes** (red) | Returns to MSO with specific feedback |

**[ACTION: Click Approve or Request Changes]**

> "The entire workflow is tracked in the document's audit trail—who did what, when, and why. This supports 21 CFR Part 11 compliance requirements."

---

## ⚙️ ACT 8: Configuration & Settings (2 minutes)

### Scene 15: AI Model Selection

**[ACTION: Navigate to Settings → AI Models tab]**

### What You Say:

> "Behind the scenes, administrators can configure which AI models power the system."

### Available Models:

| Model | Best For |
|-------|----------|
| **GPT-5.2** | Highest quality, complex medical reasoning |
| **GPT-4.1** | Balanced performance and speed |

> "Automatic failover is configured—if one model hits rate limits, the system switches to the backup seamlessly."

---

### Scene 16: HHE Templates

**[ACTION: Navigate to Settings → HHE Templates tab]**

### Template Options:

| Template | Sections | Use Case |
|----------|----------|----------|
| **Long Form HHE** | 12 sections | Complex safety evaluations |
| **Short Form HHE** | 6 sections | Straightforward cases |
| **Expedited HHE** | 5 sections | Urgent regulatory deadlines |

### What You Say:

> "Different types of HHEs require different structures. Each template includes:
> - Instructions for MSOs
> - Guiding questions
> - AI prompt guidance  
> - Required vs. optional section designation
>
> Teams can create custom templates for specific product families or regulatory requirements."

---

## 💡 ACT 9: Value Proposition Summary (2 minutes)

### The Transformation

| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| **Time to First Draft** | 3-5 days | 1-2 hours | **90% reduction** |
| **Revision Cycles** | 4-6 rounds | 1-2 rounds | **70% reduction** |
| **Consistency** | Variable | Standardized | **Templates + AI** |
| **Collaboration** | Email chains | Real-time | **Instant** |
| **Knowledge Capture** | Lost in files | RLHF system | **Continuous learning** |

### Key Innovations Demonstrated:

| # | Innovation | Benefit |
|---|------------|---------|
| 1 | **Multi-Agent Orchestration** | 8 specialized AI agents working in concert |
| 2 | **Context-Aware AI Assistance** | Dynamic prompts based on section and product |
| 3 | **RLHF Integration** | System learns from every human interaction |
| 4 | **Real-Time Collaboration** | Multiple MSOs working simultaneously |
| 5 | **Flexible Templates** | Customizable for any document type |
| 6 | **Seamless Export** | Direct Word integration |
| 7 | **Approval Workflow** | Built-in governance and audit trail |

---

## 🎬 CLOSING

### What You Say:

> "What you've seen today is not just a document editor—it's a **force multiplier** for medical safety teams.
>
> By combining the deep expertise of your MSOs with the speed and consistency of AI, we're enabling:
> - ⚡ Faster response to safety signals
> - 📈 Higher quality regulatory submissions
> - 🌍 Better collaboration across global teams
> - 🔄 Continuous improvement through machine learning
>
> And most importantly—**better protection for patients** who rely on Zava's medical devices."

---

## 📞 APPENDIX: Q&A Reference

### Common Questions & Answers:

| Question | Answer |
|----------|--------|
| "How does the AI handle confidential patient data?" | All data stays within your Azure tenant. HIPAA compliant architecture. |
| "Can we customize the AI prompts?" | Yes, via template configuration in Settings. |
| "What about 21 CFR Part 11 compliance?" | Full audit trail, electronic signatures, approval workflow. |
| "How long to implement?" | Modular architecture allows phased rollout (4-8 weeks typical). |
| "What about AI hallucinations?" | Human-in-the-loop review required. RLHF feedback improves accuracy. |
| "Can it integrate with our existing systems?" | API-first design supports integration with PLM, QMS, EDMS. |

### Technical Details (if asked):

| Component | Technology |
|-----------|------------|
| Frontend | React 18, TypeScript, Tailwind CSS |
| Backend | Node.js, Express, Socket.IO |
| AI | Azure OpenAI (GPT-4.1/5.2) |
| Hosting | Azure Container Apps |
| Database | File-based JSON (demo), supports SQL/Cosmos |

---

## ✅ DEMO CHECKLIST

### Before the Demo:

- [ ] Test login credentials work
- [ ] Verify Azure OpenAI is responding
- [ ] Clear browser cache if needed
- [ ] Have backup screenshots ready
- [ ] Test audio/video if recording

### Key Demo Moments:

- [ ] Show the 8 agents generating content
- [ ] Demonstrate Smart Prompts feature
- [ ] Show RLHF rating panel
- [ ] Export to Word
- [ ] Complete approval workflow with Jennifer Wu

### Backup Plans:

| If This Fails | Do This |
|---------------|---------|
| AI generation times out | Show pre-generated document |
| Login doesn't work | Use screenshots |
| Export fails | Describe the feature verbally |

---

**Demo URL:** https://your-app.azurecontainerapps.io/

**Thank you for your time! 🙏**
