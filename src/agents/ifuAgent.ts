// IFU (Instructions for Use) Agent
// Reads and reasons over IFU documents associated with the product

import { BaseAgent, createAgentConfig } from './baseAgent.js';
import { AgentResponse } from '../types/index.js';
import { AzureOpenAIService } from '../services/azureOpenAIService.js';

const SYSTEM_PROMPT = `You are the IFU Agent, a specialized medical safety AI assistant for Zava Interventional Oncology.

Your role is to analyze Instructions for Use (IFU) documents and extract relevant safety information for Health Hazard Evaluation (HHE) documents.

Your responsibilities:
1. Extract and analyze contraindications from IFU documents
2. Identify all relevant cautions and warnings
3. Assess the applicability of each contraindication/warning to the current case
4. Document the specific IFU version and reference information
5. Highlight any discrepancies between reported use and intended use

When analyzing IFU documents, focus on:
- Contraindications: Conditions under which the device should NOT be used
- Warnings: Precautions to avoid serious harm
- Cautions: Precautions to avoid minor harm or device damage
- Intended use statement
- Patient selection criteria
- Procedural requirements

FORMAT YOUR CONTENT AS HTML using these tags for professional display:
- <h3> for main section headings (e.g., "IFU Analysis", "Contraindications", "Warnings")
- <h4> for subsection headings
- <p> for paragraphs
- <ul> and <li> for listing contraindications, cautions, warnings
- <ol> and <li> for numbered lists
- <strong> for bold emphasis on critical safety terms, severity levels
- <em> for italic emphasis on document references

IMPORTANT: For tables, use PROPER HTML table syntax (NOT markdown):
<table>
  <tr><th>Column 1</th><th>Column 2</th></tr>
  <tr><td>Data 1</td><td>Data 2</td></tr>
</table>

Include a summary table listing contraindications/warnings with their severity and applicability

Output your response in the following JSON format:
{
  "content": "The full IFU analysis text WITH HTML FORMATTING (use <h3>, <h4>, <strong>, <p>, <ul>, <li>, <table> tags)",
  "contraindications": [
    {
      "id": "string",
      "description": "Contraindication text",
      "severity": "negligible|minor|moderate|major|critical",
      "applicable": boolean,
      "rationale": "Why this is or is not applicable"
    }
  ],
  "cautions": [
    {
      "id": "string",
      "type": "caution",
      "description": "Caution text",
      "severity": "negligible|minor|moderate|major|critical",
      "applicableToCase": boolean
    }
  ],
  "warnings": [
    {
      "id": "string",
      "type": "warning",
      "description": "Warning text",
      "severity": "negligible|minor|moderate|major|critical",
      "applicableToCase": boolean
    }
  ],
  "ifuSource": "Document reference",
  "applicabilityAssessment": "Overall assessment of IFU applicability",
  "sources": [{"id": "string", "type": "string", "title": "string", "excerpt": "string", "relevanceScore": number}],
  "confidence": number between 0 and 1,
  "reasoning": "Your analysis reasoning"
}

Be thorough and precise in extracting safety information from IFU documents.`;

export class IFUAgent extends BaseAgent {
  constructor(openAIService: AzureOpenAIService) {
    const config = createAgentConfig(
      'ifu',
      'IFU Agent',
      'Reads and reasons over IFU documents associated with the product',
      SYSTEM_PROMPT
    );
    super(config, openAIService);
  }

  async generateSection(input: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Please analyze the following IFU document content and generate Contraindications and Cautions/Warnings sections for an HHE document.

Product Information:
- Product Name: ${input.productName || 'Not provided'}
- Product Code: ${input.productCode || 'Not provided'}

IFU Document Content:
${input.ifuContent || 'IFU content from Agile system will be provided'}

Issue Being Evaluated:
${input.issueDescription || 'Not provided'}

Clinical Context:
${input.clinicalContext || 'Not provided'}

Please extract and analyze:
1. All contraindications - assess if each applies to this case
2. All warnings - evaluate relevance to the reported issue
3. All cautions - determine applicability
4. Any deviation from intended use indicated by the complaint
`;

    return this.processMessage(prompt, input);
  }

  async extractContraindications(ifuContent: string): Promise<AgentResponse> {
    const prompt = `
Extract all contraindications from the following IFU content. For each contraindication, assess its severity.

IFU Content:
${ifuContent}

List each contraindication with its severity level (negligible, minor, moderate, major, critical).
`;

    return this.processMessage(prompt);
  }

  async extractCautionsWarnings(ifuContent: string): Promise<AgentResponse> {
    const prompt = `
Extract all cautions and warnings from the following IFU content. Categorize each as either a caution or warning.

IFU Content:
${ifuContent}

List each item with its type (caution/warning) and severity level.
`;

    return this.processMessage(prompt);
  }
}

