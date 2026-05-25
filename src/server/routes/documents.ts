// Documents API Routes
import { Router, Request, Response } from 'express';
import { HHEDocument, HHEStatus, Comment } from '../../types/index.js';
import { getHHEOrchestrator } from '../../agents/orchestrator.js';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';

const router = Router();

// File-based persistence
const DATA_DIR = path.join(process.cwd(), 'data');
const DOCUMENTS_FILE = path.join(DATA_DIR, 'documents.json');

// Ensure data directory exists
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

// Load documents from file
function loadDocuments(): Map<string, HHEDocument> {
  ensureDataDir();
  const docs = new Map<string, HHEDocument>();
  
  try {
    if (fs.existsSync(DOCUMENTS_FILE)) {
      const data = fs.readFileSync(DOCUMENTS_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      
      // Convert array back to Map and restore Date objects
      if (Array.isArray(parsed)) {
        parsed.forEach((doc: HHEDocument) => {
          // Restore Date objects from JSON strings
          doc.createdAt = new Date(doc.createdAt);
          doc.updatedAt = new Date(doc.updatedAt);
          if (doc.approvalWorkflow?.history) {
            doc.approvalWorkflow.history.forEach(h => {
              h.performedAt = new Date(h.performedAt);
            });
          }
          if (doc.approvalWorkflow?.steps) {
            doc.approvalWorkflow.steps.forEach(s => {
              if (s.dueDate) s.dueDate = new Date(s.dueDate);
              if (s.completedAt) s.completedAt = new Date(s.completedAt);
            });
          }
          if (doc.auditTrail) {
            doc.auditTrail.forEach(a => {
              a.performedAt = new Date(a.performedAt);
            });
          }
          if (doc.comments) {
            doc.comments.forEach(c => {
              c.createdAt = new Date(c.createdAt);
              if (c.resolvedAt) c.resolvedAt = new Date(c.resolvedAt);
              if (c.replies) {
                c.replies.forEach(r => {
                  r.createdAt = new Date(r.createdAt);
                });
              }
            });
          }
          
          // Auto-generate title if missing
          if (!doc.title) {
            doc.title = generateDocumentTitle(doc);
          }
          
          docs.set(doc.id, doc);
        });
      }
      console.log(`Loaded ${docs.size} documents from storage`);
    }
  } catch (error) {
    console.error('Error loading documents:', error);
  }
  
  return docs;
}

/**
 * Generate a meaningful document title from document info
 */
function generateDocumentTitle(doc: HHEDocument): string {
  const productName = doc.productInfo?.productName || 'Unknown Product';
  const shortProductName = productName.replace(/™|®/g, '').split(' ').slice(0, 3).join(' ');
  
  // Try to extract issue type from issue description
  const issueContent = doc.sections?.issueDescription?.content || '';
  const issueType = extractIssueType(issueContent);
  
  // Use document creation date
  const date = doc.createdAt ? new Date(doc.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : '';
  
  return `HHE - ${shortProductName} - ${issueType}${date ? ` (${date})` : ''}`;
}

/**
 * Extract a concise issue type from text
 */
function extractIssueType(text: string): string {
  const issuePatterns = [
    { pattern: /temperature|thermal|heat|overshoot/i, label: 'Thermal Event' },
    { pattern: /power|output|fluctuation/i, label: 'Power Output Issue' },
    { pattern: /leak|leakage/i, label: 'Leak Detected' },
    { pattern: /degradation|degrade/i, label: 'Material Degradation' },
    { pattern: /clumping|aggregation/i, label: 'Aggregation Issue' },
    { pattern: /integrity|deformation|shaft/i, label: 'Structural Integrity' },
    { pattern: /positioning|placement|alert/i, label: 'Positioning Alert' },
    { pattern: /sample|adequacy|biopsy/i, label: 'Sample Quality' },
    { pattern: /ice.*ball|formation|variance/i, label: 'Formation Variance' },
    { pattern: /navigation|guidance/i, label: 'Navigation Issue' },
    { pattern: /calibration/i, label: 'Calibration Issue' },
    { pattern: /malfunction|failure/i, label: 'Device Malfunction' },
    { pattern: /adverse|event/i, label: 'Adverse Event' },
    { pattern: /embolization|microsphere/i, label: 'Embolization Event' },
    { pattern: /ablation/i, label: 'Ablation Assessment' },
    { pattern: /complaint/i, label: 'Product Complaint' },
  ];

  for (const { pattern, label } of issuePatterns) {
    if (pattern.test(text)) {
      return label;
    }
  }

  return 'Safety Assessment';
}

// Save documents to file
function saveDocuments() {
  ensureDataDir();
  
  try {
    const data = Array.from(documents.values());
    fs.writeFileSync(DOCUMENTS_FILE, JSON.stringify(data, null, 2), 'utf-8');
    console.log(`Saved ${documents.size} documents to storage`);
  } catch (error) {
    console.error('Error saving documents:', error);
  }
}

// Initialize documents from persistent storage
const documents = loadDocuments();

// Get all documents
router.get('/', (_req: Request, res: Response) => {
  const allDocs = Array.from(documents.values());
  res.json({
    success: true,
    data: allDocs,
    metadata: { total: allDocs.length },
  });
});

// Get document by ID
router.get('/:id', (req: Request, res: Response) => {
  const doc = documents.get(req.params.id);
  if (!doc) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Document not found' },
    });
  }
  res.json({ success: true, data: doc });
});

// Get Socket.IO instance from server
let io: any = null;

function setSocketIOInstance(socketIO: any) {
  io = socketIO;
  console.log('[Socket.IO] Socket instance registered for document routes');
}

// Generate new HHE document from escalation
router.post('/generate', async (req: Request, res: Response) => {
  try {
    const { escalation } = req.body;
    
    console.log('[Generate] Starting HHE generation, Socket.IO available:', io !== null);
    
    if (!escalation) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_REQUEST', message: 'Escalation data is required' },
      });
    }

    const orchestrator = getHHEOrchestrator();
    
    // Set up progress callback to emit socket events
    const progressCallback = (event: string, data: Record<string, unknown>) => {
      if (io) {
        io.emit(event, data);
      }
    };

    const document = await orchestrator.generateHHEDocument(escalation, progressCallback);
    
    if (document.id) {
      documents.set(document.id, document as HHEDocument);
      saveDocuments(); // Persist to file
    }

    res.json({ success: true, data: document });
  } catch (error) {
    console.error('Document generation error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'GENERATION_FAILED', message: 'Failed to generate HHE document' },
    });
  }
});

// Update document title (PATCH for partial update)
router.patch('/:id/title', (req: Request, res: Response) => {
  const doc = documents.get(req.params.id);
  if (!doc) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Document not found' },
    });
  }

  const { title } = req.body;
  if (!title || typeof title !== 'string') {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_TITLE', message: 'Title must be a non-empty string' },
    });
  }

  doc.title = title.trim();
  doc.updatedAt = new Date();
  doc.auditTrail.push({
    id: uuidv4(),
    action: 'title_updated',
    performedBy: req.body.updatedBy || 'user',
    performedAt: new Date(),
    details: { newTitle: title },
  });

  documents.set(req.params.id, doc);
  saveDocuments();
  res.json({ success: true, data: doc });
});

// Update document
router.put('/:id', (req: Request, res: Response) => {
  const doc = documents.get(req.params.id);
  if (!doc) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Document not found' },
    });
  }

  const updatedDoc: HHEDocument = {
    ...doc,
    ...req.body,
    updatedAt: new Date(),
    auditTrail: [
      ...doc.auditTrail,
      {
        id: uuidv4(),
        action: 'document_updated',
        performedBy: req.body.updatedBy || 'unknown',
        performedAt: new Date(),
        details: { fields: Object.keys(req.body) },
      },
    ],
  };

  documents.set(req.params.id, updatedDoc);
  saveDocuments(); // Persist to file
  res.json({ success: true, data: updatedDoc });
});

// Update specific section
router.put('/:id/sections/:sectionId', (req: Request, res: Response) => {
  const doc = documents.get(req.params.id);
  if (!doc) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Document not found' },
    });
  }

  const sectionKey = req.params.sectionId as keyof typeof doc.sections;
  if (!doc.sections[sectionKey]) {
    return res.status(404).json({
      success: false,
      error: { code: 'SECTION_NOT_FOUND', message: 'Section not found' },
    });
  }

  const updatedSection = {
    ...doc.sections[sectionKey],
    ...req.body,
    lastModifiedAt: new Date(),
    lastModifiedBy: req.body.modifiedBy || 'unknown',
    aiGenerated: false,
  };

  (doc.sections[sectionKey] as any) = updatedSection;
  doc.updatedAt = new Date();
  doc.auditTrail.push({
    id: uuidv4(),
    action: 'section_modified',
    performedBy: req.body.modifiedBy || 'unknown',
    performedAt: new Date(),
    details: { sectionId: req.params.sectionId },
  });

  documents.set(req.params.id, doc);
  saveDocuments(); // Persist to file
  res.json({ success: true, data: doc });
});

// Add comment
router.post('/:id/comments', (req: Request, res: Response) => {
  const doc = documents.get(req.params.id);
  if (!doc) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Document not found' },
    });
  }

  const comment: Comment = {
    id: uuidv4(),
    sectionId: req.body.sectionId,
    content: req.body.content,
    author: req.body.author,
    authorId: req.body.authorId,
    createdAt: new Date(),
    resolved: false,
    replies: [],
    mentions: req.body.mentions || [],
    highlightRange: req.body.highlightRange,
  };

  doc.comments.push(comment);
  doc.auditTrail.push({
    id: uuidv4(),
    action: 'comment_added',
    performedBy: req.body.authorId,
    performedAt: new Date(),
    details: { commentId: comment.id, sectionId: req.body.sectionId },
  });

  documents.set(req.params.id, doc);
  saveDocuments(); // Persist to file
  res.json({ success: true, data: comment });
});

// Resolve comment
router.put('/:id/comments/:commentId/resolve', (req: Request, res: Response) => {
  const doc = documents.get(req.params.id);
  if (!doc) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Document not found' },
    });
  }

  const comment = doc.comments.find(c => c.id === req.params.commentId);
  if (!comment) {
    return res.status(404).json({
      success: false,
      error: { code: 'COMMENT_NOT_FOUND', message: 'Comment not found' },
    });
  }

  comment.resolved = true;
  comment.resolvedBy = req.body.resolvedBy;
  comment.resolvedAt = new Date();

  doc.auditTrail.push({
    id: uuidv4(),
    action: 'comment_resolved',
    performedBy: req.body.resolvedBy,
    performedAt: new Date(),
    details: { commentId: req.params.commentId },
  });

  documents.set(req.params.id, doc);
  saveDocuments(); // Persist to file
  res.json({ success: true, data: comment });
});

// Reply to comment
router.post('/:id/comments/:commentId/replies', (req: Request, res: Response) => {
  const doc = documents.get(req.params.id);
  if (!doc) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Document not found' },
    });
  }

  const comment = doc.comments.find(c => c.id === req.params.commentId);
  if (!comment) {
    return res.status(404).json({
      success: false,
      error: { code: 'COMMENT_NOT_FOUND', message: 'Comment not found' },
    });
  }

  const reply = {
    id: uuidv4(),
    content: req.body.content,
    author: req.body.author,
    authorId: req.body.authorId,
    createdAt: new Date(),
  };

  comment.replies.push(reply);
  documents.set(req.params.id, doc);
  saveDocuments(); // Persist to file
  res.json({ success: true, data: reply });
});

// Change document status
router.put('/:id/status', (req: Request, res: Response) => {
  const doc = documents.get(req.params.id);
  if (!doc) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Document not found' },
    });
  }

  const previousStatus = doc.status;
  doc.status = req.body.status as HHEStatus;
  doc.updatedAt = new Date();

  doc.auditTrail.push({
    id: uuidv4(),
    action: 'status_changed',
    performedBy: req.body.changedBy,
    performedAt: new Date(),
    details: { previousStatus, newStatus: req.body.status },
  });

  documents.set(req.params.id, doc);
  saveDocuments(); // Persist to file
  res.json({ success: true, data: doc });
});

// Export document
router.get('/:id/export', (req: Request, res: Response) => {
  const doc = documents.get(req.params.id);
  if (!doc) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Document not found' },
    });
  }

  // In a real implementation, this would generate PDF/Word document
  res.json({
    success: true,
    data: {
      format: req.query.format || 'json',
      document: doc,
      exportedAt: new Date(),
    },
  });
});

// Get generation progress
router.get('/generate/progress/:documentId', (_req: Request, res: Response) => {
  const orchestrator = getHHEOrchestrator();
  const progress = orchestrator.getProgress();
  res.json({ success: true, data: progress });
});

export { router as documentsRouter, setSocketIOInstance as setSocketIO };
