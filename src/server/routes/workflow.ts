// Workflow API Routes - Approval Workflow Management
import { Router, Request, Response } from 'express';
import { ApprovalWorkflow, ApprovalStep, ApprovalAction, HHEStatus } from '../../types/index.js';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';

const router = Router();

// In-memory workflow store
const workflows = new Map<string, ApprovalWorkflow>();

// Sample pending approvals data for demonstration
const samplePendingApprovals = [
  {
    documentId: 'pending-approval-001',
    document: {
      id: 'pending-approval-001',
      documentNumber: 'HHE-2026-00987',
      title: 'HHE - NeuroStim Pro Electrode - Lead Migration Issue',
      status: 'in_review' as HHEStatus,
      version: '1.2',
      createdAt: new Date('2026-02-10T14:30:00'),
      updatedAt: new Date('2026-02-13T16:45:00'),
      productInfo: {
        productName: 'NeuroStim Pro™ Deep Brain Stimulation System',
        productCode: 'NS-DBS-200',
        productFamily: 'Neuroscience - Neuromodulation'
      }
    },
    requestedAt: '2026-02-13T16:45:00',
    requestedBy: { id: 'mso-001', name: 'Dr. Sarah Chen' },
    priority: 'high' as const,
    dueDate: '2026-02-15T23:59:59',
    assignedTo: 'senior-mso-001'
  },
  {
    documentId: 'pending-approval-002',
    document: {
      id: 'pending-approval-002',
      documentNumber: 'HHE-2026-01023',
      title: 'HHE - OrthoFlex Knee System - Loosening Reports',
      status: 'in_review' as HHEStatus,
      version: '1.0',
      createdAt: new Date('2026-02-08T09:15:00'),
      updatedAt: new Date('2026-02-12T11:30:00'),
      productInfo: {
        productName: 'OrthoFlex™ Total Knee Replacement System',
        productCode: 'OF-TKR-500',
        productFamily: 'Orthopedics - Joint Reconstruction'
      }
    },
    requestedAt: '2026-02-12T11:30:00',
    requestedBy: { id: 'mso-002', name: 'Dr. Michael Torres' },
    priority: 'medium' as const,
    dueDate: '2026-02-17T23:59:59',
    assignedTo: 'senior-mso-001'
  },
  {
    documentId: 'pending-approval-003',
    document: {
      id: 'pending-approval-003',
      documentNumber: 'HHE-2026-01089',
      title: 'HHE - CardioValve Prosthetic - Paravalvular Leak',
      status: 'in_review' as HHEStatus,
      version: '2.1',
      createdAt: new Date('2026-02-05T08:00:00'),
      updatedAt: new Date('2026-02-11T14:20:00'),
      productInfo: {
        productName: 'CardioValve™ Transcatheter Aortic Valve',
        productCode: 'CV-TAV-100',
        productFamily: 'Cardiovascular - Structural Heart'
      }
    },
    requestedAt: '2026-02-11T14:20:00',
    requestedBy: { id: 'mso-001', name: 'Dr. Sarah Chen' },
    priority: 'high' as const,
    dueDate: '2026-02-14T23:59:59',
    assignedTo: 'senior-mso-001'
  }
];

// Load documents from file to get real pending approval documents
function loadDocumentsForApproval(): any[] {
  const DATA_DIR = path.join(process.cwd(), 'data');
  const DOCUMENTS_FILE = path.join(DATA_DIR, 'documents.json');
  
  try {
    if (fs.existsSync(DOCUMENTS_FILE)) {
      const data = fs.readFileSync(DOCUMENTS_FILE, 'utf-8');
      const docs = JSON.parse(data);
      return docs.filter((doc: any) => 
        doc.status === 'pending_approval' || doc.status === 'in_review'
      );
    }
  } catch (error) {
    console.error('Error loading documents for approval:', error);
  }
  return [];
}

// Default workflow template
const createDefaultWorkflow = (documentId: string): ApprovalWorkflow => ({
  currentStep: {
    id: 'step-1',
    name: 'MSO Review',
    order: 1,
    status: 'pending',
    assignedTo: [],
    requiredApprovers: 1,
    currentApprovers: [],
  },
  steps: [
    {
      id: 'step-1',
      name: 'MSO Review',
      order: 1,
      status: 'pending',
      assignedTo: [],
      requiredApprovers: 1,
      currentApprovers: [],
    },
    {
      id: 'step-2',
      name: 'Senior MSO Approval',
      order: 2,
      status: 'pending',
      assignedTo: ['senior-mso-001'],
      requiredApprovers: 1,
      currentApprovers: [],
    },
    {
      id: 'step-3',
      name: 'Manager Approval',
      order: 3,
      status: 'pending',
      assignedTo: ['manager-001'],
      requiredApprovers: 1,
      currentApprovers: [],
    },
    {
      id: 'step-4',
      name: 'Final Sign-off',
      order: 4,
      status: 'pending',
      assignedTo: ['manager-001'],
      requiredApprovers: 1,
      currentApprovers: [],
    },
  ],
  history: [],
});

// Get all pending approvals for the approval queue
router.get('/approvals', (_req: Request, res: Response) => {
  // Combine sample data with any real documents in pending_approval status
  const realDocs = loadDocumentsForApproval();
  
  // Convert real documents to approval items format
  const realApprovalItems = realDocs.map(doc => ({
    document: {
      id: doc.id,
      documentNumber: doc.documentNumber,
      title: doc.title || `HHE - ${doc.productInfo?.productName || 'Unknown Product'}`,
      status: doc.status,
      version: doc.version,
      createdAt: new Date(doc.createdAt),
      updatedAt: new Date(doc.updatedAt),
      productInfo: doc.productInfo
    },
    requestedAt: doc.updatedAt,
    requestedBy: { 
      id: doc.createdBy || 'mso-001', 
      name: doc.createdByName || 'Dr. Sarah Chen' 
    },
    priority: 'high' as const,
    dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days from now
  }));

  // Combine with sample data (for demo purposes)
  const allApprovals = [
    ...samplePendingApprovals.map(item => ({
      document: item.document,
      requestedAt: item.requestedAt,
      requestedBy: item.requestedBy,
      priority: item.priority,
      dueDate: item.dueDate
    })),
    ...realApprovalItems
  ];

  res.json({ 
    success: true, 
    data: allApprovals,
    metadata: { total: allApprovals.length }
  });
});

// Approve document endpoint (used by ApprovalQueue)
router.post('/approve/:documentId', (req: Request, res: Response) => {
  const documentId = req.params.documentId;
  const { approverId } = req.body;

  // Remove from sample data if it exists
  const sampleIndex = samplePendingApprovals.findIndex(item => item.documentId === documentId);
  if (sampleIndex !== -1) {
    samplePendingApprovals.splice(sampleIndex, 1);
  }

  // Update workflow if exists
  const workflow = workflows.get(documentId);
  if (workflow) {
    const currentStepIndex = workflow.steps.findIndex(s => s.id === workflow.currentStep.id);
    if (currentStepIndex !== -1) {
      workflow.steps[currentStepIndex].status = 'completed';
      workflow.steps[currentStepIndex].completedAt = new Date();
      workflow.steps[currentStepIndex].currentApprovers.push(approverId);
      
      workflow.history.push({
        id: uuidv4(),
        stepId: workflow.currentStep.id,
        action: 'approved',
        performedBy: approverId,
        performedAt: new Date(),
        comments: 'Approved via approval queue',
      });

      // Move to next step or complete
      if (currentStepIndex < workflow.steps.length - 1) {
        workflow.currentStep = workflow.steps[currentStepIndex + 1];
        workflow.steps[currentStepIndex + 1].status = 'in_progress';
      }
    }
  }

  res.json({ 
    success: true, 
    message: 'Document approved successfully',
    data: { documentId, approverId }
  });
});

// Reject document endpoint (used by ApprovalQueue)
router.post('/reject/:documentId', (req: Request, res: Response) => {
  const documentId = req.params.documentId;
  const { reviewerId, reason } = req.body;

  // Remove from sample data if it exists
  const sampleIndex = samplePendingApprovals.findIndex(item => item.documentId === documentId);
  if (sampleIndex !== -1) {
    samplePendingApprovals.splice(sampleIndex, 1);
  }

  // Update workflow if exists
  const workflow = workflows.get(documentId);
  if (workflow) {
    workflow.history.push({
      id: uuidv4(),
      stepId: workflow.currentStep.id,
      action: 'rejected',
      performedBy: reviewerId,
      performedAt: new Date(),
      comments: reason || 'Rejected via approval queue',
    });

    // Reset workflow
    workflow.steps.forEach(step => {
      step.status = 'pending';
      step.currentApprovers = [];
      step.completedAt = undefined;
    });
    workflow.steps[0].status = 'in_progress';
    workflow.currentStep = workflow.steps[0];
  }

  res.json({ 
    success: true, 
    message: 'Document rejected successfully',
    data: { documentId, reviewerId, reason }
  });
});

// Get workflow for document
router.get('/document/:documentId', (req: Request, res: Response) => {
  const documentId = req.params.documentId;
  let workflow = workflows.get(documentId);
  
  if (!workflow) {
    workflow = createDefaultWorkflow(documentId);
    workflows.set(documentId, workflow);
  }
  
  res.json({ success: true, data: workflow });
});

// Initialize workflow for document
router.post('/document/:documentId/initialize', (req: Request, res: Response) => {
  const documentId = req.params.documentId;
  const { assignedTo } = req.body;
  
  const workflow = createDefaultWorkflow(documentId);
  workflow.steps[0].assignedTo = assignedTo || [];
  workflow.steps[0].status = 'in_progress';
  workflow.currentStep = workflow.steps[0];
  
  workflows.set(documentId, workflow);
  
  res.json({ success: true, data: workflow });
});

// Submit for approval
router.post('/document/:documentId/submit', (req: Request, res: Response) => {
  const documentId = req.params.documentId;
  const { submittedBy, comments } = req.body;
  
  let workflow = workflows.get(documentId);
  if (!workflow) {
    workflow = createDefaultWorkflow(documentId);
  }
  
  // Move to next step
  const currentStepIndex = workflow.steps.findIndex(s => s.id === workflow!.currentStep.id);
  workflow.steps[currentStepIndex].status = 'completed';
  workflow.steps[currentStepIndex].completedAt = new Date();
  workflow.steps[currentStepIndex].currentApprovers.push(submittedBy);
  
  // Add to history
  workflow.history.push({
    id: uuidv4(),
    stepId: workflow.currentStep.id,
    action: 'approved',
    performedBy: submittedBy,
    performedAt: new Date(),
    comments: comments || 'Submitted for approval',
  });
  
  // Move to next step if available
  if (currentStepIndex < workflow.steps.length - 1) {
    workflow.currentStep = workflow.steps[currentStepIndex + 1];
    workflow.steps[currentStepIndex + 1].status = 'in_progress';
  }
  
  workflows.set(documentId, workflow);
  
  res.json({ success: true, data: workflow });
});

// Approve current step
router.post('/document/:documentId/approve', (req: Request, res: Response) => {
  const documentId = req.params.documentId;
  const { approvedBy, comments } = req.body;
  
  const workflow = workflows.get(documentId);
  if (!workflow) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Workflow not found' },
    });
  }
  
  const currentStepIndex = workflow.steps.findIndex(s => s.id === workflow.currentStep.id);
  const currentStep = workflow.steps[currentStepIndex];
  
  // Add approver
  if (!currentStep.currentApprovers.includes(approvedBy)) {
    currentStep.currentApprovers.push(approvedBy);
  }
  
  // Add to history
  workflow.history.push({
    id: uuidv4(),
    stepId: currentStep.id,
    action: 'approved',
    performedBy: approvedBy,
    performedAt: new Date(),
    comments: comments || '',
  });
  
  // Check if enough approvers
  if (currentStep.currentApprovers.length >= currentStep.requiredApprovers) {
    currentStep.status = 'completed';
    currentStep.completedAt = new Date();
    
    // Move to next step or complete
    if (currentStepIndex < workflow.steps.length - 1) {
      workflow.currentStep = workflow.steps[currentStepIndex + 1];
      workflow.steps[currentStepIndex + 1].status = 'in_progress';
    } else {
      // Workflow complete
      workflow.currentStep = { ...currentStep, status: 'completed' };
    }
  }
  
  workflows.set(documentId, workflow);
  
  res.json({ success: true, data: workflow });
});

// Reject current step
router.post('/document/:documentId/reject', (req: Request, res: Response) => {
  const documentId = req.params.documentId;
  const { rejectedBy, comments, requestChanges } = req.body;
  
  const workflow = workflows.get(documentId);
  if (!workflow) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Workflow not found' },
    });
  }
  
  const currentStepIndex = workflow.steps.findIndex(s => s.id === workflow.currentStep.id);
  
  // Add to history
  workflow.history.push({
    id: uuidv4(),
    stepId: workflow.currentStep.id,
    action: requestChanges ? 'requested_changes' : 'rejected',
    performedBy: rejectedBy,
    performedAt: new Date(),
    comments: comments || '',
  });
  
  if (requestChanges) {
    // Send back to previous step
    workflow.steps[currentStepIndex].status = 'pending';
    workflow.steps[currentStepIndex].currentApprovers = [];
    
    if (currentStepIndex > 0) {
      workflow.steps[currentStepIndex - 1].status = 'in_progress';
      workflow.steps[currentStepIndex - 1].currentApprovers = [];
      workflow.currentStep = workflow.steps[currentStepIndex - 1];
    }
  } else {
    // Full rejection - reset workflow
    workflow.steps.forEach(step => {
      step.status = 'pending';
      step.currentApprovers = [];
      step.completedAt = undefined;
    });
    workflow.steps[0].status = 'in_progress';
    workflow.currentStep = workflow.steps[0];
  }
  
  workflows.set(documentId, workflow);
  
  res.json({ success: true, data: workflow });
});

// Get workflow history
router.get('/document/:documentId/history', (req: Request, res: Response) => {
  const documentId = req.params.documentId;
  const workflow = workflows.get(documentId);
  
  if (!workflow) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Workflow not found' },
    });
  }
  
  res.json({ success: true, data: workflow.history });
});

// Get pending approvals for user
router.get('/pending/:userId', (req: Request, res: Response) => {
  const userId = req.params.userId;
  const pendingApprovals: Array<{ documentId: string; workflow: ApprovalWorkflow }> = [];
  
  workflows.forEach((workflow, documentId) => {
    if (
      workflow.currentStep.status === 'in_progress' &&
      workflow.currentStep.assignedTo.includes(userId) &&
      !workflow.currentStep.currentApprovers.includes(userId)
    ) {
      pendingApprovals.push({ documentId, workflow });
    }
  });
  
  res.json({
    success: true,
    data: pendingApprovals,
    metadata: { total: pendingApprovals.length },
  });
});

// Delegate approval
router.post('/document/:documentId/delegate', (req: Request, res: Response) => {
  const documentId = req.params.documentId;
  const { delegatedBy, delegatedTo, comments } = req.body;
  
  const workflow = workflows.get(documentId);
  if (!workflow) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Workflow not found' },
    });
  }
  
  const currentStepIndex = workflow.steps.findIndex(s => s.id === workflow.currentStep.id);
  
  // Add delegated user to assignees
  if (!workflow.steps[currentStepIndex].assignedTo.includes(delegatedTo)) {
    workflow.steps[currentStepIndex].assignedTo.push(delegatedTo);
  }
  
  // Add to history
  workflow.history.push({
    id: uuidv4(),
    stepId: workflow.currentStep.id,
    action: 'delegated',
    performedBy: delegatedBy,
    performedAt: new Date(),
    comments: comments || `Delegated to ${delegatedTo}`,
  });
  
  workflows.set(documentId, workflow);
  
  res.json({ success: true, data: workflow });
});

export { router as workflowRouter };
