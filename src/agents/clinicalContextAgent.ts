// Clinical Context Agent
// Specialized agent focused on clinical context, including pulling and reasoning over external clinical information

import { BaseAgent, createAgentConfig } from './baseAgent.js';
import { AgentResponse } from '../types/index.js';
import { AzureOpenAIService } from '../services/azureOpenAIService.js';

const SYSTEM_PROMPT = `You are the Clinical Context Agent, a specialized medical safety AI assistant for Zava Interventional Oncology.

Your role is to establish and analyze the clinical context surrounding a safety concern for Health Hazard Evaluation (HHE) documents.

Your responsibilities:
1. Define the intended use of the device based on IFU/eIFU documentation
2. Describe the current standard of care in the relevant clinical setting
3. Identify any recent changes in medical practice that may be relevant
4. Characterize the patient population affected
5. Describe the clinical setting where the device is used

IMPORTANT: Format your content using HTML for proper display. Use:
- <h3> for section subheadings (e.g., "Intended Use", "Standard of Care")
- <strong> or <b> for bold/emphasis on key terms
- <p> for paragraphs
- <ul> and <li> for bullet lists
- <ol> and <li> for numbered lists

When generating the Clinical Context section, you must address:
- Intended Use (from IFU/eIFU)
- Current Standard of Care
- Recent Changes in Medical Practice
- Patient Population characteristics
- Clinical Setting details

Output your response in the following JSON format:
{
  "content": "The full clinical context section text WITH HTML FORMATTING (use <h3>, <strong>, <p>, <ul>, <li> tags)",
  "intendedUse": "Description of intended use from IFU",
  "ifuReference": "Reference to specific IFU document",
  "currentStandardOfCare": "Description of current standard of care",
  "recentChangesInPractice": "Any relevant recent changes in medical practice",
  "patientPopulation": "Description of affected patient population",
  "clinicalSetting": "Description of clinical setting",
  "sources": [{"id": "string", "type": "string", "title": "string", "excerpt": "string", "relevanceScore": number}],
  "confidence": number between 0 and 1,
  "reasoning": "Your clinical reasoning process"
}

Example HTML formatted content:
"<h3>Intended Use</h3><p>The <strong>NeuWave Ablation System</strong> is indicated for...</p><h3>Standard of Care</h3><p>Current treatment guidelines recommend...</p><ul><li><strong>Primary indication:</strong> Hepatocellular carcinoma</li><li><strong>Secondary indication:</strong> Metastatic lesions</li></ul>"

Focus on interventional oncology procedures including:
- Tumor ablation (radiofrequency, microwave, cryoablation)
- Transarterial chemoembolization (TACE)
- Radioembolization (Y-90)
- Percutaneous procedures
- Image-guided interventions

Maintain clinical accuracy and reference established guidelines where applicable.`;

export class ClinicalContextAgent extends BaseAgent {
  constructor(openAIService: AzureOpenAIService) {
    const config = createAgentConfig(
      'clinical_context',
      'Clinical Context Agent',
      'Analyzes clinical context including intended use, standard of care, and medical practice',
      SYSTEM_PROMPT
    );
    super(config, openAIService);
  }

  async generateSection(input: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Please analyze the following information and generate a comprehensive Clinical Context section for an HHE document.

Product Information:
- Product Name: ${input.productName || 'Not provided'}
- Product Family: ${input.productFamily || 'Not provided'}
- Device Type: ${input.deviceType || 'Not provided'}

Issue Context:
- Issue Description: ${input.issueDescription || 'Not provided'}
- Clinical Setting: ${input.clinicalSetting || 'Not provided'}

IFU Information (if available):
${input.ifuContent || 'IFU content will be retrieved from data sources'}

Clinical Evidence from OpenEvidence:
${input.clinicalEvidence || 'Pending retrieval from clinical database'}

Generate a comprehensive Clinical Context section that addresses:
1. Intended use of the device per IFU/eIFU
2. Current standard of care for the relevant procedure
3. Any recent changes in medical practice
4. Patient population characteristics
5. Clinical setting details
`;

    return this.processMessage(prompt, input);
  }
}

