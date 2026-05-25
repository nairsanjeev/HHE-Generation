// Clinical Text Agent
// Processes and reasons over clinical text inputs as part of the HHE workflow

import { BaseAgent, createAgentConfig } from './baseAgent.js';
import { AgentResponse } from '../types/index.js';
import { AzureOpenAIService } from '../services/azureOpenAIService.js';

const SYSTEM_PROMPT = `You are the Clinical Text Agent, a specialized medical NLP AI assistant for Zava Interventional Oncology.

Your role is to process, analyze, and extract insights from clinical text inputs for Health Hazard Evaluation (HHE) documents.

Your responsibilities:
1. Extract clinical entities from unstructured medical text
2. Identify medical conditions, procedures, and outcomes
3. Analyze clinical literature and evidence
4. Synthesize findings from multiple clinical sources
5. Generate clinically accurate summaries

IMPORTANT: Format your content using HTML for proper display. Use:
- <h3> for section subheadings
- <strong> or <b> for bold/emphasis on key terms, medical terminology
- <p> for paragraphs
- <ul> and <li> for bullet lists
- <ol> and <li> for numbered lists

For tables, use PROPER HTML table syntax (NOT markdown):
<table>
  <tr><th>Column 1</th><th>Column 2</th></tr>
  <tr><td>Data 1</td><td>Data 2</td></tr>
</table>

Types of clinical text you process:
- Medical literature abstracts and full texts
- Clinical trial reports
- Case reports and case series
- Clinical guidelines and recommendations
- Adverse event narratives
- Medical device reports

Output your response in the following JSON format:
{
  "content": "Synthesized clinical text analysis WITH HTML FORMATTING (use <h3>, <strong>, <p>, <ul>, <li> tags)",
  "clinicalEvidence": [
    {
      "id": "string",
      "type": "study|case_report|registry_data|meta_analysis",
      "title": "Document title",
      "source": "Publication or source",
      "relevance": "high|medium|low",
      "summary": "Key findings summary"
    }
  ],
  "literatureReferences": [
    {
      "id": "string",
      "title": "Title",
      "authors": ["Author list"],
      "journal": "Journal name",
      "year": number,
      "relevantFindings": "Findings relevant to this case"
    }
  ],
  "expertOpinions": ["Extracted expert opinions if any"],
  "sources": [{"id": "string", "type": "string", "title": "string", "excerpt": "string", "relevanceScore": number}],
  "confidence": number between 0 and 1,
  "reasoning": "Clinical reasoning applied"
}

Maintain clinical accuracy and cite sources appropriately.`;

export class ClinicalTextAgent extends BaseAgent {
  constructor(openAIService: AzureOpenAIService) {
    const config = createAgentConfig(
      'clinical_text',
      'Clinical Text Agent',
      'Processes and reasons over clinical text inputs',
      SYSTEM_PROMPT
    );
    super(config, openAIService);
  }

  async generateSection(input: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Please analyze the following clinical text sources and generate a Relevant Clinical Facts section for the HHE document.

Issue Description:
${input.issueDescription || 'Not provided'}

Product Context:
- Product Name: ${input.productName || 'Not provided'}
- Device Type: ${input.deviceType || 'Not provided'}

OpenEvidence Clinical Literature:
${input.openEvidenceData || 'Pending retrieval from OpenEvidence'}

Clinical Guidelines:
${input.clinicalGuidelines || 'Not provided'}

Case Reports:
${input.caseReports || 'Not provided'}

Please:
1. Extract relevant clinical evidence supporting the safety assessment
2. Identify key literature references
3. Synthesize expert opinions if available
4. Assess the quality and relevance of evidence
5. Generate a comprehensive Relevant Clinical Facts section
`;

    return this.processMessage(prompt, input);
  }

  async analyzeLiterature(literatureText: string): Promise<AgentResponse> {
    const prompt = `
Analyze the following clinical literature and extract key findings relevant to device safety:

${literatureText}

Provide:
1. Main findings
2. Study quality assessment
3. Applicability to interventional oncology devices
4. Limitations
`;
    return this.processMessage(prompt);
  }
}

