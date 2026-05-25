// Azure OpenAI Service
import { ModelConfig } from '../types/index.js';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
}

interface ChatResponse {
  content: string;
  finishReason: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

// Available models configuration
export interface AvailableModel {
  id: string;
  name: string;
  deploymentName: string;
  description: string;
  maxTokens: number;
  costPerMillion: number; // Approximate cost per million tokens
  recommended?: boolean;
  available?: boolean; // Whether the deployment exists
  endpoint?: string; // Custom endpoint for this model (if different from default)
  apiKey?: string; // Custom API key for this model (if different from default)
  useMaxCompletionTokens?: boolean; // Use max_completion_tokens instead of max_tokens (GPT-5.2+)
}

// Helper function to get env vars at runtime
function getEnvVar(key: string, defaultValue: string = ''): string {
  return process.env[key] || defaultValue;
}

export const AVAILABLE_MODELS: AvailableModel[] = [
  {
    id: 'gpt-5.2',
    name: 'GPT-5.2',
    deploymentName: 'gpt-5.2',
    description: 'Latest and most advanced model with superior reasoning capabilities',
    maxTokens: 256000,
    costPerMillion: 50,
    recommended: true,
    available: true,
    useMaxCompletionTokens: true, // GPT-5.2 uses max_completion_tokens
  },
  {
    id: 'gpt-4.1',
    name: 'GPT-4.1',
    deploymentName: 'gpt-4.1',
    description: 'Highly capable model, excellent for complex medical analysis',
    maxTokens: 128000,
    costPerMillion: 30,
    available: true,
  },
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    deploymentName: 'gpt-4o',
    description: 'Fast and capable, good balance of speed and quality',
    maxTokens: 128000,
    costPerMillion: 15,
    available: false, // Mark as unavailable - not configured in .env
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini',
    deploymentName: 'gpt-4o-mini',
    description: 'Fastest and most cost-effective, good for simple tasks',
    maxTokens: 128000,
    costPerMillion: 0.6,
    available: false, // Mark as unavailable - not configured in .env
  },
];

// Model settings store (persisted to file)
interface ModelSettings {
  selectedModel: string;
  fallbackModel: string;
  enableFallback: boolean;
}

let currentModelSettings: ModelSettings = {
  selectedModel: 'gpt-5.2',
  fallbackModel: 'gpt-4.1',
  enableFallback: true,
};

export function getModelSettings(): ModelSettings {
  return { ...currentModelSettings };
}

export function setModelSettings(settings: Partial<ModelSettings>): void {
  currentModelSettings = { ...currentModelSettings, ...settings };
}

export function getSelectedModel(): AvailableModel {
  return AVAILABLE_MODELS.find(m => m.id === currentModelSettings.selectedModel) || AVAILABLE_MODELS[0];
}

export class AzureOpenAIService {
  private endpoint: string;
  private apiKey: string;
  private apiVersion: string;
  private defaultDeployment: string;

  constructor() {
    // Ensure endpoint ends with /
    let endpoint = process.env.AZURE_OPENAI_ENDPOINT || '';
    if (endpoint && !endpoint.endsWith('/')) {
      endpoint = endpoint + '/';
    }
    this.endpoint = endpoint;
    this.apiKey = process.env.AZURE_OPENAI_API_KEY || '';
    this.apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2024-02-15-preview';
    this.defaultDeployment = process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-4';
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getDeploymentForModel(modelId?: string): string {
    if (modelId) {
      const model = AVAILABLE_MODELS.find(m => m.id === modelId);
      if (model) return model.deploymentName;
    }
    return getSelectedModel().deploymentName;
  }

  // Get endpoint and API key for a specific model
  private getModelCredentials(modelId: string): { endpoint: string; apiKey: string; useMaxCompletionTokens: boolean } {
    const model = AVAILABLE_MODELS.find(m => m.id === modelId);
    
    // Model-specific credentials from environment variables
    if (modelId === 'gpt-5.2') {
      let endpoint = getEnvVar('GPT52_ENDPOINT', this.endpoint);
      if (endpoint && !endpoint.endsWith('/')) {
        endpoint = endpoint + '/';
      }
      return { 
        endpoint, 
        apiKey: getEnvVar('GPT52_API_KEY', this.apiKey),
        useMaxCompletionTokens: true // GPT-5.2 requires max_completion_tokens
      };
    }
    
    if (modelId === 'gpt-4.1') {
      let endpoint = getEnvVar('GPT41_ENDPOINT', this.endpoint);
      if (endpoint && !endpoint.endsWith('/')) {
        endpoint = endpoint + '/';
      }
      return { 
        endpoint, 
        apiKey: getEnvVar('GPT41_API_KEY', this.apiKey),
        useMaxCompletionTokens: false
      };
    }
    
    // Fall back to default credentials
    return { 
      endpoint: this.endpoint, 
      apiKey: this.apiKey,
      useMaxCompletionTokens: model?.useMaxCompletionTokens || false
    };
  }

  async chat(
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
    retryCount = 0,
    useFallback = false
  ): Promise<ChatResponse> {
    const maxRetries = 5;
    const settings = getModelSettings();
    
    // Determine which model to use
    let modelId: string;
    let deployment: string;
    
    if (useFallback && settings.enableFallback) {
      // Find an available fallback model
      const fallbackModel = AVAILABLE_MODELS.find(m => m.id === settings.fallbackModel && m.available !== false);
      if (!fallbackModel) {
        // Try to find any other available model as fallback
        const anyAvailable = AVAILABLE_MODELS.find(m => m.available !== false && m.id !== settings.selectedModel);
        if (anyAvailable) {
          modelId = anyAvailable.id;
          deployment = anyAvailable.deploymentName;
        } else {
          modelId = settings.selectedModel;
          deployment = this.getDeploymentForModel();
        }
        console.log(`[FALLBACK] Configured fallback not available, using: ${deployment}`);
      } else {
        modelId = fallbackModel.id;
        deployment = fallbackModel.deploymentName;
        console.log(`[FALLBACK] Using fallback model: ${deployment}`);
      }
    } else {
      modelId = settings.selectedModel;
      deployment = config?.deploymentName || this.getDeploymentForModel();
    }
    
    // Get the correct endpoint and API key for this model
    const credentials = this.getModelCredentials(modelId);
    const url = `${credentials.endpoint}openai/deployments/${deployment}/chat/completions?api-version=${this.apiVersion}`;

    console.log(`[API] Calling model: ${modelId} (deployment: ${deployment})`);

    // Build request body - use max_completion_tokens for newer models (GPT-5.2+)
    const requestBody: Record<string, unknown> = {
      messages,
      temperature: config?.temperature ?? 0.3,
      top_p: config?.topP ?? 0.95,
      frequency_penalty: config?.frequencyPenalty ?? 0,
      presence_penalty: config?.presencePenalty ?? 0,
    };
    
    // Use the appropriate token limit parameter based on model
    if (credentials.useMaxCompletionTokens) {
      requestBody.max_completion_tokens = config?.maxTokens ?? 4000;
    } else {
      requestBody.max_tokens = config?.maxTokens ?? 4000;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': credentials.apiKey,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.text();
      
      // Handle deployment not found (404) - mark model as unavailable and retry with different model
      if (response.status === 404 && error.includes('DeploymentNotFound')) {
        console.log(`[ERROR] Deployment '${deployment}' not found. Marking as unavailable.`);
        // Mark this model as unavailable
        const model = AVAILABLE_MODELS.find(m => m.deploymentName === deployment);
        if (model) {
          model.available = false;
        }
        
        // If we were using fallback, try to find another available model
        if (useFallback) {
          const otherModel = AVAILABLE_MODELS.find(m => m.available !== false && m.deploymentName !== deployment);
          if (otherModel) {
            console.log(`[RETRY] Trying alternate model: ${otherModel.deploymentName}`);
            return this.chat(messages, { ...config, deploymentName: otherModel.deploymentName }, 0, false);
          }
        }
        
        // If primary model failed, try fallback
        if (!useFallback && settings.enableFallback) {
          console.log(`[RETRY] Primary deployment not found, trying fallback...`);
          return this.chat(messages, config, 0, true);
        }
        
        throw new Error(`No available Azure OpenAI deployments found. Please check your Azure OpenAI resource configuration.`);
      }
      
      // Handle rate limiting - try fallback model first if enabled
      if (response.status === 429) {
        const settings = getModelSettings();
        
        // If we haven't tried fallback yet and it's enabled, try fallback immediately
        if (!useFallback && settings.enableFallback && retryCount === 0) {
          console.log(`[RATE LIMIT] Primary model rate limited. Switching to fallback model...`);
          return this.chat(messages, config, 0, true);
        }
        
        // Otherwise retry with exponential backoff
        if (retryCount < maxRetries) {
          const retryAfterMatch = error.match(/retry after (\d+) seconds/i);
          const retryAfterSeconds = retryAfterMatch ? parseInt(retryAfterMatch[1]) : Math.pow(2, retryCount + 1) * 5;
          console.log(`[RATE LIMIT] Waiting ${retryAfterSeconds} seconds before retry ${retryCount + 1}/${maxRetries}...`);
          await this.sleep(retryAfterSeconds * 1000);
          return this.chat(messages, config, retryCount + 1, useFallback);
        }
      }
      
      throw new Error(`Azure OpenAI API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    
    return {
      content: data.choices[0]?.message?.content || '',
      finishReason: data.choices[0]?.finish_reason || 'stop',
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0,
      },
    };
  }

  async embed(text: string, deploymentName?: string): Promise<number[]> {
    const deployment = deploymentName || 'text-embedding-ada-002';
    const url = `${this.endpoint}openai/deployments/${deployment}/embeddings?api-version=${this.apiVersion}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': this.apiKey,
      },
      body: JSON.stringify({
        input: text,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Azure OpenAI Embedding API error: ${response.status} - ${error}`);
    }

    const data = await response.json();
    return data.data[0]?.embedding || [];
  }

  async streamChat(
    messages: ChatMessage[],
    config?: Partial<ModelConfig>,
    onChunk?: (chunk: string) => void
  ): Promise<ChatResponse> {
    const deployment = config?.deploymentName || this.defaultDeployment;
    const url = `${this.endpoint}openai/deployments/${deployment}/chat/completions?api-version=${this.apiVersion}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': this.apiKey,
      },
      body: JSON.stringify({
        messages,
        temperature: config?.temperature ?? 0.3,
        max_tokens: config?.maxTokens ?? 4000,
        stream: true,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Azure OpenAI API error: ${response.status} - ${error}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    let fullContent = '';

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter(line => line.startsWith('data: '));

        for (const line of lines) {
          const data = line.replace('data: ', '');
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices[0]?.delta?.content || '';
            fullContent += content;
            if (onChunk) onChunk(content);
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }

    return {
      content: fullContent,
      finishReason: 'stop',
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    };
  }
}

// Singleton instance
let openAIServiceInstance: AzureOpenAIService | null = null;

export function getAzureOpenAIService(): AzureOpenAIService {
  if (!openAIServiceInstance) {
    openAIServiceInstance = new AzureOpenAIService();
  }
  return openAIServiceInstance;
}

