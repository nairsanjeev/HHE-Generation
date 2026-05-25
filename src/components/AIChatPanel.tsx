import { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Send,
  X,
  User,
  Bot,
  Loader2,
  Copy,
  Check,
  RefreshCw,
  Lightbulb,
  FileSearch,
  BookOpen,
  AlertTriangle,
  Scale,
  Stethoscope,
  FileText,
  TrendingUp,
  Shield,
  Zap,
} from 'lucide-react';

// Helper function to render formatted content (HTML or Markdown-like)
function FormattedContent({ content }: { content: string }) {
  const formattedHtml = useMemo(() => {
    // Check if content contains HTML tags
    if (/<[^>]+>/.test(content)) {
      // It's HTML - add styling classes to elements
      return content
        .replace(/<table/g, '<table class="w-full border-collapse my-3 text-sm"')
        .replace(/<th/g, '<th class="border border-gray-300 bg-gray-100 px-3 py-2 text-left font-semibold"')
        .replace(/<td/g, '<td class="border border-gray-300 px-3 py-2"')
        .replace(/<tr/g, '<tr class="even:bg-gray-50"')
        .replace(/<h1/g, '<h1 class="text-lg font-bold text-gray-900 mt-4 mb-2"')
        .replace(/<h2/g, '<h2 class="text-base font-bold text-gray-900 mt-3 mb-2"')
        .replace(/<h3/g, '<h3 class="text-sm font-semibold text-gray-900 mt-3 mb-1"')
        .replace(/<h4/g, '<h4 class="text-sm font-semibold text-gray-800 mt-2 mb-1"')
        .replace(/<ul/g, '<ul class="list-disc ml-5 my-2 space-y-1"')
        .replace(/<ol/g, '<ol class="list-decimal ml-5 my-2 space-y-1"')
        .replace(/<li/g, '<li class="text-gray-700"')
        .replace(/<p>/g, '<p class="my-2 text-gray-700">')
        .replace(/<strong/g, '<strong class="font-semibold text-gray-900"')
        .replace(/<em/g, '<em class="italic"')
        .replace(/<blockquote/g, '<blockquote class="border-l-4 border-purple-300 pl-4 my-3 italic text-gray-600"')
        .replace(/<code>/g, '<code class="bg-gray-200 px-1.5 py-0.5 rounded text-sm font-mono text-purple-700">')
        .replace(/<pre/g, '<pre class="bg-gray-100 p-3 rounded-lg overflow-x-auto my-3 text-sm"');
    }
    
    // Convert markdown-like formatting to HTML
    let html = content
      // Bold: **text** or __text__
      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-gray-900">$1</strong>')
      .replace(/__(.+?)__/g, '<strong class="font-semibold text-gray-900">$1</strong>')
      // Headers: # Header (process before other formatting)
      .replace(/^### (.+)$/gm, '<h4 class="text-sm font-semibold text-gray-800 mt-2 mb-1">$1</h4>')
      .replace(/^## (.+)$/gm, '<h3 class="text-sm font-semibold text-gray-900 mt-3 mb-1">$1</h3>')
      .replace(/^# (.+)$/gm, '<h2 class="text-base font-bold text-gray-900 mt-3 mb-2">$1</h2>')
      // Bullet lists: - item or * item  
      .replace(/^[-*] (.+)$/gm, '<li class="ml-4 list-disc text-gray-700">$1</li>')
      // Numbered lists: 1. item
      .replace(/^\d+\. (.+)$/gm, '<li class="ml-4 list-decimal text-gray-700">$1</li>')
      // Code inline: `code`
      .replace(/`([^`]+)`/g, '<code class="bg-gray-200 px-1 py-0.5 rounded text-sm font-mono text-purple-700">$1</code>')
      // Wrap consecutive li elements in ul
      .replace(/(<li[^>]*>.*?<\/li>\n?)+/g, '<ul class="list-disc ml-5 my-2 space-y-1">$&</ul>')
      // Line breaks - double newline = paragraph, single = br
      .replace(/\n\n/g, '</p><p class="my-2 text-gray-700">')
      .replace(/\n/g, '<br/>');
    
    // Clean up empty paragraphs and wrap in paragraph
    html = html.replace(/<p[^>]*><\/p>/g, '');
    if (!html.startsWith('<')) {
      html = `<p class="my-1 text-gray-700">${html}</p>`;
    }
    
    return html;
  }, [content]);

  return (
    <div 
      className="formatted-content leading-relaxed"
      dangerouslySetInnerHTML={{ __html: formattedHtml }}
    />
  );
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  agentUsed?: string;
}

interface AIChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  documentContext?: {
    title?: string;
    currentSection?: string;
    sectionContent?: string;
    productFamily?: string;
    productName?: string;
    deviceType?: string;
    escalationType?: string;
  };
  onApplyContent?: (content: string, sectionKey: string) => void;
}

// Section-specific prompts configuration - expanded with many more relevant prompts
const sectionPrompts: Record<string, { prompts: string[]; description: string }> = {
  issueDescription: {
    description: "Issue Description",
    prompts: [
      // Device-focused
      "Make the issue description more specific about the device failure mode",
      "Add technical details about the device malfunction mechanism",
      "Clarify which device components were involved in the failure",
      "Include device model, serial number, and lot number details",
      // Event-focused
      "Add details about the timeline of events leading to the issue",
      "Describe the sequence of events during the procedure",
      "Clarify when the problem was first observed and by whom",
      "Add information about the procedural step when the issue occurred",
      // Patient-focused
      "Clarify the patient impact and clinical setting",
      "Add patient demographic factors relevant to the event",
      "Describe the immediate clinical response to the event",
      "Include patient symptoms or signs observed during the event",
      // Context
      "Include relevant device specifications mentioned in the complaint",
      "Add operator experience level and training status",
      "Describe the clinical environment and setup conditions",
      "Reference any concurrent medications or treatments",
    ],
  },
  clinicalContext: {
    description: "Clinical Context",
    prompts: [
      // Standard of Care
      "Add current standard of care practices for this procedure",
      "Describe how this procedure fits into the treatment pathway",
      "Reference NCCN guidelines for this clinical indication",
      "Include alternative treatment approaches typically considered",
      // Clinical Guidelines
      "Include recent clinical guidelines from medical societies",
      "Add SIR (Society of Interventional Radiology) recommendations",
      "Reference relevant ASTRO or ASCO guidelines if applicable",
      "Include any recent consensus statements on this procedure",
      // Patient Population
      "Describe the typical patient population affected",
      "Add eligibility criteria for this procedure",
      "Include comorbidities that affect procedure selection",
      "Describe contraindicated patient populations",
      // Evidence
      "Reference relevant peer-reviewed literature",
      "Add clinical trial data supporting this approach",
      "Include real-world evidence from registries",
      "Reference systematic reviews or meta-analyses",
    ],
  },
  contraindications: {
    description: "Contraindications",
    prompts: [
      // IFU Reference
      "Verify contraindications against the latest IFU",
      "List all absolute contraindications from the product labeling",
      "Add relative contraindications with clinical context",
      "Cross-reference contraindications with FDA labeling requirements",
      // Clinical Conditions
      "Add any recently identified contraindications from post-market data",
      "Include patient conditions that increase risk",
      "List anatomical considerations that contraindicate use",
      "Add lab value thresholds that contraindicate the procedure",
      // Verification
      "Assess whether contraindications were properly screened",
      "Identify if any contraindication was missed in this case",
      "Reference pre-procedure checklist compliance",
      "Compare against institution-specific protocols",
    ],
  },
  cautionsAndWarnings: {
    description: "Cautions & Warnings",
    prompts: [
      // IFU Warnings
      "Ensure all IFU warnings are addressed in this section",
      "List warnings specific to the procedure performed",
      "Add user-facing warnings from the labeling",
      "Include black box warnings if applicable",
      // Event-Specific
      "Add warnings based on the specific event type",
      "Include precautions that should have been taken",
      "Reference handling and storage warnings if relevant",
      "Add warnings about drug/device interactions",
      // Regulatory
      "Include relevant MAUDE database warnings from similar events",
      "Reference FDA safety communications for this device class",
      "Add warnings from post-market surveillance findings",
      "Include EU vigilance report warnings if applicable",
      // Best Practices
      "Reference similar device class warnings and precautions",
      "Add institution-specific precautions commonly employed",
      "Include intraoperative monitoring requirements",
      "List post-procedure observation recommendations",
    ],
  },
  directClinicalConsequences: {
    description: "Direct Clinical Consequences",
    prompts: [
      // Severity
      "Quantify the severity of potential patient harm",
      "Rate harm severity using CTCAE grading criteria",
      "Classify the event using MedDRA preferred terms",
      "Describe the worst-case clinical outcome scenario",
      // Probability
      "Add probability estimates based on available data",
      "Reference historical incidence rates for this event type",
      "Calculate estimated frequency per procedures performed",
      "Include confidence intervals for risk estimates",
      // Outcomes
      "Reference similar historical events and their outcomes",
      "Add case series data showing consequence patterns",
      "Include patient recovery timelines and prognosis",
      "Describe interventions required to address consequences",
      // Timeline
      "Include immediate vs delayed consequence timeline",
      "Describe acute vs chronic manifestations",
      "Add expected duration of clinical effects",
      "Reference natural history of similar injuries",
    ],
  },
  indirectClinicalConsequences: {
    description: "Indirect Clinical Consequences",
    prompts: [
      // Treatment Impact
      "Consider downstream effects on treatment plans",
      "Describe impact on subsequent therapy options",
      "Add effects on disease progression monitoring",
      "Include impact on clinical trial eligibility",
      // Patient Experience
      "Add psychological impact on patients",
      "Include effects on patient quality of life",
      "Describe impact on patient-physician relationship",
      "Add considerations for patient anxiety and trust",
      // System Impact
      "Include healthcare system resource implications",
      "Add cost implications of managing consequences",
      "Describe impact on hospital operations and workflow",
      "Include effect on healthcare provider workload",
      // Delayed Effects
      "Address potential for delayed complications",
      "Add late-onset adverse effects to monitor",
      "Include long-term surveillance requirements",
      "Describe potential for secondary procedures",
    ],
  },
  harmAnalysis: {
    description: "Harm Analysis",
    prompts: [
      // Risk Framework
      "Apply ISO 14971 risk assessment methodology",
      "Use FMEA approach to analyze failure modes",
      "Apply fault tree analysis to the event",
      "Include root cause analysis framework",
      // Quantification
      "Quantify harm probability and severity scores",
      "Calculate Risk Priority Numbers (RPN)",
      "Apply harm severity classification per IMDRF",
      "Include detection capability assessment",
      // Historical Data
      "Reference historical adverse event data",
      "Compare to MAUDE database trends",
      "Include MDR (Medical Device Report) statistics",
      "Reference EU vigilance database findings",
      // Risk-Benefit
      "Include comprehensive risk-benefit analysis",
      "Compare risks to therapeutic benefit",
      "Assess residual risk acceptability",
      "Reference benefit-risk framework from FDA guidance",
    ],
  },
  medicalJudgment: {
    description: "Medical Judgment",
    prompts: [
      // Clinical Reasoning
      "Strengthen the clinical reasoning with evidence",
      "Add differential diagnosis considerations",
      "Include clinical decision-making rationale",
      "Reference clinical judgment frameworks",
      // Expert Input
      "Add expert medical society perspectives",
      "Include KOL (Key Opinion Leader) viewpoints",
      "Reference expert consensus statements",
      "Add input from medical advisory boards",
      // Assessment
      "Provide balanced medical assessment",
      "Include both supporting and opposing viewpoints",
      "Add uncertainty acknowledgment where appropriate",
      "Reference clinical equipoise considerations",
      // Recommendations
      "Strengthen clinical recommendations",
      "Add actionable clinical guidance",
      "Include follow-up recommendations",
      "Reference clinical monitoring protocols",
    ],
  },
  publicHealthImpact: {
    description: "Public Health Impact",
    prompts: [
      // Population
      "Estimate the affected patient population size",
      "Calculate exposure rate across installed base",
      "Add demographic distribution of affected patients",
      "Include geographic spread of potential impact",
      // Epidemiology
      "Add epidemiological context for the issue",
      "Include incidence and prevalence estimates",
      "Reference disease burden data",
      "Add healthcare utilization statistics",
      // Geographic
      "Consider geographic distribution of impact",
      "Include international distribution data",
      "Add regional variation analysis",
      "Reference country-specific reporting requirements",
      // System Burden
      "Include healthcare system burden analysis",
      "Add economic impact assessment",
      "Calculate potential QALY loss",
      "Reference societal cost implications",
    ],
  },
  conclusion: {
    description: "Conclusion",
    prompts: [
      // Summary
      "Strengthen the final recommendation with clear rationale",
      "Summarize key findings concisely",
      "Add executive summary for leadership review",
      "Include one-paragraph synopsis",
      // Regulatory
      "Ensure alignment with FDA guidance documents",
      "Add regulatory action implications and recommendations",
      "Include reporting timeline recommendations",
      "Reference applicable regulatory pathways",
      // Actions
      "Add clear recommended next steps",
      "Include CAPA recommendations if warranted",
      "Describe field action considerations",
      "Add communication strategy recommendations",
      // Approval
      "Format for regulatory submission requirements",
      "Add signature and approval routing recommendations",
      "Include review and approval timeline",
      "Reference document retention requirements",
    ],
  },
  relevantClinicalFacts: {
    description: "Relevant Clinical Facts",
    prompts: [
      // Evidence
      "Add peer-reviewed clinical evidence citations",
      "Include relevant case studies from literature",
      "Reference clinical trial data if applicable",
      "Add expert consensus statements",
      // Data Sources
      "Include MAUDE database query results",
      "Add manufacturer complaint history data",
      "Reference published case reports",
      "Include registry data findings",
      // Clinical Details
      "Add procedural details from the event",
      "Include imaging findings if available",
      "Reference pathology results if applicable",
      "Add laboratory values relevant to the case",
    ],
  },
  clinicalFactFinding: {
    description: "Clinical Fact Finding",
    prompts: [
      // Findings
      "Summarize key clinical facts discovered",
      "List verified facts vs assumptions",
      "Add corroborating evidence for each finding",
      "Include timeline of fact discovery",
      // Gaps
      "Identify gaps in clinical evidence",
      "List missing information needed",
      "Add follow-up investigation recommendations",
      "Reference additional data sources to query",
      // Verification
      "Cross-reference findings with complaint details",
      "Add confidence levels for each finding",
      "Include source attribution for facts",
      "Reference verification methodology used",
    ],
  },
};

// Device type specific prompts - expanded with more relevant prompts
const deviceTypePrompts: Record<string, string[]> = {
  'Microwave Ablation': [
    "Add thermal dosimetry considerations for microwave ablation",
    "Reference antenna design impact on ablation zone shape and size",
    "Include cooling system performance and temperature monitoring factors",
    "Add power delivery algorithm and time-temperature considerations",
    "Reference electromagnetic interference considerations",
    "Include tissue impedance monitoring factors",
  ],
  'Cryoablation': [
    "Add freeze-thaw cycle protocol considerations and timing",
    "Reference ice ball monitoring techniques and imaging guidance",
    "Include argon gas delivery system factors and pressure monitoring",
    "Add critical temperature thresholds for tissue destruction",
    "Include probe placement spacing and coverage considerations",
    "Reference adjacent structure protection techniques",
  ],
  'Drug-Eluting': [
    "Add drug release kinetics analysis and elution profile",
    "Reference biocompatibility considerations and material safety",
    "Include drug-device interaction factors and stability",
    "Add drug dosage calculations and distribution modeling",
    "Reference drug-specific adverse event monitoring",
    "Include systemic exposure and pharmacokinetic considerations",
  ],
  'RF Ablation': [
    "Add impedance monitoring considerations and rolloff patterns",
    "Reference grounding pad placement factors and skin burns",
    "Include power delivery algorithm analysis and energy titration",
    "Add electrode configuration and ablation zone predictability",
    "Reference heat sink effects near vessels",
    "Include charring and gas formation considerations",
  ],
  'Electroporation': [
    "Add pulse parameter analysis (voltage, duration, frequency)",
    "Reference electrode spacing considerations for field coverage",
    "Include muscle stimulation mitigation factors and paralysis requirements",
    "Add cardiac synchronization requirements",
    "Reference thermal vs non-thermal tissue effects",
    "Include treatment planning software considerations",
  ],
  'Microsphere': [
    "Add particle size distribution analysis and embolic behavior",
    "Reference embolic agent flow characteristics and distribution",
    "Include catheter delivery considerations and reflux prevention",
    "Add dosimetry calculations (activity, lung shunt fraction)",
    "Reference post-embolization syndrome management",
    "Include non-target embolization risk assessment",
  ],
  'Biopsy': [
    "Add tissue sampling adequacy factors and diagnostic yield",
    "Reference needle gauge and design impact on sample quality",
    "Include procedural technique considerations and approach selection",
    "Add bleeding risk assessment based on needle path",
    "Reference imaging guidance requirements and accuracy",
    "Include complication rates for this biopsy approach",
  ],
  'NeuWave': [
    "Add NeuWave-specific antenna performance considerations",
    "Reference Certus 140 generator settings and protocols",
    "Include flexible antenna navigation and placement accuracy",
    "Add multi-antenna ablation zone overlap considerations",
    "Reference lung vs liver ablation protocol differences",
  ],
  'OncoSpheres': [
    "Add OncoSpheres calibrated microsphere considerations",
    "Reference drug loading and elution specifications",
    "Include particle density and deliverability factors",
    "Add compatibility with microcatheter delivery systems",
  ],
  'NanoKnife': [
    "Add NanoKnife IRE-specific pulse protocol parameters",
    "Reference electrode placement geometry requirements",
    "Include cardiac gating and synchronization factors",
    "Add proximity to critical structures considerations",
  ],
  'Y-90': [
    "Add Y-90 activity calculation methodology (MIRD, BSA, partition)",
    "Reference lung shunt fraction threshold considerations",
    "Include Tc-99m MAA mapping accuracy factors",
    "Add glass vs resin microsphere specific considerations",
    "Reference post-treatment imaging (Bremsstrahlung, PET)",
  ],
};

// General action-based prompts for any section
const generalActionPrompts: string[] = [
  // Writing Quality
  "Improve the clarity and conciseness of this section",
  "Make the language more precise and professional",
  "Add proper paragraph structure and flow",
  "Remove redundant or repetitive content",
  "Ensure consistent terminology throughout",
  // Compliance & Regulatory
  "Add regulatory compliance language (FDA, MDR)",
  "Ensure alignment with 21 CFR Part 803 requirements",
  "Add EU MDR vigilance reporting considerations",
  "Reference applicable FDA guidance documents",
  "Include ISO 14971 risk management references",
  // Evidence & Citations
  "Add more clinical evidence to support claims",
  "Include peer-reviewed literature citations",
  "Reference MAUDE database findings",
  "Add manufacturer's clinical data references",
  "Include post-market surveillance data",
  // Formatting
  "Format this section for regulatory submission",
  "Add appropriate headings and subheadings",
  "Create a bulleted list of key points",
  "Add a summary table for key findings",
  "Format references in proper citation style",
  // Analysis
  "Provide a more thorough root cause analysis",
  "Add a timeline of events in chronological order",
  "Include a comparative analysis with similar cases",
  "Add quantitative data where possible",
  "Strengthen the cause-and-effect relationships",
];

// Specialized agent actions
interface AgentAction {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  prompt: string;
  color: string;
}

const specializedAgentActions: AgentAction[] = [
  {
    id: 'literature-search',
    name: 'Literature Search',
    description: 'Search PubMed for relevant clinical studies',
    icon: <BookOpen className="w-4 h-4" />,
    prompt: 'Search for and summarize the most relevant peer-reviewed clinical literature related to this device type and the reported issue. Include citation details and key findings.',
    color: 'from-blue-500 to-cyan-500',
  },
  {
    id: 'ifu-analysis',
    name: 'IFU Deep Dive',
    description: 'Detailed IFU compliance analysis',
    icon: <FileSearch className="w-4 h-4" />,
    prompt: 'Perform a detailed analysis of the Instructions for Use (IFU) for this device. Identify any sections that are directly relevant to the reported issue and assess if proper use guidelines were followed.',
    color: 'from-emerald-500 to-teal-500',
  },
  {
    id: 'risk-assessment',
    name: 'Risk Assessment',
    description: 'ISO 14971 risk evaluation',
    icon: <AlertTriangle className="w-4 h-4" />,
    prompt: 'Conduct a formal risk assessment following ISO 14971 methodology. Evaluate severity (S1-S5), probability of occurrence (P1-P5), and detectability. Provide a risk priority number (RPN) and recommended risk controls.',
    color: 'from-amber-500 to-orange-500',
  },
  {
    id: 'regulatory-review',
    name: 'Regulatory Review',
    description: 'FDA/EU MDR compliance check',
    icon: <Scale className="w-4 h-4" />,
    prompt: 'Review this case against FDA 21 CFR Part 803 MDR requirements and EU MDR Article 87 vigilance obligations. Identify reportability triggers, timeline requirements, and any field safety corrective action (FSCA) considerations.',
    color: 'from-purple-500 to-pink-500',
  },
  {
    id: 'clinical-expert',
    name: 'Clinical Expert',
    description: 'Specialist clinical perspective',
    icon: <Stethoscope className="w-4 h-4" />,
    prompt: 'Provide a specialist clinical perspective on this case from the viewpoint of an interventional oncologist. Consider the clinical workflow, typical use conditions, potential for user error vs device malfunction, and alternative treatment options.',
    color: 'from-red-500 to-rose-500',
  },
  {
    id: 'similar-cases',
    name: 'Similar Cases',
    description: 'Find historical precedents',
    icon: <FileText className="w-4 h-4" />,
    prompt: 'Search for similar historical cases involving this device type or failure mode in the FDA MAUDE database and internal Zava records. Summarize outcomes, regulatory actions taken, and lessons learned that apply to this case.',
    color: 'from-indigo-500 to-violet-500',
  },
  {
    id: 'trend-analysis',
    name: 'Trend Analysis',
    description: 'Identify complaint patterns',
    icon: <TrendingUp className="w-4 h-4" />,
    prompt: 'Analyze complaint trends for this device family over the past 24 months. Identify any patterns in timing, geography, lot numbers, clinical settings, or user experience levels that might indicate a systemic issue vs isolated event.',
    color: 'from-green-500 to-emerald-500',
  },
  {
    id: 'mitigation-plan',
    name: 'Mitigation Plan',
    description: 'Generate risk mitigation options',
    icon: <Shield className="w-4 h-4" />,
    prompt: 'Generate a comprehensive risk mitigation plan for this issue. Include immediate containment actions, root cause investigation steps, long-term corrective measures (CAPA), and communication strategies for healthcare providers and patients.',
    color: 'from-slate-500 to-gray-600',
  },
];

// Get prompts based on current context - returns categorized prompts
function getContextualPrompts(
  currentSection?: string,
  deviceType?: string,
  productFamily?: string
): { sectionPrompts: string[]; devicePrompts: string[]; generalPrompts: string[] } {
  const result = {
    sectionPrompts: [] as string[],
    devicePrompts: [] as string[],
    generalPrompts: generalActionPrompts.slice(0, 10), // Show 10 general prompts
  };
  
  // Add section-specific prompts (show all of them for the current section)
  if (currentSection && sectionPrompts[currentSection]) {
    result.sectionPrompts = sectionPrompts[currentSection].prompts;
  }
  
  // Add device-type specific prompts
  if (deviceType || productFamily) {
    const searchTerm = (deviceType || productFamily || '').toLowerCase();
    for (const [key, devicePromptList] of Object.entries(deviceTypePrompts)) {
      if (searchTerm.includes(key.toLowerCase()) || key.toLowerCase().includes(searchTerm)) {
        result.devicePrompts.push(...devicePromptList);
        break;
      }
    }
    // Also check product family specifically
    if (result.devicePrompts.length === 0 && productFamily) {
      for (const [key, devicePromptList] of Object.entries(deviceTypePrompts)) {
        if (productFamily.toLowerCase().includes(key.toLowerCase())) {
          result.devicePrompts.push(...devicePromptList);
          break;
        }
      }
    }
  }
  
  return result;
}

export default function AIChatPanel({ 
  isOpen, 
  onClose, 
  documentContext,
  onApplyContent 
}: AIChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'chat' | 'agents' | 'smart'>('chat');
  const [loadingAgent, setLoadingAgent] = useState<string | null>(null);
  const [smartPrompts, setSmartPrompts] = useState<string[]>([]);
  const [isGeneratingPrompts, setIsGeneratingPrompts] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Get contextual prompts based on current section and document type
  const contextualPrompts = getContextualPrompts(
    documentContext?.currentSection,
    documentContext?.deviceType,
    documentContext?.productFamily
  );

  // Get current section description
  const currentSectionInfo = documentContext?.currentSection 
    ? sectionPrompts[documentContext.currentSection] 
    : null;

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const sendMessage = async (content: string, agentName?: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
      agentUsed: agentName,
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    if (agentName) setLoadingAgent(agentName);

    try {
      // Build enhanced context-aware messages
      const contextMessage = documentContext ? `
Current Document: ${documentContext.title || 'HHE Document'}
Current Section: ${documentContext.currentSection || 'Not specified'} (${currentSectionInfo?.description || ''})
Product Family: ${documentContext.productFamily || 'Not specified'}
Device Type: ${documentContext.deviceType || 'Not specified'}
Escalation Type: ${documentContext.escalationType || 'Not specified'}
Section Content: ${documentContext.sectionContent?.substring(0, 1000) || 'No content yet'}
` : '';

      const response = await fetch('/api/copilot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            ...messages.map(m => ({ role: m.role, content: m.content })),
            { role: 'user', content: content.trim() }
          ],
          documentContext: contextMessage,
          agentName: agentName,
        }),
      });

      const data = await response.json();
      
      const assistantMessage: Message = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: data.response || data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.',
        timestamp: new Date(),
        agentUsed: agentName,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: Message = {
        id: `msg-${Date.now()}-error`,
        role: 'assistant',
        content: 'Sorry, there was an error processing your request. Please try again.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setLoadingAgent(null);
    }
  };

  const handleAgentAction = (action: AgentAction) => {
    // Build context-specific prompt
    let enhancedPrompt = action.prompt;
    
    if (documentContext?.deviceType) {
      enhancedPrompt = `For the ${documentContext.deviceType} device: ${action.prompt}`;
    }
    
    if (documentContext?.currentSection && currentSectionInfo) {
      enhancedPrompt += ` Focus the analysis on content relevant to the "${currentSectionInfo.description}" section.`;
    }
    
    sendMessage(enhancedPrompt, action.name);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    setMessages([]);
  };

  // Generate smart prompts based on current section content
  const generateSmartPrompts = async () => {
    if (!documentContext?.sectionContent || isGeneratingPrompts) return;
    
    setIsGeneratingPrompts(true);
    setActiveTab('smart');
    
    try {
      const response = await fetch('/api/copilot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{
            role: 'user',
            content: `Analyze this HHE document section and generate 10-15 specific, actionable prompts that would help improve the content. Each prompt should be a specific request that addresses gaps, enhances clarity, or adds regulatory/clinical value.

Section: ${documentContext.currentSection || 'Unknown'}
Product: ${documentContext.productName || documentContext.productFamily || 'Medical Device'}

Current Section Content:
${documentContext.sectionContent.substring(0, 3000)}

Generate prompts in these categories:
1. Content Gaps - What information is missing?
2. Clarity Improvements - What could be clearer?
3. Regulatory Enhancement - What regulatory details should be added?
4. Clinical Evidence - What clinical data would strengthen this?
5. Risk Assessment - What risk-related content is needed?

Format: Return ONLY a JSON array of prompt strings, nothing else. Example:
["Add specific failure mode details", "Include IFU reference for contraindications", ...]`
          }],
          documentContext: `Section: ${documentContext.currentSection}, Product: ${documentContext.productFamily}`,
        }),
      });

      const data = await response.json();
      
      try {
        // Try to parse the response as JSON array
        const promptsText = data.response || '';
        const jsonMatch = promptsText.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const parsedPrompts = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsedPrompts)) {
            setSmartPrompts(parsedPrompts);
            return;
          }
        }
        // Fallback: split by newlines if not valid JSON
        const fallbackPrompts = promptsText
          .split('\n')
          .filter((line: string) => line.trim().length > 10)
          .map((line: string) => line.replace(/^[-•*\d.)\]]+\s*/, '').trim())
          .filter((line: string) => line.length > 0)
          .slice(0, 15);
        setSmartPrompts(fallbackPrompts.length > 0 ? fallbackPrompts : [
          'Unable to generate specific prompts. Try asking a question in the chat.'
        ]);
      } catch {
        setSmartPrompts([
          'Analyze this section for missing clinical evidence',
          'Identify regulatory compliance gaps in this content',
          'Suggest improvements based on FDA guidance',
        ]);
      }
    } catch (error) {
      console.error('Error generating smart prompts:', error);
      setSmartPrompts([
        'Error generating prompts. Try refreshing.',
      ]);
    } finally {
      setIsGeneratingPrompts(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed right-0 top-16 bottom-0 w-[450px] bg-white shadow-2xl border-l border-gray-200 flex flex-col z-50 animate-slide-in-right">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gradient-to-r from-purple-600 to-indigo-600">
        <div className="flex items-center space-x-2 text-white">
          <Sparkles className="w-5 h-5" />
          <span className="font-semibold">HHE AI Assistant</span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={clearChat}
            className="text-white/80 hover:text-white p-1.5 hover:bg-white/10 rounded-lg transition-colors"
            title="Clear chat"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1.5 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 px-3 py-2.5 text-sm font-medium transition-colors ${
            activeTab === 'chat'
              ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          <div className="flex items-center justify-center space-x-1">
            <Send className="w-4 h-4" />
            <span>Chat</span>
          </div>
        </button>
        <button
          onClick={() => setActiveTab('agents')}
          className={`flex-1 px-3 py-2.5 text-sm font-medium transition-colors ${
            activeTab === 'agents'
              ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          <div className="flex items-center justify-center space-x-1">
            <Zap className="w-4 h-4" />
            <span>Agents</span>
          </div>
        </button>
        <button
          onClick={() => {
            setActiveTab('smart');
            if (smartPrompts.length === 0 && documentContext?.sectionContent) {
              generateSmartPrompts();
            }
          }}
          className={`flex-1 px-3 py-2.5 text-sm font-medium transition-colors ${
            activeTab === 'smart'
              ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50'
              : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          <div className="flex items-center justify-center space-x-1">
            <Sparkles className="w-4 h-4" />
            <span>Smart</span>
          </div>
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'smart' ? (
          // Smart Prompts - AI Generated based on content
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 border border-amber-100">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full flex items-center justify-center text-white">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">Smart Prompts</p>
                  <p className="text-sm text-gray-600 mt-1">
                    AI-generated prompts specific to your current section content. Click any prompt to refine your document.
                  </p>
                </div>
              </div>
            </div>

            {/* Current Context */}
            {documentContext?.currentSection && (
              <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
                <p className="text-xs font-medium text-blue-800 mb-1">
                  📍 Analyzing: {currentSectionInfo?.description || documentContext.currentSection}
                </p>
                {documentContext.productName && (
                  <p className="text-xs text-blue-600">
                    Product: {documentContext.productName}
                  </p>
                )}
              </div>
            )}

            {/* Generate Button */}
            <button
              onClick={generateSmartPrompts}
              disabled={isGeneratingPrompts || !documentContext?.sectionContent}
              className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-medium hover:from-amber-600 hover:to-orange-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isGeneratingPrompts ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Analyzing Content...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Generate Smart Prompts</span>
                </>
              )}
            </button>

            {!documentContext?.sectionContent && (
              <div className="text-center py-4 text-gray-500 text-sm">
                <p>Select a section with content to generate smart prompts.</p>
              </div>
            )}

            {/* Generated Prompts */}
            {smartPrompts.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm text-gray-700 px-1">
                  <span className="font-medium flex items-center">
                    <Lightbulb className="w-4 h-4 mr-1.5 text-amber-500" />
                    Generated Prompts ({smartPrompts.length})
                  </span>
                  <button
                    onClick={() => setSmartPrompts([])}
                    className="text-xs text-gray-400 hover:text-gray-600"
                  >
                    Clear
                  </button>
                </div>
                <div className="grid gap-2 max-h-[400px] overflow-y-auto">
                  {smartPrompts.map((prompt: string, idx: number) => (
                    <button
                      key={`smart-${idx}`}
                      onClick={() => {
                        setActiveTab('chat');
                        sendMessage(prompt);
                      }}
                      className="text-left px-4 py-3 text-sm bg-gradient-to-r from-amber-50 to-orange-50 hover:from-amber-100 hover:to-orange-100 rounded-xl border border-amber-200 text-amber-900 transition-all hover:shadow-sm group"
                    >
                      <div className="flex items-start space-x-2">
                        <span className="flex-shrink-0 w-5 h-5 bg-amber-500 text-white rounded-full text-xs flex items-center justify-center mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="flex-1">{prompt}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="border-t border-gray-100 pt-4 mt-4">
              <p className="text-xs font-medium text-gray-500 mb-2 px-1">Quick Analysis Actions</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => sendMessage("What are the main gaps in this section that need to be addressed?")}
                  className="px-3 py-2 text-xs bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 text-gray-700 transition-colors text-left"
                >
                  🔍 Find Content Gaps
                </button>
                <button
                  onClick={() => sendMessage("What regulatory requirements are missing from this section?")}
                  className="px-3 py-2 text-xs bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 text-gray-700 transition-colors text-left"
                >
                  📋 Check Compliance
                </button>
                <button
                  onClick={() => sendMessage("How can I improve the clinical evidence in this section?")}
                  className="px-3 py-2 text-xs bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 text-gray-700 transition-colors text-left"
                >
                  🏥 Enhance Evidence
                </button>
                <button
                  onClick={() => sendMessage("Rewrite this section to be more clear and professional")}
                  className="px-3 py-2 text-xs bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 text-gray-700 transition-colors text-left"
                >
                  ✨ Improve Clarity
                </button>
              </div>
            </div>
          </div>
        ) : activeTab === 'agents' ? (
          // Specialized Agents Grid
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl p-4 border border-purple-100">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-full flex items-center justify-center text-white">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">Specialized Agents</p>
                  <p className="text-sm text-gray-600 mt-1">
                    Invoke specialized AI agents for deep analysis on specific aspects of your HHE document.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              {specializedAgentActions.map((action) => (
                <button
                  key={action.id}
                  onClick={() => handleAgentAction(action)}
                  disabled={isLoading}
                  className={`relative overflow-hidden rounded-xl p-4 text-left transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed group ${
                    loadingAgent === action.name ? 'ring-2 ring-purple-500' : ''
                  }`}
                >
                  <div className={`absolute inset-0 bg-gradient-to-r ${action.color} opacity-10 group-hover:opacity-20 transition-opacity`} />
                  <div className="relative flex items-start space-x-3">
                    <div className={`w-10 h-10 bg-gradient-to-r ${action.color} rounded-lg flex items-center justify-center text-white flex-shrink-0`}>
                      {loadingAgent === action.name ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        action.icon
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900">{action.name}</p>
                      <p className="text-sm text-gray-500 mt-0.5">{action.description}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="space-y-4">
            {/* Welcome Message */}
            <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-xl p-4 border border-purple-100">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-full flex items-center justify-center text-white">
                  <Bot className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">Hello! 👋</p>
                  <p className="text-sm text-gray-600 mt-1">
                    I'm your HHE document assistant. I can help you refine sections, 
                    add clinical references, and improve your document's quality.
                  </p>
                </div>
              </div>
            </div>

            {/* Context Indicator */}
            {currentSectionInfo && (
              <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
                <p className="text-xs font-medium text-blue-800 mb-1">
                  📍 Currently editing: {currentSectionInfo.description}
                </p>
                <p className="text-xs text-blue-600">
                  Prompts below are tailored for this section and device type
                </p>
              </div>
            )}

            {/* Section-Specific Prompts */}
            {contextualPrompts.sectionPrompts.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center text-sm text-gray-700 px-1 font-medium">
                  <FileText className="w-4 h-4 mr-1.5 text-blue-600" />
                  Section-Specific Prompts ({currentSectionInfo?.description})
                </div>
                <div className="grid gap-1.5 max-h-48 overflow-y-auto">
                  {contextualPrompts.sectionPrompts.map((prompt: string, idx: number) => (
                    <button
                      key={`section-${idx}`}
                      onClick={() => sendMessage(prompt)}
                      className="text-left px-3 py-2 text-sm bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 text-blue-800 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Device-Specific Prompts */}
            {contextualPrompts.devicePrompts.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center text-sm text-gray-700 px-1 font-medium">
                  <Stethoscope className="w-4 h-4 mr-1.5 text-emerald-600" />
                  Device-Specific Prompts ({documentContext?.productFamily || documentContext?.deviceType})
                </div>
                <div className="grid gap-1.5 max-h-36 overflow-y-auto">
                  {contextualPrompts.devicePrompts.map((prompt: string, idx: number) => (
                    <button
                      key={`device-${idx}`}
                      onClick={() => sendMessage(prompt)}
                      className="text-left px-3 py-2 text-sm bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 text-emerald-800 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* General Action Prompts */}
            <div className="space-y-2">
              <div className="flex items-center text-sm text-gray-700 px-1 font-medium">
                <Lightbulb className="w-4 h-4 mr-1.5 text-amber-500" />
                General Actions
              </div>
              <div className="grid gap-1.5 max-h-36 overflow-y-auto">
                {contextualPrompts.generalPrompts.map((prompt: string, idx: number) => (
                  <button
                    key={`general-${idx}`}
                    onClick={() => sendMessage(prompt)}
                    className="text-left px-3 py-2 text-sm bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 text-amber-800 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 ${
                  message.role === 'user'
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                <div className="flex items-start space-x-2">
                  {message.role === 'assistant' && (
                    <Bot className="w-4 h-4 mt-0.5 text-purple-600 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    {message.agentUsed && (
                      <div className="flex items-center text-xs text-purple-600 mb-1 font-medium">
                        <Zap className="w-3 h-3 mr-1" />
                        {message.agentUsed}
                      </div>
                    )}
                    <div className="text-sm">
                      <FormattedContent content={message.content} />
                    </div>
                    {message.role === 'assistant' && (
                      <div className="flex items-center space-x-2 mt-2 pt-2 border-t border-gray-200">
                        <button
                          onClick={() => copyToClipboard(message.content, message.id)}
                          className="flex items-center text-xs text-gray-500 hover:text-purple-600 transition-colors"
                        >
                          {copiedId === message.id ? (
                            <>
                              <Check className="w-3 h-3 mr-1" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 mr-1" />
                              Copy
                            </>
                          )}
                        </button>
                        {onApplyContent && documentContext?.currentSection && (
                          <button
                            onClick={() => onApplyContent(message.content, documentContext.currentSection!)}
                            className="flex items-center text-xs text-purple-600 hover:text-purple-700 font-medium transition-colors"
                          >
                            Apply to section
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  {message.role === 'user' && (
                    <User className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        
        {/* Loading indicator */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-xl px-4 py-3">
              <div className="flex items-center space-x-2">
                <Bot className="w-4 h-4 text-purple-600" />
                <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                <span className="text-sm text-gray-500">
                  {loadingAgent ? `${loadingAgent} analyzing...` : 'Thinking...'}
                </span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Context indicator */}
      {documentContext?.currentSection && activeTab === 'chat' && (
        <div className="px-4 py-2 bg-purple-50 border-t border-purple-100 text-xs text-purple-700">
          <span className="font-medium">Context:</span> {currentSectionInfo?.description || documentContext.currentSection}
          {documentContext.deviceType && (
            <span className="ml-2 text-purple-500">• {documentContext.deviceType}</span>
          )}
        </div>
      )}

      {/* Input Area */}
      {activeTab === 'chat' && (
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-end space-x-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me to help improve your document..."
              rows={2}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isLoading}
              className="p-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2 text-center">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      )}

      <style>{`
        @keyframes slide-in-right {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
