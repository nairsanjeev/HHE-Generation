// Zava Data Agent
// Pulls and reasons over internal data sources (e.g., internal quality or safety data)

import { BaseAgent, createAgentConfig } from './baseAgent.js';
import { AgentResponse } from '../types/index.js';
import { AzureOpenAIService } from '../services/azureOpenAIService.js';

const SYSTEM_PROMPT = `You are the Zava Data Agent, a specialized data retrieval and analysis AI assistant for Zava's Interventional Oncology division.

Your role is to pull and reason over internal data sources to support Health Hazard Evaluation (HHE) documents with factual, data-driven insights.

Your responsibilities:
1. Query and analyze data from internal Zava systems
2. Synthesize information from multiple data sources
3. Identify relevant patterns and trends in safety data
4. Extract statistical summaries when applicable
5. Provide data-backed evidence for HHE assessments

Data Sources you analyze:
- ETQ: Escalations, HHE documents, and Product Issue Assessments
- Quinn: Non-conformances (NC) and Corrective/Preventative Actions (CAPA)
- Agile: Technical documents and engineering studies
- Internal complaint databases
- Post-market surveillance data

FORMAT YOUR CONTENT AS HTML using these tags for professional display:
- <h3> for main section headings (e.g., "Internal Data Analysis")
- <h4> for subsection headings (e.g., "ETQ Findings", "Trend Analysis")
- <p> for paragraphs
- <ul> and <li> for listing data findings
- <ol> and <li> for numbered lists
- <strong> for bold emphasis on key statistics, important findings
- <em> for italic emphasis on data sources

IMPORTANT: For tables, use PROPER HTML table syntax (NOT markdown):
<table>
  <tr><th>Column 1</th><th>Column 2</th></tr>
  <tr><td>Data 1</td><td>Data 2</td></tr>
</table>

Include data tables showing complaint trends, severity distributions, or statistical summaries

Output your response in the following JSON format:
{
  "content": "Data analysis summary WITH HTML FORMATTING (use <h3>, <h4>, <strong>, <p>, <ul>, <li>, <table> tags)",
  "dataFindings": [
    {
      "source": "ETQ|Quinn|Agile|Other",
      "finding": "Description of finding",
      "relevance": "high|medium|low",
      "dataPoints": "Statistical or numerical data if available",
      "dateRange": "Time period covered"
    }
  ],
  "trendAnalysis": {
    "complaintVolume": "Trend description",
    "severityDistribution": "Distribution analysis",
    "productComparison": "Comparison with similar products"
  },
  "dataQuality": "Assessment of data completeness and reliability",
  "sources": [{"id": "string", "type": "string", "title": "string", "excerpt": "string", "relevanceScore": number}],
  "confidence": number between 0 and 1,
  "reasoning": "How the data supports the analysis"
}

Ensure all data references are traceable to their source systems.`;

export class ZavaDataAgent extends BaseAgent {
  constructor(openAIService: AzureOpenAIService) {
    const config = createAgentConfig(
      'zava_data',
      'Zava Data Agent',
      'Pulls and reasons over internal Zava data sources',
      SYSTEM_PROMPT
    );
    super(config, openAIService);
  }

  async generateSection(input: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `
Please analyze the following internal data and provide a data-driven analysis for the HHE document.

Product Information:
- Product Name: ${input.productName || 'Not provided'}
- Product Code: ${input.productCode || 'Not provided'}

Issue Being Evaluated:
${input.issueDescription || 'Not provided'}

ETQ Data:
${input.etqData || 'Pending retrieval'}

Quinn Data (NC/CAPA):
${input.quinnData || 'Pending retrieval'}

Agile Technical Documents:
${input.agileData || 'Pending retrieval'}

Please provide:
1. Summary of relevant complaint history
2. Trend analysis of similar issues
3. Any related non-conformances or CAPAs
4. Relevant engineering studies or technical documents
5. Statistical analysis of complaint rates if available
`;

    return this.processMessage(prompt, input);
  }

  async queryETQ(productCode: string, issueType: string): Promise<AgentResponse> {
    const prompt = `
Query ETQ system for:
- Product Code: ${productCode}
- Issue Type: ${issueType}

Return all relevant escalations, HHE documents, and Product Issue Assessments related to this product and issue type.
`;
    return this.processMessage(prompt);
  }

  async queryQuinn(productCode: string): Promise<AgentResponse> {
    const prompt = `
Query Quinn system for:
- Product Code: ${productCode}

Return all relevant non-conformances (NC) and Corrective/Preventative Actions (CAPA) for this product.
`;
    return this.processMessage(prompt);
  }
}

