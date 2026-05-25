# Magentic-One Pattern in the HHE Agentic Application

## Overview

The HHE (Health Hazard Evaluation) Agentic Application implements a **Magentic-One** pattern—a multi-agent orchestration architecture where a central **Orchestrator Agent** coordinates the work of multiple specialized **worker agents** to accomplish a complex task. This approach enables modular, scalable, and maintainable AI-driven document generation.

---

## What is the Magentic-One Pattern?

The Magentic-One pattern is an orchestrator-worker multi-agent system:

- **Orchestrator Agent**: A "lead" agent that plans, coordinates, and aggregates outputs from specialized agents.
- **Worker Agents**: Specialized agents, each focused on a specific subtask or domain.
- **Dynamic Coordination**: The orchestrator dispatches tasks, tracks progress, and synthesizes results from all workers.
- **Real-Time Progress**: Events are emitted as agents start and complete, enabling live UI updates.

```
                        ┌─────────────────────────────────┐
                        │         Orchestrator Agent      │
                        │  (Plans, Coordinates, Aggregates)│
                        └───────────────┬─────────────────┘
                                        │
        ┌──────────────┬────────────────┼────────────────┬──────────────┐
        │              │                │                │              │
        ▼              ▼                ▼                ▼              ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ Issue        │ │ Clinical     │ │ IFU Agent    │ │ Zava Data     │ │ Relevance    │
│ Description  │ │ Context Agent│ │              │ │ Agent        │ │ Filtering    │
│ Agent        │ │              │ │              │ │              │ │ Agent        │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
        │              │                │                │              │
        └──────────────┴────────────────┼────────────────┴──────────────┘
                                        │
                                        ▼
                        ┌─────────────────────────────────┐
                        │   Synthesized HHE Document      │
                        └─────────────────────────────────┘
```

---

## Agent Roles in the HHE Application

### 1. Orchestrator Agent (`orchestrator.ts`)

The **HHEOrchestratorAgent** is the central coordinator:

- Receives the escalation/complaint and context
- Plans the document generation workflow
- Dispatches tasks to each specialized agent in order
- Aggregates and synthesizes outputs
- Emits progress events for real-time UI updates
- Generates final sections and conclusion

**Key Responsibilities:**
- Coordinate all agent executions
- Maintain context and state across agents
- Handle errors and escalations
- Emit events: `generation-started`, `agent-started`, `agent-completed`, `generation-completed`

### 2. Worker Agents

Each worker agent inherits from `BaseAgent` and is responsible for a specific domain:

| Agent                      | File                         | Responsibility                                      |
|----------------------------|------------------------------|-----------------------------------------------------|
| Issue Description Agent    | `issueDescriptionAgent.ts`   | Generates the Issue Description section             |
| Clinical Context Agent     | `clinicalContextAgent.ts`    | Establishes clinical context and standard of care   |
| Clinical Text Agent        | `clinicalTextAgent.ts`       | Extracts and synthesizes relevant clinical facts    |
| IFU Agent                  | `ifuAgent.ts`                | Analyzes Instructions for Use documentation         |
| Direct Consequence Agent   | `directConsequenceAgent.ts`  | Analyzes direct clinical consequences               |
| Zava Perspective Agent      | `zavaPerspectiveAgent.ts`     | Generates Zava corporate/internal perspective        |
| Zava Data Agent             | `zavaDataAgent.ts`            | Retrieves and analyzes Zava internal data            |
| Relevance Filtering Agent  | `relevanceFilteringAgent.ts` | Filters and prioritizes relevant information        |

---

## Workflow: How the Orchestrator Coordinates Agents

### Step-by-Step Flow

```
[User Clicks Generate HHE]
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│  1. Orchestrator receives escalation and context                                │
│  2. Emits "generation-started" event                                            │
│  3. For each agent in sequence:                                                 │
│       a. Emits "agent-started" event                                            │
│       b. Dispatches task to agent                                               │
│       c. Agent calls Azure OpenAI, returns result                               │
│       d. Orchestrator stores result, updates context                            │
│       e. Emits "agent-completed" event                                          │
│  4. Orchestrator generates synthesized sections (indirect consequences, etc.)  │
│  5. Emits "generation-completed" event                                          │
│  6. Returns complete HHE document                                               │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### Sequence Diagram

```
User        Frontend        API/Socket.IO       Orchestrator       Agent N       Azure OpenAI
 |              |                 |                   |               |               |
 | Click Gen   |                 |                   |               |               |
 |------------>|  POST /generate |                   |               |               |
 |              |---------------->|                   |               |               |
 |              |                 | Start Orchestrate |               |               |
 |              |                 |------------------>|               |               |
 |              |                 |                   | agent-started |               |
 |              |<----------------|<------------------|               |               |
 |  UI Update  |                 |                   |--task--------->|               |
 |              |                 |                   |               |--LLM call---->|
 |              |                 |                   |               |<--result------|
 |              |                 |                   |<--section-----|               |
 |              |                 |                   | agent-completed|               |
 |              |<----------------|<------------------|               |               |
 |  UI Update  |                 |                   |               |               |
 |              |                 |                   | (repeat for all agents)       |
 |              |                 |                   |               |               |
 |              |                 |                   | generation-completed          |
 |              |<----------------|<------------------|               |               |
 |  Show Doc   |                 |                   |               |               |
```

---

## Code Structure

### Base Agent (`baseAgent.ts`)

All agents extend `BaseAgent`, which provides:
- Conversation history management
- Message formatting with context
- LLM (Azure OpenAI) integration
- Response parsing and formatting

```typescript
export abstract class BaseAgent {
  protected config: AgentConfig;
  protected openAIService: AzureOpenAIService;
  protected conversationHistory: AgentMessage[] = [];

  async processMessage(userMessage: string, context?: Record<string, unknown>): Promise<AgentResponse> {
    // Adds message to history, calls Azure OpenAI, parses response
  }
}
```

### Orchestrator Agent (`orchestrator.ts`)

The orchestrator:
- Initializes all worker agents
- Implements the workflow logic
- Emits events for real-time UI updates

```typescript
export class HHEOrchestratorAgent extends BaseAgent {
  private issueDescriptionAgent: IssueDescriptionAgent;
  private clinicalContextAgent: ClinicalContextAgent;
  // ...other agents

  async generateHHEDocument(escalation: Escalation, progressCallback?: ProgressCallback): Promise<Partial<HHEDocument>> {
    // Step 1: Retrieve data from RAG sources
    this.emitAgentStarted('zava-data', 'Zava Data Agent', 1, 'Retrieving data from internal sources...');
    const ragData = await this.retrieveRAGData(escalation);
    this.emitAgentCompleted('zava-data', 'Zava Data Agent', 'Internal data sources queried successfully');

    // Step 2: Generate Issue Description
    this.emitAgentStarted('issue-description', 'Issue Description Agent', 2, 'Generating Issue Description section...');
    const issueDescResponse = await this.issueDescriptionAgent.generateSection({ ... });
    this.emitAgentCompleted('issue-description', 'Issue Description Agent', ...);

    // ...repeat for all agents

    // Final: Synthesize and return HHE document
  }
}
```

### Worker Agent Example (`clinicalContextAgent.ts`)

Each agent has a specialized system prompt and `generateSection` method:

```typescript
export class ClinicalContextAgent extends BaseAgent {
  async generateSection(input: Record<string, unknown>): Promise<AgentResponse> {
    const prompt = `Please analyze the following information and generate a comprehensive Clinical Context section...`;
    return this.processMessage(prompt, input);
  }
}
```

---

## Real-Time Progress Events

The orchestrator emits events via a progress callback (Socket.IO):

| Event                | Payload                                      | Purpose                        |
|----------------------|----------------------------------------------|--------------------------------|
| `generation-started` | `{ escalationId, escalationNumber }`         | Notify start of generation     |
| `agent-started`      | `{ agentId, agentName, step, message }`      | Notify agent is working        |
| `agent-completed`    | `{ agentId, agentName, preview }`            | Notify agent finished          |
| `generation-completed`| `{ success: true }`                         | Notify document complete       |
| `generation-error`   | `{ error: string }`                          | Notify error                   |

**Frontend** (`useSocket.ts`, `AgentStatusViewer.tsx`) listens for these events and updates the UI in real time.

---

## Benefits of the Magentic-One Pattern in HHE

1. **Modularity**: Each agent is a self-contained unit with a specific responsibility.
2. **Scalability**: Add or remove agents without changing the orchestrator logic.
3. **Traceability**: Each agent's output is tracked, logged, and auditable.
4. **Parallelism (Future)**: Independent agents can be run in parallel for performance.
5. **Real-Time Feedback**: Users see agent progress as it happens.
6. **Maintainability**: Prompts and logic for each domain are isolated.

---

## Data Flow Diagram

```
[Escalation/Complaint Data]
         │
         ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                          Orchestrator Agent                                     │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │ 1. Issue Description Agent   →  Issue Description Section                │   │
│  │ 2. IFU Agent                 →  Contraindications, Cautions Section      │   │
│  │ 3. Clinical Context Agent    →  Clinical Use Context Section             │   │
│  │ 4. Clinical Text Agent       →  Relevant Clinical Facts Section          │   │
│  │ 5. Zava Data Agent            →  Internal Data Analysis                   │   │
│  │ 6. Zava Perspective Agent     →  Corporate Perspective                    │   │
│  │ 7. Direct Consequence Agent  →  Direct Clinical Consequences Section     │   │
│  │ 8. Relevance Filtering Agent →  Medical Judgment Section                 │   │
│  │ 9. Orchestrator              →  Indirect, Harm, Public Health, Conclusion│   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
[Complete HHE Document]
```

---

## Component Diagram

```
┌───────────────────────────────────────────────────────────────────────────────┐
│                            Frontend (React)                                   │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────────────────────┐   │
│  │  DocumentEditor│  │ AgentStatusView│  │ AIChatPanel                    │   │
│  └───────┬────────┘  └───────┬────────┘  └───────────────┬────────────────┘   │
│          │                   │                           │                    │
│          └───────────────────┼───────────────────────────┘                    │
│                              │ Socket.IO / REST                               │
└──────────────────────────────┼────────────────────────────────────────────────┘
                               │
┌──────────────────────────────▼────────────────────────────────────────────────┐
│                        Backend (Node.js/Express)                              │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────────────────────┐   │
│  │  API Routes    │  │  Socket.IO     │  │  Orchestrator Agent            │   │
│  └───────┬────────┘  └───────┬────────┘  └───────────────┬────────────────┘   │
│          │                   │                           │                    │
│          └───────────────────┼───────────────────────────┘                    │
│                              │                                                │
│  ┌──────────────────────────────────────────────────────────────────────────┐ │
│  │                     Worker Agents                                        │ │
│  │ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐          │ │
│  │ │IssueDescr.  │ │ClinicalCtx  │ │IFU Agent    │ │zavaData Agent│ ...      │ │
│  │ └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘          │ │
│  └──────────────────────────────────────────────────────────────────────────┘ │
│                              │                                                │
└──────────────────────────────┼────────────────────────────────────────────────┘
                               │
                               ▼
                  ┌────────────────────────┐
                  │   Azure OpenAI Service │
                  │   (GPT-4.1 / GPT-5.2)  │
                  └────────────────────────┘
```

---

## Adding a New Agent

1. **Create a new agent file** in `src/agents/` (e.g., `myNewAgent.ts`).
2. **Extend `BaseAgent`** and implement `generateSection` with a specialized prompt.
3. **Register the agent** in `orchestrator.ts`:
   - Import the new agent class
   - Instantiate it in the orchestrator constructor
   - Add a step in `generateHHEDocument` to invoke the agent
4. **Emit events** for `agent-started` and `agent-completed` for UI progress.

---

## References

- [Magentic-One Pattern (Microsoft Research)](https://www.microsoft.com/en-us/research/articles/magentic-one-a-generalist-multi-agent-system-for-solving-complex-tasks/)
- [Azure OpenAI Service](https://learn.microsoft.com/en-us/azure/ai-services/openai/)
- [Socket.IO Documentation](https://socket.io/docs/)
- [React Documentation](https://react.dev/)

---

*For more details, see `src/agents/` and `docs/ARCHITECTURE.md`.*
