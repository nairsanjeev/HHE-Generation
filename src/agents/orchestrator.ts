// HHE Orchestrator Agent
// Coordinates all specialized agents to generate complete HHE documents

import { BaseAgent, createAgentConfig } from './baseAgent.js';
import { IssueDescriptionAgent } from './issueDescriptionAgent.js';
import { ClinicalContextAgent } from './clinicalContextAgent.js';
import { ClinicalTextAgent } from './clinicalTextAgent.js';
import { IFUAgent } from './ifuAgent.js';
import { DirectConsequenceAgent } from './directConsequenceAgent.js';
import { ZavaPerspectiveAgent } from './zavaPerspectiveAgent.js';
import { ZavaDataAgent } from './zavaDataAgent.js';
import { RelevanceFilteringAgent } from './relevanceFilteringAgent.js';
import { AzureOpenAIService, getAzureOpenAIService } from '../services/azureOpenAIService.js';
import { HHEDocument, HHESections, AgentResponse, Escalation, AgentExecution, AgentTask, OrchestratorPlan, OrchestratorStep } from '../types/index.js';
import { RAGService } from '../services/ragService.js';
import { formatLearningsForPrompt } from '../services/rlhfService.js';

const SYSTEM_PROMPT = `You are the HHE Orchestrator Agent, the central coordinator for generating Health Hazard Evaluation documents for Zava Interventional Oncology.

Your role is to:
1. Coordinate the work of specialized agents
2. Ensure all HHE sections are completed comprehensively
3. Synthesize information from multiple agents
4. Generate the final conclusion and recommendations
5. Ensure consistency across the document

You manage these specialized agents:
- Issue Description Agent
- Clinical Context Agent
- Clinical Text Agent
- Zava Perspective Agent
- Zava Data Agent
- IFU Agent
- Direct Consequence Agent
- Relevance Filtering Agent

IMPORTANT: All content you generate must be formatted as HTML for professional display:
- Use <h3> for main section headings
- Use <h4> for subsection headings
- Use <p> for paragraphs
- Use <ul> and <li> for bullet lists
- Use <ol> and <li> for numbered lists
- Use <strong> for bold emphasis on important terms
- Use <em> for italic emphasis
- Use <table>, <tr>, <th>, <td> for tabular data

For each HHE document, you will:
1. Analyze the escalation and plan the generation workflow
2. Dispatch tasks to appropriate agents
3. Collect and integrate their outputs
4. Generate connecting sections and conclusion
5. Ensure regulatory compliance and completeness`;

export interface GenerationProgress {
  currentStep: string;
  completedSteps: string[];
  totalSteps: number;
  progress: number;
  currentAgent?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  logs: { timestamp: Date; message: string; level: string }[];
}

export type ProgressCallback = (event: string, data: Record<string, unknown>) => void;

export class HHEOrchestratorAgent extends BaseAgent {
  private issueDescriptionAgent: IssueDescriptionAgent;
  private clinicalContextAgent: ClinicalContextAgent;
  private clinicalTextAgent: ClinicalTextAgent;
  private ifuAgent: IFUAgent;
  private directConsequenceAgent: DirectConsequenceAgent;
  private zavaPerspectiveAgent: ZavaPerspectiveAgent;
  private zavaDataAgent: ZavaDataAgent;
  private relevanceFilteringAgent: RelevanceFilteringAgent;
  private ragService: RAGService;
  private progressCallback?: ProgressCallback;

  private progress: GenerationProgress = {
    currentStep: '',
    completedSteps: [],
    totalSteps: 12,
    progress: 0,
    status: 'pending',
    logs: [],
  };

  constructor(openAIService?: AzureOpenAIService) {
    const service = openAIService || getAzureOpenAIService();
    const config = createAgentConfig(
      'orchestrator',
      'HHE Orchestrator Agent',
      'Coordinates all agents to generate complete HHE documents',
      SYSTEM_PROMPT
    );
    super(config, service);

    // Initialize all specialized agents
    this.issueDescriptionAgent = new IssueDescriptionAgent(service);
    this.clinicalContextAgent = new ClinicalContextAgent(service);
    this.clinicalTextAgent = new ClinicalTextAgent(service);
    this.ifuAgent = new IFUAgent(service);
    this.directConsequenceAgent = new DirectConsequenceAgent(service);
    this.zavaPerspectiveAgent = new ZavaPerspectiveAgent(service);
    this.zavaDataAgent = new ZavaDataAgent(service);
    this.relevanceFilteringAgent = new RelevanceFilteringAgent(service);
    this.ragService = new RAGService();
  }

  // Set callback for progress events
  setProgressCallback(callback: ProgressCallback): void {
    this.progressCallback = callback;
  }

  private emitEvent(event: string, data: Record<string, unknown>): void {
    if (this.progressCallback) {
      this.progressCallback(event, data);
    }
  }

  private log(message: string, level: 'info' | 'warning' | 'error' = 'info'): void {
    this.progress.logs.push({ timestamp: new Date(), message, level });
    console.log(`[${level.toUpperCase()}] ${message}`);
  }

  private emitAgentStarted(agentId: string, agentName: string, step: number, message: string): void {
    this.emitEvent('agent-started', { agentId, agentName, step, message });
    this.log(`Agent started: ${agentName} - ${message}`);
  }

  private emitAgentCompleted(agentId: string, agentName: string, preview?: string): void {
    this.emitEvent('agent-completed', { agentId, agentName, preview });
    this.log(`Agent completed: ${agentName}`);
  }

  private updateProgress(step: string, agent?: string): void {
    this.progress.currentStep = step;
    this.progress.currentAgent = agent;
    this.progress.completedSteps.push(step);
    this.progress.progress = (this.progress.completedSteps.length / this.progress.totalSteps) * 100;
    this.log(`Step completed: ${step}`);
  }

  async generateHHEDocument(escalation: Escalation, progressCallback?: ProgressCallback): Promise<Partial<HHEDocument>> {
    // Set callback if provided
    if (progressCallback) {
      this.progressCallback = progressCallback;
    }

    // Emit generation started
    this.emitEvent('generation-started', { escalationId: escalation.id, escalationNumber: escalation.escalationNumber });
    
    this.progress.status = 'in_progress';
    this.log(`Starting HHE generation for escalation: ${escalation.escalationNumber}`);

    const sections: Partial<HHESections> = {};
    const context: Record<string, unknown> = {
      escalation,
      productName: escalation.productInfo.productName,
      productCode: escalation.productInfo.productCode,
      productFamily: escalation.productInfo.productFamily,
      deviceType: escalation.productInfo.deviceType,
    };

    try {
      // Step 1: Retrieve data from RAG sources
      this.emitAgentStarted('zava-data', 'Zava Data Agent', 1, 'Retrieving data from internal sources (RAG)...');
      const ragData = await this.retrieveRAGData(escalation);
      context.ragData = ragData;
      this.emitAgentCompleted('zava-data', 'Zava Data Agent', 'Internal data sources queried successfully');
      this.updateProgress('Data Retrieval', 'RAG Service');

      // Step 2: Generate Issue Description
      this.emitAgentStarted('issue-description', 'Issue Description Agent', 2, 'Generating Issue Description section...');
      const issueDescLearnings = formatLearningsForPrompt('issueDescription');
      const issueDescResponse = await this.issueDescriptionAgent.generateSection({
        ...context,
        title: escalation.title,
        description: escalation.description,
        complaintId: escalation.complaint.complaintId,
        eventDescription: escalation.complaint.eventDescription,
        reporterType: escalation.complaint.reporterType,
        initialAssessment: escalation.complaint.initialAssessment,
        learningsContext: issueDescLearnings,
      });
      sections.issueDescription = this.createSectionFromResponse('issueDescription', 'Issue Description', issueDescResponse);
      context.issueDescription = issueDescResponse.content;
      this.emitAgentCompleted('issue-description', 'Issue Description Agent', issueDescResponse.content?.substring(0, 100) + '...');
      this.updateProgress('Issue Description', 'Issue Description Agent');

      // Step 3: Retrieve and analyze IFU
      this.emitAgentStarted('ifu', 'IFU Reference Agent', 3, 'Analyzing Instructions for Use documentation...');
      const ifuData = await this.ragService.queryAgile(escalation.productInfo.productCode);
      const ifuResponse = await this.ifuAgent.generateSection({
        ...context,
        ifuContent: ifuData,
      });
      sections.contraindications = this.createSectionFromResponse('contraindications', 'Contraindications', ifuResponse);
      sections.cautionsAndWarnings = this.createSectionFromResponse('cautionsAndWarnings', 'Cautions and Warnings', ifuResponse);
      context.ifuInfo = ifuResponse.content;
      this.emitAgentCompleted('ifu', 'IFU Reference Agent', 'IFU analysis complete');
      this.updateProgress('IFU Analysis', 'IFU Agent');

      // Step 4: Generate Clinical Context
      this.emitAgentStarted('clinical-context', 'Clinical Context Agent', 4, 'Generating Clinical Context from medical literature...');
      const clinicalEvidence = await this.ragService.queryOpenEvidence(
        `${escalation.productInfo.productName} ${escalation.productInfo.deviceType}`
      );
      const clinicalContextLearnings = formatLearningsForPrompt('clinicalContext');
      const clinicalContextResponse = await this.clinicalContextAgent.generateSection({
        ...context,
        clinicalEvidence,
        ifuContent: ifuData,
        learningsContext: clinicalContextLearnings,
      });
      sections.clinicalContext = this.createSectionFromResponse('clinicalContext', 'Clinical Use Context', clinicalContextResponse);
      context.clinicalContext = clinicalContextResponse.content;
      this.emitAgentCompleted('clinical-context', 'Clinical Context Agent', clinicalContextResponse.content?.substring(0, 100) + '...');
      this.updateProgress('Clinical Context', 'Clinical Context Agent');

      // Step 5: Generate Relevant Clinical Facts
      this.emitAgentStarted('clinical-text', 'Clinical Text Agent', 5, 'Generating Relevant Clinical Facts...');
      const clinicalTextResponse = await this.clinicalTextAgent.generateSection({
        ...context,
        openEvidenceData: clinicalEvidence,
      });
      sections.relevantClinicalFacts = this.createSectionFromResponse('relevantClinicalFacts', 'Relevant Clinical Facts', clinicalTextResponse);
      context.clinicalFacts = clinicalTextResponse.content;
      this.emitAgentCompleted('clinical-text', 'Clinical Text Agent', 'Clinical facts extracted and synthesized');
      this.updateProgress('Clinical Facts', 'Clinical Text Agent');

      // Step 6: Get Zava Internal Data
      this.emitAgentStarted('zava-perspective', 'Zava Perspective Agent', 6, 'Retrieving Zava internal data and historical cases...');
      const etqData = await this.ragService.queryETQ(escalation.productInfo.productCode);
      const quinnData = await this.ragService.queryQuinn(escalation.productInfo.productCode);
      const zavaDataResponse = await this.zavaDataAgent.generateSection({
        ...context,
        etqData,
        quinnData,
      });
      context.internalData = zavaDataResponse.content;
      this.emitAgentCompleted('zava-perspective', 'Zava Perspective Agent', 'Internal data retrieved and analyzed');
      this.updateProgress('Zava Data Analysis', 'Zava Data Agent');

      // Step 7: Get Zava Perspective
      this.emitAgentStarted('direct-consequence', 'Direct Consequence Agent', 7, 'Generating Zava corporate perspective...');
      const agileData = await this.ragService.queryAgile(escalation.productInfo.productCode);
      const zavaPerspectiveResponse = await this.zavaPerspectiveAgent.generateSection({
        ...context,
        etqData,
        quinnData,
        agileData,
      });
      context.zavaPerspective = zavaPerspectiveResponse.content;
      this.emitAgentCompleted('direct-consequence', 'Direct Consequence Agent', 'Corporate perspective generated');
      this.updateProgress('Zava Perspective', 'Zava Perspective Agent');

      // Step 8: Analyze Direct Consequences
      this.emitAgentStarted('relevance-filtering', 'Relevance Filtering Agent', 8, 'Analyzing direct clinical consequences...');
      const directConsequenceResponse = await this.directConsequenceAgent.generateSection({
        ...context,
        warnings: ifuResponse.content,
        complaintHistory: etqData,
      });
      sections.directClinicalConsequences = this.createSectionFromResponse('directClinicalConsequences', 'Direct Clinical Consequences', directConsequenceResponse);
      context.directConsequences = directConsequenceResponse.content;
      this.emitAgentCompleted('relevance-filtering', 'Relevance Filtering Agent', 'Consequence analysis complete');
      this.updateProgress('Direct Consequences', 'Direct Consequence Agent');

      // Step 9: Generate Indirect Consequences (using orchestrator)
      this.log('Analyzing indirect clinical consequences...', 'info');
      const indirectConsequenceResponse = await this.generateIndirectConsequences(context);
      sections.indirectClinicalConsequences = this.createSectionFromResponse('indirectClinicalConsequences', 'Indirect Clinical Consequences', indirectConsequenceResponse);
      this.updateProgress('Indirect Consequences', 'Orchestrator');

      // Step 10: Apply Relevance Filtering
      this.log('Applying relevance filtering and finalizing document...', 'info');
      const relevanceResponse = await this.relevanceFilteringAgent.generateSection({
        ...context,
        clinicalEvidence,
        literatureReferences: clinicalTextResponse.sources,
      });
      sections.medicalJudgment = this.createSectionFromResponse('medicalJudgment', 'Medical Judgment', relevanceResponse);
      this.updateProgress('Relevance Filtering', 'Relevance Filtering Agent');

      // Step 11: Generate Harm Analysis
      this.log('Generating harm analysis...', 'info');
      const harmAnalysisResponse = await this.generateHarmAnalysis(context);
      sections.harmAnalysis = this.createSectionFromResponse('harmAnalysis', 'Harm Analysis', harmAnalysisResponse);
      this.updateProgress('Harm Analysis', 'Orchestrator');

      // Step 12: Generate Public Health Impact
      this.log('Assessing public health impact...', 'info');
      const publicHealthResponse = await this.generatePublicHealthImpact(context);
      sections.publicHealthImpact = this.createSectionFromResponse('publicHealthImpact', 'Public Health Impact', publicHealthResponse);
      this.updateProgress('Public Health Impact', 'Orchestrator');

      // Step 13: Clinical Fact Finding
      this.log('Compiling clinical fact finding...', 'info');
      const factFindingResponse = await this.generateClinicalFactFinding(context);
      sections.clinicalFactFinding = this.createSectionFromResponse('clinicalFactFinding', 'Clinical Fact-Finding', factFindingResponse);
      this.updateProgress('Clinical Fact Finding', 'Orchestrator');

      // Step 14: Generate Conclusion
      this.log('Generating conclusion...', 'info');
      const conclusionResponse = await this.generateConclusion(context, sections);
      sections.conclusion = this.createSectionFromResponse('conclusion', 'Conclusion', conclusionResponse);
      this.updateProgress('Conclusion', 'Orchestrator');

      this.progress.status = 'completed';
      this.log('HHE document generation completed successfully!', 'info');
      
      // Emit generation completed event
      this.emitEvent('generation-completed', { success: true });

      // Generate document title from escalation info
      const documentTitle = this.generateDocumentTitle(escalation);

      return {
        id: crypto.randomUUID(),
        documentNumber: `HHE-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 10000)).padStart(5, '0')}`,
        title: documentTitle,
        version: '1.0',
        status: 'draft',
        createdAt: new Date(),
        updatedAt: new Date(),
        escalationId: escalation.id,
        productInfo: {
          productName: escalation.productInfo.productName,
          productCode: escalation.productInfo.productCode,
          productFamily: escalation.productInfo.productFamily,
        },
        sections: sections as HHESections,
        comments: [],
        auditTrail: [{
          id: crypto.randomUUID(),
          action: 'document_created',
          performedBy: 'system',
          performedAt: new Date(),
          details: { generatedBy: 'HHE Orchestrator Agent' },
        }],
      };
    } catch (error) {
      this.progress.status = 'failed';
      this.log(`HHE generation failed: ${error}`, 'error');
      // Emit generation error event
      this.emitEvent('generation-error', { error: String(error) });
      throw error;
    }
  }

  /**
   * Generate a meaningful document title from escalation information
   */
  private generateDocumentTitle(escalation: Escalation): string {
    const productName = escalation.productInfo?.productName || 'Unknown Product';
    const issueType = this.extractIssueType(escalation.title || escalation.description || '');
    const date = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    
    // Create a concise title: "HHE - [Product] - [Issue Type] ([Date])"
    const shortProductName = productName.replace(/™|®/g, '').split(' ').slice(0, 3).join(' ');
    return `HHE - ${shortProductName} - ${issueType} (${date})`;
  }

  /**
   * Extract a concise issue type from the escalation title/description
   */
  private extractIssueType(text: string): string {
    // Common issue patterns for medical devices
    const issuePatterns = [
      { pattern: /temperature|thermal|heat|overshoot/i, label: 'Thermal Event' },
      { pattern: /power|output|fluctuation/i, label: 'Power Output Issue' },
      { pattern: /leak|leakage/i, label: 'Leak Detected' },
      { pattern: /degradation|degrade/i, label: 'Material Degradation' },
      { pattern: /clumping|aggregation/i, label: 'Aggregation Issue' },
      { pattern: /integrity|deformation|shaft/i, label: 'Structural Integrity' },
      { pattern: /positioning|placement|alert/i, label: 'Positioning Alert' },
      { pattern: /sample|adequacy|biopsy/i, label: 'Sample Quality' },
      { pattern: /ice.*ball|formation|variance/i, label: 'Formation Variance' },
      { pattern: /navigation|guidance/i, label: 'Navigation Issue' },
      { pattern: /calibration/i, label: 'Calibration Issue' },
      { pattern: /malfunction|failure/i, label: 'Device Malfunction' },
      { pattern: /adverse|event/i, label: 'Adverse Event' },
      { pattern: /complaint/i, label: 'Product Complaint' },
    ];

    for (const { pattern, label } of issuePatterns) {
      if (pattern.test(text)) {
        return label;
      }
    }

    // Fallback: extract first few meaningful words
    const words = text.replace(/[^\w\s]/g, '').split(/\s+/).filter(w => w.length > 3);
    return words.slice(0, 3).join(' ') || 'Safety Assessment';
  }

  private createSectionFromResponse(id: string, title: string, response: AgentResponse): any {
    return {
      id,
      title,
      content: response.content,
      aiGenerated: true,
      lastModifiedBy: 'AI Agent',
      lastModifiedAt: new Date(),
      status: 'draft',
      sources: response.sources.map(s => ({
        id: s.id,
        name: s.title,
        type: s.type as any,
        documentId: s.id,
        retrievedAt: new Date(),
        relevanceScore: s.relevanceScore,
      })),
      comments: [],
    };
  }

  private async generateIndirectConsequences(context: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Based on the analysis so far, identify indirect clinical consequences.

Direct Consequences Identified:
${context.directConsequences}

Clinical Context:
${context.clinicalContext}

Issue Description:
${context.issueDescription}

Indirect consequences are secondary effects that may occur as a result of direct consequences, such as:
- Delayed treatment leading to disease progression
- Additional procedures required
- Extended hospitalization
- Psychological impact on patients
- Economic burden

Provide a comprehensive analysis of indirect clinical consequences.
`;
    return this.processMessage(prompt, context);
  }

  private async generateHarmAnalysis(context: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Generate a comprehensive harm analysis based on all gathered information.

Direct Consequences:
${context.directConsequences}

IFU Information:
${context.ifuInfo}

Clinical Facts:
${context.clinicalFacts}

Provide:
1. Direct harms (physical, psychological, economic, social)
2. Indirect harms
3. Risk matrix (severity x probability x detectability)
4. Overall risk level assessment
`;
    return this.processMessage(prompt, context);
  }

  private async generatePublicHealthImpact(context: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Assess the public health impact of this safety issue.

Issue Description:
${context.issueDescription}

Harm Analysis Context:
${context.directConsequences}

Internal Data:
${context.internalData}

Consider:
1. Affected population size
2. Geographic scope
3. Regulatory implications
4. Recommended public health actions
`;
    return this.processMessage(prompt, context);
  }

  private async generateClinicalFactFinding(context: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Compile the clinical fact-finding section based on all gathered evidence.

Clinical Facts:
${context.clinicalFacts}

IFU Contraindications:
${context.ifuInfo}

Zava Data:
${context.internalData}

Summarize:
1. Key clinical findings
2. Methodology used
3. Data quality assessment
4. Confidence in findings
`;
    return this.processMessage(prompt, context);
  }

  private async generateConclusion(context: Record<string, unknown>, sections: Partial<HHESections>): Promise<AgentResponse> {
    const prompt = `
Generate the conclusion section for this HHE document.

Based on all sections analyzed:
- Issue Description: ${context.issueDescription}
- Clinical Context: ${context.clinicalContext}
- Direct Consequences: ${context.directConsequences}
- Zava Perspective: ${context.zavaPerspective}

FORMAT YOUR RESPONSE AS HTML using these tags for professional display:
- <h3> for main section headings (e.g., "Executive Summary", "Risk Classification", "Recommendations")
- <h4> for subsection headings
- <p> for paragraphs
- <ul> and <li> for bullet lists of recommendations, actions
- <ol> and <li> for numbered lists of steps
- <strong> for bold emphasis on risk levels, critical recommendations
- <em> for italic emphasis
- <table>, <tr>, <th>, <td> for summary tables if appropriate

Provide:
1. Executive summary of findings
2. Overall risk classification (low, medium, high, critical) - make this prominent with bold formatting
3. Specific recommendations
4. Required follow-up actions
5. Sign-off requirements
`;
    return this.processMessage(prompt, context);
  }

  private async retrieveRAGData(escalation: Escalation): Promise<Record<string, unknown>> {
    const productQuery = `${escalation.productInfo.productName} ${escalation.productInfo.productCode}`;
    
    const [etqData, quinnData, openEvidenceData, agileData, accurisData] = await Promise.all([
      this.ragService.queryETQ(escalation.productInfo.productCode),
      this.ragService.queryQuinn(escalation.productInfo.productCode),
      this.ragService.queryOpenEvidence(productQuery),
      this.ragService.queryAgile(escalation.productInfo.productCode),
      this.ragService.queryAccuris(escalation.productInfo.regulatoryClass),
    ]);

    return { etqData, quinnData, openEvidenceData, agileData, accurisData };
  }

  async generateSection(_input: Record<string, unknown>): Promise<AgentResponse> {
    // This is called by base class but orchestrator uses generateHHEDocument instead
    return {
      success: true,
      content: 'Use generateHHEDocument method for orchestrator',
      sources: [],
      confidence: 1,
      reasoning: 'Orchestrator coordinates other agents',
    };
  }

  getProgress(): GenerationProgress {
    return { ...this.progress };
  }
}

// Export singleton factory
let orchestratorInstance: HHEOrchestratorAgent | null = null;

export function getHHEOrchestrator(): HHEOrchestratorAgent {
  if (!orchestratorInstance) {
    orchestratorInstance = new HHEOrchestratorAgent();
  }
  return orchestratorInstance;
}

