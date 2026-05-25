// Express Server Entry Point
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { documentsRouter, setSocketIO } from './routes/documents.js';
import { escalationsRouter } from './routes/escalations.js';
import { usersRouter } from './routes/users.js';
import { workflowRouter } from './routes/workflow.js';
import { copilotRouter } from './routes/copilot.js';
import { settingsRouter } from './routes/settings.js';
import agentsRouter from './routes/agents.js';
import templatesRouter from './routes/templates.js';
import rlhfRouter from './routes/rlhf.js';
import { initializeSocketIO } from './socket.js';

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*', // Allow all origins for WebSocket connections
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
  // Increase timeouts for Azure Container Apps
  pingTimeout: 60000,
  pingInterval: 25000,
});

// Set Socket.IO instance for document routes
setSocketIO(io);

// Middleware
app.use(cors({
  origin: '*', // Allow all origins in production
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/documents', documentsRouter);
app.use('/api/escalations', escalationsRouter);
app.use('/api/users', usersRouter);
app.use('/api/workflow', workflowRouter);
app.use('/api/copilot', copilotRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/agents', agentsRouter);
app.use('/api/templates', templatesRouter);
app.use('/api/rlhf', rlhfRouter);

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  // Server is at dist/server/server/, client is at dist/client/
  const distPath = path.join(__dirname, '..', '..', 'client');
  
  // Serve static files from the Vite build
  app.use(express.static(distPath));
  
  // Serve public files (avatars, etc.)
  app.use('/avatars', express.static(path.join(__dirname, '..', '..', '..', 'public', 'avatars')));
  
  // Handle SPA routing - serve index.html for all non-API routes
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(distPath, 'index.html'));
    }
  });
}

// Initialize WebSocket
initializeSocketIO(io);

// Error handling
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server Error:', err);
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: err.message || 'An unexpected error occurred',
    },
  });
});

// Start server
const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 WebSocket server initialized`);
  console.log(`🏥 Zava HHE Agentic Application Ready`);
});

// Keep process alive and handle errors
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

export { app, io };
