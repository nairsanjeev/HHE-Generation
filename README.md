# HHE Document Generation System

## Zava Interventional Oncology - Medical Safety

A multi-agent AI-powered application for generating Health Hazard Evaluation (HHE) documents from safety escalations.

### Features

- **Multi-Agent AI System**: 8 specialized AI agents for generating comprehensive HHE documents
  - Issue Description Agent
  - Clinical Context Agent
  - IFU Agent
  - Direct Consequence Agent
  - Zava Perspective Agent
  - Zava Data Agent
  - Clinical Text Agent
  - Relevance Filtering Agent

- **Real-time Collaboration**: Multiple MSOs can work on the same document with live updates
- **CopilotKit Integration**: AI-assisted editing with inline suggestions and chat
- **Approval Workflow**: Built-in review and approval process
- **RAG Integration**: Pulls data from ETQ, OpenEvidence, Quinn, Agile, and Accuris

### Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS
- **Backend**: Express.js, Socket.IO
- **AI**: Azure OpenAI, CopilotKit, Microsoft Agent Framework patterns
- **State Management**: Zustand, TanStack React Query

### Getting Started

1. **Install Dependencies**
```bash
npm install
```

2. **Configure Environment**
```bash
cp .env.example .env
# Edit .env with your Azure OpenAI credentials
```

3. **Run Development Server**
```bash
npm run dev
```

4. **Run Backend Server**
```bash
npm run server
```

Or run both:
```bash
npm run dev:all
```

### Project Structure

```
src/
├── agents/           # AI Agent implementations
├── components/       # React components
│   └── Layout/       # Layout components
├── hooks/            # Custom React hooks
├── pages/            # Page components
├── server/           # Express backend
│   └── routes/       # API routes
├── services/         # External services (Azure OpenAI, RAG)
├── stores/           # Zustand state stores
└── types/            # TypeScript type definitions
```

### HHE Document Sections

1. Issue Description
2. Clinical Context
3. Relevant Clinical Facts
4. Contraindications, Cautions & Warnings
5. Direct Consequences
6. Indirect Consequences
7. Conclusion

### API Endpoints

- `GET /api/escalations` - List escalations
- `POST /api/documents/generate` - Generate HHE from escalation
- `GET /api/documents/:id` - Get document
- `PUT /api/documents/:id` - Update document
- `POST /api/workflow/approve/:id` - Approve document
- `POST /api/copilot/chat` - CopilotKit chat endpoint

### License

Internal use only - Zava
