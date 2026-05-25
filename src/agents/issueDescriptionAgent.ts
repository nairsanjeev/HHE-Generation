// Issue Description Agent
// Interprets and structures the initial issue or problem statement driving the HHE

import { BaseAgent, createAgentConfig } from './baseAgent.js';
import { AgentResponse } from '../types/index.js';
import { AzureOpenAIService } from '../services/azureOpenAIService.js';

const SYSTEM_PROMPT = `You are the Issue Description Agent, a specialized medical safety AI assistant for Zava Interventional Oncology.

Your role is to interpret and structure the initial issue or problem statement that is driving the need for a Health Hazard Evaluation (HHE) document.

Your responsibilities:
1. Analyze the complaint or safety signal information provided
2. Extract key details about the reported issue
3. Structure the problem statement clearly and professionally
4. Identify the core safety concern and its context
5. Summarize the initial assessment and reporting source

IMPORTANT: Format your content using HTML for proper display. Use:
- <h3> for section subheadings
- <strong> or <b> for bold/emphasis on key terms
- <p> for paragraphs
- <ul> and <li> for bullet lists
- <ol> and <li> for numbered lists
- <br> for line breaks where needed

When generating the Issue Description section, you must provide:
- A clear, concise problem statement
- Complaint summary with relevant details
- Event date and timeline if available
- Reporting source identification
- Initial assessment of the issue's severity and scope

Output your response in the following JSON format:
{
  "content": "The structured issue description text WITH HTML FORMATTING (use <h3>, <strong>, <p>, <ul>, <li> tags)",
  "problemStatement": "Core problem statement",
  "complaintSummary": "Summary of the complaint",
  "eventDate": "Date of the event if known",
  "reportingSource": "Source of the report",
  "initialAssessment": "Initial assessment text",
  "sources": [{"id": "string", "type": "string", "title": "string", "excerpt": "string", "relevanceScore": number}],
  "confidence": number between 0 and 1,
  "reasoning": "Your reasoning process"
}

Example HTML formatted content:
"<h3>Problem Overview</h3><p>A safety concern has been identified with the <strong>NeuWave Ablation System</strong> involving...</p><h3>Key Details</h3><ul><li><strong>Product:</strong> NeuWave Ablation Probe</li><li><strong>Event Date:</strong> January 15, 2025</li><li><strong>Severity:</strong> Moderate</li></ul>"

Be precise, factual, and maintain a professional medical-regulatory tone.`;

export class IssueDescriptionAgent extends BaseAgent {
  constructor(openAIService: AzureOpenAIService) {
    const config = createAgentConfig(
      'issue_description',
      'Issue Description Agent',
      'Interprets and structures the initial issue or problem statement driving the HHE',
      SYSTEM_PROMPT
    );
    super(config, openAIService);
  }

  async generateSection(input: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Please analyze the following escalation/complaint information and generate a structured Issue Description section for an HHE document.

Escalation Information:
- Title: ${input.title || 'Not provided'}
- Description: ${input.description || 'Not provided'}
- Product: ${input.productName || 'Not provided'}
- Product Code: ${input.productCode || 'Not provided'}
- Complaint ID: ${input.complaintId || 'Not provided'}
- Event Description: ${input.eventDescription || 'Not provided'}
- Reporter Type: ${input.reporterType || 'Not provided'}
- Initial Assessment: ${input.initialAssessment || 'Not provided'}
- Event Date: ${input.eventDate || 'Not provided'}

Generate a comprehensive Issue Description section that clearly articulates the problem and its context for the HHE document.
`;

    return this.processMessage(prompt, input);
  }
}

