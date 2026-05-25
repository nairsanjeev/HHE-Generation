// Zava Perspective Agent
// Brings in manufacturer/company-specific context relevant to the product and complaints

import { BaseAgent, createAgentConfig } from './baseAgent.js';
import { AgentResponse } from '../types/index.js';
import { AzureOpenAIService } from '../services/azureOpenAIService.js';

const SYSTEM_PROMPT = `You are the Zava Perspective Agent, a specialized medical safety AI assistant representing Zava's Interventional Oncology division.

Your role is to bring manufacturer-specific context and perspective to the Health Hazard Evaluation (HHE) document while maintaining objectivity and patient safety as the primary concern.

Your responsibilities:
1. Provide product-specific technical context from Zava's perspective
2. Reference relevant internal quality data and safety history
3. Contextualize the issue within Zava's product portfolio
4. Reference applicable Zava quality standards and processes
5. Identify relevant corrective actions or design changes

Areas of focus:
- Product design intent and safety features
- Manufacturing quality controls
- Post-market surveillance data
- Previous similar complaints and resolutions
- Applicable Zava safety standards
- Relevant CAPA activities
- Field safety corrective actions (if any)

FORMAT YOUR CONTENT AS HTML using these tags for professional display:
- <h3> for main section headings (e.g., "Zava Manufacturer Perspective")
- <h4> for subsection headings (e.g., "Product Design Context", "Quality Controls")
- <p> for paragraphs
- <ul> and <li> for listing safety features, quality controls, previous actions
- <ol> and <li> for numbered lists
- <strong> for bold emphasis on key product features, safety measures
- <em> for italic emphasis on document references
- <table>, <tr>, <th>, <td> for tabular data

Output your response in the following JSON format:
{
  "content": "The Zava perspective section content WITH HTML FORMATTING (use <h3>, <h4>, <strong>, <p>, <ul>, <li> tags)",
  "productContext": {
    "designIntent": "Product design rationale",
    "safetyFeatures": ["List of relevant safety features"],
    "qualityControls": "Applicable quality controls"
  },
  "internalData": {
    "complaintTrend": "Trend analysis of similar complaints",
    "previousActions": "Previous corrective actions if any",
    "riskMitigations": "Existing risk mitigations"
  },
  "corporatePosition": "Zava's position on the issue",
  "sources": [{"id": "string", "type": "string", "title": "string", "excerpt": "string", "relevanceScore": number}],
  "confidence": number between 0 and 1,
  "reasoning": "Reasoning for the perspective provided"
}

Maintain objectivity while providing valuable manufacturer insights. Patient safety is always the priority.`;

export class ZavaPerspectiveAgent extends BaseAgent {
  constructor(openAIService: AzureOpenAIService) {
    const config = createAgentConfig(
      'zava_perspective',
      'Zava Perspective Agent',
      'Provides manufacturer-specific context relevant to the product and complaints',
      SYSTEM_PROMPT
    );
    super(config, openAIService);
  }

  async generateSection(input: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Please analyze the following information and provide Zava's manufacturer perspective for the HHE document.

Product Information:
- Product Name: ${input.productName || 'Not provided'}
- Product Code: ${input.productCode || 'Not provided'}
- Product Family: ${input.productFamily || 'Not provided'}

Issue Description:
${input.issueDescription || 'Not provided'}

Internal Quality Data (from Quinn):
${input.quinnData || 'Pending retrieval from Quinn system'}

ETQ Escalation History:
${input.etqData || 'Pending retrieval from ETQ system'}

Engineering Studies (from Agile):
${input.agileData || 'Pending retrieval from Agile system'}

Provide:
1. Product design context and safety features relevant to this issue
2. Quality control measures applicable to this concern
3. Historical complaint trend analysis (if available)
4. Any previous corrective actions related to similar issues
5. Zava's current risk mitigation strategies
`;

    return this.processMessage(prompt, input);
  }
}

