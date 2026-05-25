// HHE Document Types for Zava Interventional Oncology

export interface HHEDocument {
  id: string;
  documentNumber: string;
  title: string;  // Document title for display
  version: string;
  status: HHEStatus;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  assignedTo: string[];
  escalationId: string;
  productInfo: ProductInfo;
  sections: HHESections;
  metadata: HHEMetadata;
  approvalWorkflow: ApprovalWorkflow;
  comments: Comment[];
  auditTrail: AuditEntry[];
}

export type HHEStatus = 
  | 'draft'
  | 'in_review'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'archived';

export interface ProductInfo {
  productName: string;
  productCode: string;
  productFamily: string;
  lotNumber?: string;
  serialNumber?: string;
  manufacturingDate?: Date;
  expirationDate?: Date;
}

export interface HHESections {
  issueDescription: IssueDescriptionSection;
  clinicalContext: ClinicalContextSection;
  relevantClinicalFacts: RelevantClinicalFactsSection;
  contraindications: ContraindicationsSection;
  cautionsAndWarnings: CautionsAndWarningsSection;
  directClinicalConsequences: DirectClinicalConsequencesSection;
  indirectClinicalConsequences: IndirectClinicalConsequencesSection;
  clinicalFactFinding: ClinicalFactFindingSection;
  harmAnalysis: HarmAnalysisSection;
  medicalJudgment: MedicalJudgmentSection;
  publicHealthImpact: PublicHealthImpactSection;
  conclusion: ConclusionSection;
}

export interface SectionBase {
  id: string;
  title: string;
  content: string;
  aiGenerated: boolean;
  lastModifiedBy: string;
  lastModifiedAt: Date;
  status: 'draft' | 'reviewed' | 'approved';
  sources: DataSource[];
  comments: SectionComment[];
}

export interface IssueDescriptionSection extends SectionBase {
  problemStatement: string;
  complaintSummary: string;
  eventDate?: Date;
  reportingSource: string;
  initialAssessment: string;
}

export interface ClinicalContextSection extends SectionBase {
  intendedUse: string;
  ifuReference: string;
  currentStandardOfCare: string;
  recentChangesInPractice: string;
  patientPopulation: string;
  clinicalSetting: string;
}

export interface RelevantClinicalFactsSection extends SectionBase {
  clinicalEvidence: ClinicalEvidence[];
  literatureReferences: LiteratureReference[];
  expertOpinions: string[];
}

export interface ContraindicationsSection extends SectionBase {
  contraindications: Contraindication[];
  ifuSource: string;
  applicabilityAssessment: string;
}

export interface CautionsAndWarningsSection extends SectionBase {
  cautions: CautionWarning[];
  warnings: CautionWarning[];
  ifuSource: string;
}

export interface DirectClinicalConsequencesSection extends SectionBase {
  consequences: ClinicalConsequence[];
  severityAssessment: SeverityLevel;
  probabilityAssessment: ProbabilityLevel;
}

export interface IndirectClinicalConsequencesSection extends SectionBase {
  consequences: ClinicalConsequence[];
  cascadeEffects: string[];
  mitigationStrategies: string[];
}

export interface ClinicalFactFindingSection extends SectionBase {
  findings: ClinicalFinding[];
  methodology: string;
  dataQualityAssessment: string;
}

export interface HarmAnalysisSection extends SectionBase {
  directHarms: Harm[];
  indirectHarms: Harm[];
  riskMatrix: RiskMatrix;
  overallRiskLevel: RiskLevel;
}

export interface MedicalJudgmentSection extends SectionBase {
  relevanceFiltering: RelevanceFilter[];
  excludedItems: ExcludedItem[];
  clinicianRationale: string;
  confidenceLevel: ConfidenceLevel;
}

export interface PublicHealthImpactSection extends SectionBase {
  affectedPopulationSize: string;
  geographicScope: string;
  regulatoryImplications: string[];
  recommendedActions: string[];
}

export interface ConclusionSection extends SectionBase {
  summary: string;
  riskClassification: RiskLevel;
  recommendations: string[];
  followUpActions: string[];
  signOffRequired: boolean;
}

// Supporting Types
export interface ClinicalEvidence {
  id: string;
  type: 'study' | 'case_report' | 'registry_data' | 'meta_analysis';
  title: string;
  source: string;
  relevance: 'high' | 'medium' | 'low';
  summary: string;
}

export interface LiteratureReference {
  id: string;
  title: string;
  authors: string[];
  journal: string;
  year: number;
  doi?: string;
  pmid?: string;
  relevantFindings: string;
}

export interface Contraindication {
  id: string;
  description: string;
  severity: SeverityLevel;
  applicable: boolean;
  rationale: string;
}

export interface CautionWarning {
  id: string;
  type: 'caution' | 'warning';
  description: string;
  severity: SeverityLevel;
  applicableToCase: boolean;
}

export interface ClinicalConsequence {
  id: string;
  description: string;
  severity: SeverityLevel;
  probability: ProbabilityLevel;
  timeframe: string;
  mitigation: string;
}

export interface ClinicalFinding {
  id: string;
  finding: string;
  source: DataSource;
  confidence: ConfidenceLevel;
  relevance: 'high' | 'medium' | 'low';
}

export interface Harm {
  id: string;
  description: string;
  type: 'physical' | 'psychological' | 'economic' | 'social';
  severity: SeverityLevel;
  reversibility: 'reversible' | 'partially_reversible' | 'irreversible';
}

export interface RiskMatrix {
  severity: SeverityLevel;
  probability: ProbabilityLevel;
  detectability: DetectabilityLevel;
  riskPriorityNumber: number;
}

export interface RelevanceFilter {
  id: string;
  item: string;
  included: boolean;
  rationale: string;
  reviewedBy: string;
}

export interface ExcludedItem {
  id: string;
  item: string;
  reason: ExclusionReason;
  details: string;
}

export type SeverityLevel = 'negligible' | 'minor' | 'moderate' | 'major' | 'critical';
export type ProbabilityLevel = 'rare' | 'unlikely' | 'possible' | 'likely' | 'almost_certain';
export type DetectabilityLevel = 'high' | 'moderate' | 'low' | 'very_low';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type ConfidenceLevel = 'low' | 'medium' | 'high' | 'very_high';
export type ExclusionReason = 
  | 'outdated_literature'
  | 'competitor_device'
  | 'not_clinically_relevant'
  | 'insufficient_evidence'
  | 'duplicate_information';

export interface DataSource {
  id: string;
  name: string;
  type: 'etq' | 'open_evidence' | 'quinn' | 'agile' | 'accuris' | 'ifu' | 'internal';
  documentId: string;
  retrievedAt: Date;
  relevanceScore: number;
}

export interface HHEMetadata {
  regulatoryClassification: string;
  reportingRequirements: string[];
  relatedDocuments: string[];
  keywords: string[];
  riskCategory: RiskLevel;
}

export interface ApprovalWorkflow {
  currentStep: ApprovalStep;
  steps: ApprovalStep[];
  history: ApprovalAction[];
}

export interface ApprovalStep {
  id: string;
  name: string;
  order: number;
  status: 'pending' | 'in_progress' | 'completed' | 'rejected' | 'skipped';
  assignedTo: string[];
  requiredApprovers: number;
  currentApprovers: string[];
  dueDate?: Date;
  completedAt?: Date;
}

export interface ApprovalAction {
  id: string;
  stepId: string;
  action: 'approved' | 'rejected' | 'requested_changes' | 'delegated';
  performedBy: string;
  performedAt: Date;
  comments: string;
}

export interface Comment {
  id: string;
  sectionId?: string;
  content: string;
  author: string;
  authorId: string;
  createdAt: Date;
  updatedAt?: Date;
  resolved: boolean;
  resolvedBy?: string;
  resolvedAt?: Date;
  replies: CommentReply[];
  mentions: string[];
  highlightRange?: TextRange;
}

export interface CommentReply {
  id: string;
  content: string;
  author: string;
  authorId: string;
  createdAt: Date;
}

export interface TextRange {
  startOffset: number;
  endOffset: number;
  selectedText: string;
}

export interface SectionComment extends Comment {
  sectionId: string;
  userName: string;  // Display name for the comment author
  timestamp: string; // ISO string for easy serialization
  position: {
    paragraph: number;
    offset: number;
  };
}

export interface AuditEntry {
  id: string;
  action: AuditAction;
  performedBy: string;
  performedAt: Date;
  details: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export type AuditAction = 
  | 'document_created'
  | 'document_updated'
  | 'section_modified'
  | 'title_updated'
  | 'comment_added'
  | 'comment_resolved'
  | 'status_changed'
  | 'approval_requested'
  | 'approval_granted'
  | 'approval_rejected'
  | 'document_exported'
  | 'document_archived';

// HHE Template Section Instruction
export interface HHETemplateSectionInstruction {
  sectionKey: string;
  sectionTitle: string;
  instructions: string;
  guidingQuestions: string[];
  requiredFields: string[];
  examples?: string;
  aiPromptGuidance?: string;
  order: number;
  isRequired: boolean;
  isEnabled: boolean;
}

// HHE Document Template
export interface HHEDocumentTemplate {
  id: string;
  name: string;
  type: 'long_form' | 'short_form' | 'expedited' | 'custom';
  description: string;
  applicableProductFamilies: string[];
  sections: HHETemplateSectionInstruction[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
  isDefault: boolean;
  version: string;
}

// Legacy HHE Template (keeping for backwards compatibility)
export interface HHETemplate {
  id: string;
  name: string;
  description: string;
  productFamily: string;
  sections: Partial<HHESections>;
  defaultValues: Record<string, unknown>;
  createdBy: string;
  createdAt: Date;
  isActive: boolean;
}
