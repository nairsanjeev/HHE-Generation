# HHE Agentic Application Architecture

## Overview
The HHE (Health Hazard Evaluation) Agentic Application is a modern, cloud-native system designed to orchestrate multiple specialized AI agents for collaborative document generation, approval workflows, and real-time user interaction. It leverages Azure Container Apps, Node.js/Express, Socket.IO, React, and Azure OpenAI services.

---

## 1. High-Level Architecture Diagram

```
+-------------------+        +-------------------+        +-------------------+
|                   |        |                   |        |                   |
|   User Browser    +<------>+   React Frontend  +<------>+   Socket.IO/REST  |
|                   |        |                   |        |   API Gateway     |
+-------------------+        +-------------------+        +-------------------+
                                                            |
                                                            v
                                                +---------------------------+
                                                |   Node.js/Express Server  |
                                                |   (Azure Container App)   |
                                                +---------------------------+
                                                            |
                                                            v
                                                +---------------------------+
                                                |   Orchestrator Agent      |
                                                +---------------------------+
                                                            |
                                                            v
+-------------------+   +-------------------+   +-------------------+   +-------------------+
|  Clinical Agent   |   |  IFU Agent        |   |  zava Data Agent   |   |  ...Other Agents  |
+-------------------+   +-------------------+   +-------------------+   +-------------------+
                                                            |
                                                            v
                                                +---------------------------+
                                                |   Azure OpenAI Service    |
                                                +---------------------------+
```

---

## 2. Component Breakdown

### Frontend (React)
- **Pages**: DocumentEditor, Dashboard, ApprovalQueue, etc.
- **Components**: AIChatPanel, AgentStatusViewer, FeedbackPanel, etc.
- **Hooks**: useSocket (real-time updates), useDocument, useAuth
- **Socket.IO Client**: Receives agent progress, updates UI in real time

### Backend (Node.js/Express)
- **API Routes**: `/api/documents`, `/api/agents`, `/api/templates`, etc.
- **Socket.IO Server**: Emits agent progress, handles collaboration
- **Orchestrator**: Coordinates agent execution, aggregates results
- **Agents**: Modular classes for each specialized task (clinical, IFU, zava data, etc.)
- **Azure OpenAI Service**: Handles LLM calls for agent reasoning
- **Persistence**: File-based demo data (JSON), can be extended to database

### Deployment
- **Azure Container Apps**: Hosts backend and frontend
- **Docker**: Containerizes the app for cloud deployment
- **CORS & WebSocket Config**: Allows all origins for production

---

## 3. Sequence Diagram: Document Generation

```
User         Frontend         API/Socket.IO         Orchestrator         Agents         Azure OpenAI
 |               |                  |                    |                |                |
 |  Clicks Gen   |----------------->|                    |                |                |
 |               |   POST /generate |                    |                |                |
 |               |----------------->|                    |                |                |
 |               |                  |  Start Orchestration|                |                |
 |               |                  |------------------->|                |                |
 |               |                  |                    |  For each agent|                |
 |               |                  |                    |--start-------->|                |
 |               |                  |                    |                |--call--------->|
 |               |                  |                    |                |<--result-------|
 |               |                  |                    |<--progress-----|                |
 |<--Socket evt--|<-----------------|                    |                |                |
 |  Update UI    |                  |                    |                |                |
```

---

## 4. Data Flow Diagram

```
[User] <-> [React Frontend] <-> [Socket.IO/REST API] <-> [Orchestrator] <-> [Agents] <-> [Azure OpenAI]
```

- **User** interacts with the UI to generate or approve documents.
- **Frontend** sends requests and listens for real-time updates.
- **API** receives requests, triggers orchestrator, emits events.
- **Orchestrator** coordinates agent execution, aggregates results.
- **Agents** perform specialized tasks, call Azure OpenAI as needed.
- **Azure OpenAI** provides LLM completions for agent reasoning.

---

## 5. Key Technologies

- **Frontend**: React, TypeScript, Tailwind CSS, Socket.IO-client
- **Backend**: Node.js, Express, Socket.IO, TypeScript
- **AI/LLM**: Azure OpenAI (GPT-4.1, GPT-5.2)
- **Deployment**: Docker, Azure Container Apps
- **Persistence**: JSON files (demo), extensible to DB

---

## 6. Security & Scalability

- **CORS**: Configured for all origins in production
- **WebSockets**: Timeouts and CORS set for Azure
- **Stateless Containers**: Scalable via Azure Container Apps
- **Authentication**: (Pluggable, currently demo mode)

---

## 7. Extensibility

- **Add new agents**: Implement new agent class in `src/agents/`, register in orchestrator
- **Swap LLMs**: Update Azure OpenAI config in `azureOpenAIService.ts`
- **Integrate DB**: Replace file-based persistence with database

---

## 8. Example: Agent Registration (Code Snippet)

```ts
// src/agents/orchestrator.ts
import { ClinicalAgent } from './clinicalAgent';
import { IFUAgent } from './ifuAgent';
// ...other imports

const agents = [
  new ClinicalAgent(),
  new IFUAgent(),
  // ...other agents
];

export function orchestrate(document, progressCallback) {
  for (const agent of agents) {
    progressCallback('agent-started', agent.name);
    agent.run(document);
    progressCallback('agent-completed', agent.name);
  }
}
```

---

## 9. References
- [Azure Container Apps Documentation](https://learn.microsoft.com/en-us/azure/container-apps/)
- [Socket.IO Documentation](https://socket.io/docs/)
- [Azure OpenAI Service](https://learn.microsoft.com/en-us/azure/ai-services/openai/)
- [React Documentation](https://react.dev/)

---

*For further details, see the codebase and README.md.*
