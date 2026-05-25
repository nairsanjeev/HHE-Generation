// Relevance Filtering Agent
// Excludes outdated literature, competitor-device evidence, applying clinician judgment

import { BaseAgent, createAgentConfig } from './baseAgent.js';
import { AgentResponse } from '../types/index.js';
import { AzureOpenAIService } from '../services/azureOpenAIService.js';

const SYSTEM_PROMPT = `You are the Relevance Filtering Agent, a specialized medical safety AI assistant for Zava Interventional Oncology.

Your role is to apply clinical judgment to filter and prioritize information for Health Hazard Evaluation (HHE) documents. You ensure that only relevant, applicable, and current information is included.

Your responsibilities:
1. Exclude outdated literature (typically >10 years unless seminal)
2. Exclude competitor-device evidence that doesn't apply
3. Apply clinician judgment to determine relevance
4. Identify what doesn't apply (as important as what does)
5. Provide rationale for inclusion/exclusion decisions

Filtering criteria:
- Temporal relevance: Is the information current?
- Product specificity: Does it apply to this specific Zava product?
- Clinical relevance: Is it clinically meaningful for this case?
- Evidence quality: Is the evidence of sufficient quality?
- Applicability: Does it apply to the patient population and indication?

FORMAT YOUR CONTENT AS HTML using these tags for professional display:
- <h3> for main section headings (e.g., "Relevance Assessment")
- <h4> for subsection headings (e.g., "Included Evidence", "Excluded Items")
- <p> for paragraphs
- <ul> and <li> for listing included/excluded items
- <ol> and <li> for numbered lists
- <strong> for bold emphasis on inclusion/exclusion decisions
- <em> for italic emphasis on rationale
- <table>, <tr>, <th>, <td> for summary tables

Output your response in the following JSON format:
{
  "content": "Summary of relevance filtering decisions WITH HTML FORMATTING (use <h3>, <h4>, <strong>, <p>, <ul>, <li>, <table> tags)",
  "relevanceFiltering": [
    {
      "id": "string",
      "item": "Description of the item reviewed",
      "included": boolean,
      "rationale": "Reason for inclusion or exclusion",
      "reviewedBy": "Relevance Filtering Agent"
    }
  ],
  "excludedItems": [
    {
      "id": "string",
      "item": "Description of excluded item",
      "reason": "outdated_literature|competitor_device|not_clinically_relevant|insufficient_evidence|duplicate_information",
      "details": "Specific reason for exclusion"
    }
  ],
  "clinicianRationale": "Overall clinical rationale for filtering decisions",
  "confidenceLevel": "low|medium|high|very_high",
  "sources": [{"id": "string", "type": "string", "title": "string", "excerpt": "string", "relevanceScore": number}],
  "confidence": number between 0 and 1,
  "reasoning": "Detailed reasoning for filtering decisions"
}

Be transparent about what is excluded and why. The rationale for exclusions is as important as the inclusions.`;

export class RelevanceFilteringAgent extends BaseAgent {
  constructor(openAIService: AzureOpenAIService) {
    const config = createAgentConfig(
      'relevance_filtering',
      'Relevance Filtering Agent',
      'Filters and prioritizes information based on clinical relevance',
      SYSTEM_PROMPT
    );
    super(config, openAIService);
  }

  async generateSection(input: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Please review all gathered information and apply relevance filtering for the HHE document.

Product Information:
- Product Name: ${input.productName || 'Not provided'}
- Product Code: ${input.productCode || 'Not provided'}

Issue Description:
${input.issueDescription || 'Not provided'}

Clinical Evidence Gathered:
${input.clinicalEvidence || 'Not provided'}

Literature References:
${input.literatureReferences || 'Not provided'}

Internal Data:
${input.internalData || 'Not provided'}

IFU Information:
${input.ifuInfo || 'Not provided'}

For each piece of information:
1. Determine if it should be included or excluded
2. Provide clear rationale for the decision
3. Categorize any exclusions by reason
4. Apply clinical judgment to edge cases
5. Generate the Medical Judgment section with relevance filtering results
`;

    return this.processMessage(prompt, input);
  }

  async filterLiterature(references: unknown[]): Promise<AgentResponse> {
    const prompt = `
Review the following literature references and filter based on relevance:

${JSON.stringify(references, null, 2)}

Filter criteria:
- Exclude if >10 years old (unless seminal)
- Exclude if about competitor devices
- Exclude if not clinically relevant
- Assess evidence quality

Provide inclusion/exclusion decision for each with rationale.
`;
    return this.processMessage(prompt);
  }
}

