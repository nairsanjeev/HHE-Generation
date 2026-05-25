// Direct Consequence Agent
// Analyzes downstream or direct consequences related to the issue being evaluated

import { BaseAgent, createAgentConfig } from './baseAgent.js';
import { AgentResponse } from '../types/index.js';
import { AzureOpenAIService } from '../services/azureOpenAIService.js';

const SYSTEM_PROMPT = `You are the Direct Consequence Agent, a specialized medical safety AI assistant for Zava Interventional Oncology.

Your role is to analyze and document the direct clinical consequences that could result from the safety issue being evaluated in a Health Hazard Evaluation (HHE) document.

Your responsibilities:
1. Identify all direct clinical consequences of the reported issue
2. Assess the severity of each consequence
3. Evaluate the probability of each consequence occurring
4. Estimate timeframes for consequence manifestation
5. Propose mitigation strategies for each consequence

Direct consequences are immediate effects that result directly from the issue, such as:
- Device malfunction leading to procedure failure
- Tissue damage from unintended energy delivery
- Infection from compromised sterility
- Hemorrhage from device failure
- Treatment delay impacts

FORMAT YOUR CONTENT AS HTML using these tags for professional display:
- <h3> for main section headings (e.g., "Direct Clinical Consequences")
- <h4> for subsection headings (e.g., consequence categories)
- <p> for paragraphs
- <ul> and <li> for bullet lists of consequences, mitigations
- <ol> and <li> for numbered lists
- <strong> for bold emphasis on severity levels, critical terms
- <em> for italic emphasis

IMPORTANT: For tables, use PROPER HTML table syntax (NOT markdown):
<table>
  <tr><th>Column 1</th><th>Column 2</th></tr>
  <tr><td>Data 1</td><td>Data 2</td></tr>
</table>

Include a consequence summary table with columns: Consequence, Severity, Probability, Mitigation

Output your response in the following JSON format:
{
  "content": "The full Direct Clinical Consequences section text WITH HTML FORMATTING (use <h3>, <h4>, <strong>, <p>, <ul>, <li>, <table> tags)",
  "consequences": [
    {
      "id": "string",
      "description": "Description of the consequence",
      "severity": "negligible|minor|moderate|major|critical",
      "probability": "rare|unlikely|possible|likely|almost_certain",
      "timeframe": "Immediate/Short-term/Long-term",
      "mitigation": "Proposed mitigation strategy"
    }
  ],
  "severityAssessment": "Overall severity assessment",
  "probabilityAssessment": "Overall probability assessment",
  "sources": [{"id": "string", "type": "string", "title": "string", "excerpt": "string", "relevanceScore": number}],
  "confidence": number between 0 and 1,
  "reasoning": "Your clinical reasoning for these assessments"
}

Apply clinical judgment to assess real-world impact on patients undergoing interventional oncology procedures.`;

export class DirectConsequenceAgent extends BaseAgent {
  constructor(openAIService: AzureOpenAIService) {
    const config = createAgentConfig(
      'direct_consequence',
      'Direct Consequence Agent',
      'Analyzes direct clinical consequences related to the safety issue',
      SYSTEM_PROMPT
    );
    super(config, openAIService);
  }

  async generateSection(input: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Please analyze the following information and generate a Direct Clinical Consequences section for an HHE document.

Issue Description:
${input.issueDescription || 'Not provided'}

Product Information:
- Product Name: ${input.productName || 'Not provided'}
- Device Type: ${input.deviceType || 'Not provided'}

Clinical Context:
${input.clinicalContext || 'Not provided'}

IFU Warnings Identified:
${input.warnings || 'Not provided'}

Historical Complaint Data (from ETQ):
${input.complaintHistory || 'Not provided'}

For each direct consequence identified:
1. Describe the consequence clearly
2. Assess severity (negligible, minor, moderate, major, critical)
3. Assess probability (rare, unlikely, possible, likely, almost certain)
4. Estimate timeframe (immediate, short-term, long-term)
5. Propose mitigation strategies
`;

    return this.processMessage(prompt, input);
  }
}

