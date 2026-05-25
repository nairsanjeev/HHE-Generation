// Escalation and Trigger Types

export interface Escalation {
  id: string;
  escalationNumber: string;
  title: string;
  description: string;
  status: EscalationStatus;
  priority: EscalationPriority;
  type: EscalationType;
  source: EscalationSource;
  productInfo: EscalationProductInfo;
  complaint: ComplaintInfo;
  assignedTo: string[];
  createdAt: Date;
  updatedAt: Date;
  dueDate: Date;
  hheDocumentId?: string;
  tags: string[];
  timeline: TimelineEvent[];
}

export type EscalationStatus =
  | 'new'
  | 'assigned'
  | 'in_progress'
  | 'hhe_draft'
  | 'hhe_review'
  | 'hhe_approved'
  | 'closed'
  | 'escalated';

export type EscalationPriority = 'low' | 'medium' | 'high' | 'critical';

export type EscalationType =
  | 'safety_signal'
  | 'complaint'
  | 'adverse_event'
  | 'product_defect'
  | 'regulatory_inquiry';

export interface EscalationSource {
  system: 'etq' | 'quinn' | 'manual' | 'regulatory';
  referenceId: string;
  receivedAt: Date;
}

export interface EscalationProductInfo {
  productName: string;
  productCode: string;
  productFamily: string;
  deviceType: string;
  regulatoryClass: string;
}

export interface ComplaintInfo {
  complaintId: string;
  reportedDate: Date;
  reporterType: 'patient' | 'healthcare_provider' | 'distributor' | 'internal';
  eventDescription: string;
  patientOutcome?: string;
  deviceUsed: boolean;
  initialAssessment: string;
}

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  title: string;
  description: string;
  performedBy: string;
  performedAt: Date;
  metadata?: Record<string, unknown>;
}

export type TimelineEventType =
  | 'created'
  | 'assigned'
  | 'status_changed'
  | 'comment_added'
  | 'document_created'
  | 'document_updated'
  | 'approval_requested'
  | 'approved'
  | 'rejected'
  | 'escalated'
  | 'closed';

export interface EscalationFilter {
  status?: EscalationStatus[];
  priority?: EscalationPriority[];
  type?: EscalationType[];
  assignedTo?: string[];
  productFamily?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  searchQuery?: string;
}

export interface EscalationStats {
  total: number;
  byStatus: Record<EscalationStatus, number>;
  byPriority: Record<EscalationPriority, number>;
  overdueCount: number;
  dueThisWeek: number;
  averageResolutionTime: number;
}
