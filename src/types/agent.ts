// Agent Types for Microsoft Agent Framework

export interface AgentConfig {
  id: string;
  name: string;
  type: AgentType;
  description: string;
  systemPrompt: string;
  modelConfig: ModelConfig;
  tools: AgentTool[];
  dataSources: string[];
  isActive: boolean;
}

export type AgentType =
  | 'issue_description'
  | 'clinical_context'
  | 'clinical_text'
  | 'zava_perspective'
  | 'zava_data'
  | 'ifu'
  | 'direct_consequence'
  | 'relevance_filtering'
  | 'orchestrator';

export interface ModelConfig {
  provider: 'azure_openai';
  deploymentName: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  frequencyPenalty: number;
  presencePenalty: number;
}

export interface AgentTool {
  name: string;
  description: string;
  parameters: ToolParameter[];
  handler: string;
}

export interface ToolParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description: string;
  required: boolean;
  enum?: string[];
  default?: unknown;
}

export interface AgentMessage {
  id: string;
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  agentId: string;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

export interface AgentTask {
  id: string;
  type: AgentTaskType;
  status: AgentTaskStatus;
  input: Record<string, unknown>;
  output?: Record<string, unknown>;
  agentId: string;
  parentTaskId?: string;
  childTaskIds: string[];
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
}

export type AgentTaskType =
  | 'generate_section'
  | 'review_content'
  | 'retrieve_data'
  | 'analyze_risk'
  | 'validate_compliance'
  | 'filter_relevance'
  | 'aggregate_findings';

export type AgentTaskStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface AgentExecution {
  id: string;
  documentId: string;
  startedAt: Date;
  completedAt?: Date;
  status: AgentTaskStatus;
  tasks: AgentTask[];
  totalTokensUsed: number;
  progress: number;
  currentStep: string;
  logs: AgentLog[];
}

export interface AgentLog {
  timestamp: Date;
  level: 'info' | 'warning' | 'error' | 'debug';
  agentId: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface OrchestratorPlan {
  id: string;
  documentId: string;
  steps: OrchestratorStep[];
  currentStepIndex: number;
  status: AgentTaskStatus;
}

export interface OrchestratorStep {
  id: string;
  order: number;
  agentType: AgentType;
  section: string;
  dependencies: string[];
  status: AgentTaskStatus;
  retryCount: number;
  maxRetries: number;
}

export interface AgentResponse {
  success: boolean;
  content: string;
  sources: AgentSource[];
  confidence: number;
  reasoning: string;
  suggestions?: string[];
}

export interface AgentSource {
  id: string;
  type: string;
  title: string;
  excerpt: string;
  relevanceScore: number;
  url?: string;
}

export interface RAGQuery {
  query: string;
  dataSources: string[];
  filters?: Record<string, unknown>;
  topK: number;
  minRelevanceScore: number;
}

export interface RAGResult {
  id: string;
  source: string;
  content: string;
  metadata: Record<string, unknown>;
  relevanceScore: number;
  chunkIndex: number;
}
