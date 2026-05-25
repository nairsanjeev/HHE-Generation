// Base Agent Class for Microsoft Agent Framework Integration
import { AgentConfig, AgentMessage, AgentResponse, AgentSource, ModelConfig } from '../types/index.js';
import { AzureOpenAIService } from '../services/azureOpenAIService.js';

export abstract class BaseAgent {
  protected config: AgentConfig;
  protected openAIService: AzureOpenAIService;
  protected conversationHistory: AgentMessage[] = [];

  constructor(config: AgentConfig, openAIService: AzureOpenAIService) {
    this.config = config;
    this.openAIService = openAIService;
    this.initializeSystemPrompt();
  }

  private initializeSystemPrompt(): void {
    this.conversationHistory.push({
      id: crypto.randomUUID(),
      role: 'system',
      content: this.config.systemPrompt,
      agentId: this.config.id,
      timestamp: new Date(),
    });
  }

  async processMessage(userMessage: string, context?: Record<string, unknown>): Promise<AgentResponse> {
    // Add user message to history
    this.conversationHistory.push({
      id: crypto.randomUUID(),
      role: 'user',
      content: this.formatMessageWithContext(userMessage, context),
      agentId: this.config.id,
      timestamp: new Date(),
    });

    // Get response from Azure OpenAI
    const response = await this.openAIService.chat(
      this.conversationHistory.map(m => ({ role: m.role, content: m.content })),
      this.config.modelConfig
    );

    // Add assistant response to history
    this.conversationHistory.push({
      id: crypto.randomUUID(),
      role: 'assistant',
      content: response.content,
      agentId: this.config.id,
      timestamp: new Date(),
    });

    return this.parseResponse(response.content);
  }

  protected formatMessageWithContext(message: string, context?: Record<string, unknown>): string {
    if (!context) return message;
    
    const contextString = Object.entries(context)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
      .join('\n');
    
    return `Context:\n${contextString}\n\nRequest: ${message}`;
  }

  // Convert markdown tables to HTML tables
  protected convertMarkdownTablesToHTML(content: string): string {
    // Match markdown tables: lines starting with | and containing |
    const lines = content.split('\n');
    let result: string[] = [];
    let inTable = false;
    let tableRows: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Check if this is a table row (starts and ends with |, or starts with |)
      if (line.startsWith('|') && line.includes('|')) {
        if (!inTable) {
          inTable = true;
          tableRows = [];
        }
        
        // Skip separator rows (|---|---|)
        if (!/^\|[\s\-:|]+\|$/.test(line)) {
          tableRows.push(line);
        }
      } else {
        // End of table
        if (inTable) {
          result.push(this.buildHTMLTable(tableRows));
          inTable = false;
          tableRows = [];
        }
        result.push(lines[i]);
      }
    }

    // Handle table at end of content
    if (inTable && tableRows.length > 0) {
      result.push(this.buildHTMLTable(tableRows));
    }

    return result.join('\n');
  }

  private buildHTMLTable(rows: string[]): string {
    if (rows.length === 0) return '';

    let html = '<table class="w-full border-collapse my-3">\n';
    
    rows.forEach((row, index) => {
      // Split by | and filter out empty strings
      const cells = row.split('|').filter(cell => cell.trim() !== '');
      const isHeader = index === 0;
      const tag = isHeader ? 'th' : 'td';
      const rowClass = isHeader ? 'bg-gray-100' : '';
      
      html += `  <tr class="${rowClass}">\n`;
      cells.forEach(cell => {
        const cellContent = cell.trim();
        html += `    <${tag} class="border border-gray-300 px-3 py-2 ${isHeader ? 'font-semibold text-left' : ''}">${cellContent}</${tag}>\n`;
      });
      html += '  </tr>\n';
    });

    html += '</table>';
    return html;
  }

  protected parseResponse(rawContent: string): AgentResponse {
    // Try to parse structured response, fall back to plain text
    try {
      const parsed = JSON.parse(rawContent);
      // Convert any markdown tables in the content to HTML
      const processedContent = this.convertMarkdownTablesToHTML(parsed.content || rawContent);
      return {
        success: true,
        content: processedContent,
        sources: parsed.sources || [],
        confidence: parsed.confidence || 0.8,
        reasoning: parsed.reasoning || '',
        suggestions: parsed.suggestions,
      };
    } catch {
      // Convert any markdown tables in the content to HTML
      const processedContent = this.convertMarkdownTablesToHTML(rawContent);
      return {
        success: true,
        content: processedContent,
        sources: [],
        confidence: 0.8,
        reasoning: '',
      };
    }
  }

  abstract generateSection(input: Record<string, unknown>): Promise<AgentResponse>;

  getId(): string {
    return this.config.id;
  }

  getName(): string {
    return this.config.name;
  }

  getType(): string {
    return this.config.type;
  }

  resetConversation(): void {
    this.conversationHistory = [];
    this.initializeSystemPrompt();
  }
}

// Agent Configuration Factory
export function createAgentConfig(
  type: string,
  name: string,
  description: string,
  systemPrompt: string
): AgentConfig {
  return {
    id: crypto.randomUUID(),
    name,
    type: type as AgentConfig['type'],
    description,
    systemPrompt,
    modelConfig: {
      provider: 'azure_openai',
      deploymentName: process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4',
      temperature: 0.3,
      maxTokens: 4000,
      topP: 0.95,
      frequencyPenalty: 0,
      presencePenalty: 0,
    },
    tools: [],
    dataSources: [],
    isActive: true,
  };
}

