// Escalations API Routes
import { Router, Request, Response } from 'express';
import { Escalation, EscalationStatus, EscalationPriority } from '../../types/index.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Synthetic escalation data for Zava Interventional Oncology
const escalations = new Map<string, Escalation>([
  ['ESC-2025-00891', {
    id: 'ESC-2025-00891',
    escalationNumber: 'ESC-2025-00891',
    title: 'NeuWave™ Microwave Ablation Probe - Temperature Overshoot Event',
    description: 'Healthcare provider reported that the NeuWave™ Microwave Ablation probe exhibited higher than expected temperatures during a hepatocellular carcinoma (HCC) ablation procedure. The treating physician observed that tissue temperatures exceeded predicted values by approximately 15-20°C during the ablation cycle.',
    status: 'assigned',
    priority: 'high',
    type: 'safety_signal',
    source: {
      system: 'etq',
      referenceId: 'ETQ-2025-0891',
      receivedAt: new Date('2025-01-15'),
    },
    productInfo: {
      productName: 'NeuWave™ Microwave Ablation System',
      productCode: 'MWA-2400',
      productFamily: 'Interventional Oncology - Ablation',
      deviceType: 'Microwave Ablation System',
      regulatoryClass: 'Class III',
    },
    complaint: {
      complaintId: 'CMP-2025-04521',
      reportedDate: new Date('2025-01-12'),
      reporterType: 'healthcare_provider',
      eventDescription: 'During a percutaneous microwave ablation procedure for a 3.2cm HCC lesion in segment VI of the liver, the treating interventional radiologist observed that the tissue temperatures displayed on the monitoring system exceeded the predicted values by 15-20°C. The procedure was completed but with modified power settings. The patient tolerated the procedure well with no immediate adverse effects noted.',
      patientOutcome: 'No immediate adverse effects. Patient discharged following standard post-procedure observation. Follow-up imaging scheduled.',
      deviceUsed: true,
      initialAssessment: 'Potential thermal performance deviation requiring HHE assessment to evaluate clinical impact and risk to patient population.',
    },
    assignedTo: ['mso-001', 'mso-002'],
    createdAt: new Date('2025-01-15'),
    updatedAt: new Date('2025-01-16'),
    dueDate: new Date('2025-01-30'),
    tags: ['microwave-ablation', 'thermal-performance', 'liver', 'HCC'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Safety signal escalated from ETQ system',
        performedBy: 'system',
        performedAt: new Date('2025-01-15T08:30:00'),
      },
      {
        id: uuidv4(),
        type: 'assigned',
        title: 'Assigned to MSO Team',
        description: 'Assigned to Dr. Sarah Chen and Dr. Michael Torres',
        performedBy: 'safety-manager-001',
        performedAt: new Date('2025-01-15T09:15:00'),
      },
    ],
  }],
  ['ESC-2025-00756', {
    id: 'ESC-2025-00756',
    escalationNumber: 'ESC-2025-00756',
    title: 'CRYOABLATION System - Ice Ball Formation Variance',
    description: 'Physician reported that ice ball dimensions during renal tumor cryoablation varied from the expected parameters based on the algorithm predictions.',
    status: 'hhe_draft',
    priority: 'medium',
    type: 'complaint',
    source: {
      system: 'etq',
      referenceId: 'ETQ-2025-0445',
      receivedAt: new Date('2024-10-22'),
    },
    productInfo: {
      productName: 'Zava CRYOABLATION System',
      productCode: 'CRYO-500',
      productFamily: 'Interventional Oncology - Ablation',
      deviceType: 'Cryoablation System',
      regulatoryClass: 'Class III',
    },
    complaint: {
      complaintId: 'CMP-2024-03892',
      reportedDate: new Date('2024-10-20'),
      reporterType: 'healthcare_provider',
      eventDescription: 'During a percutaneous cryoablation procedure for a 2.8cm renal cell carcinoma, the physician observed that the ice ball formation was approximately 8mm smaller in diameter than predicted by the treatment planning algorithm. The physician adjusted the freeze duration to achieve adequate coverage.',
      patientOutcome: 'Procedure completed successfully with extended freeze time. No adverse events reported.',
      deviceUsed: true,
      initialAssessment: 'Algorithm variance noted. Requires evaluation of clinical significance.',
    },
    assignedTo: ['mso-001'],
    createdAt: new Date('2024-10-22'),
    updatedAt: new Date('2024-11-05'),
    dueDate: new Date('2024-11-15'),
    hheDocumentId: 'HHE-2024-00756',
    tags: ['cryoablation', 'renal', 'algorithm', 'ice-ball'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Complaint escalated for HHE review',
        performedBy: 'system',
        performedAt: new Date('2024-10-22T10:00:00'),
      },
      {
        id: uuidv4(),
        type: 'document_created',
        title: 'HHE Draft Generated',
        description: 'Initial HHE document draft created by AI system',
        performedBy: 'system',
        performedAt: new Date('2024-10-25T14:30:00'),
      },
    ],
  }],
  ['ESC-2025-00912', {
    id: 'ESC-2025-00912',
    escalationNumber: 'ESC-2025-00912',
    title: 'TACE Microspheres - Potential Premature Degradation',
    description: 'Report of potential premature degradation of drug-eluting microspheres affecting drug release profile during transarterial chemoembolization procedure.',
    status: 'new',
    priority: 'critical',
    type: 'adverse_event',
    source: {
      system: 'regulatory',
      referenceId: 'MDR-2025-00234',
      receivedAt: new Date('2025-01-20'),
    },
    productInfo: {
      productName: 'OncoSpheres™ Drug-Eluting Microspheres',
      productCode: 'DEM-100',
      productFamily: 'Interventional Oncology - Embolization',
      deviceType: 'Drug-Eluting Microspheres',
      regulatoryClass: 'Class III',
    },
    complaint: {
      complaintId: 'CMP-2025-04890',
      reportedDate: new Date('2025-01-18'),
      reporterType: 'healthcare_provider',
      eventDescription: 'During TACE procedure for HCC, the interventional radiologist observed unusual flow characteristics suggesting potential premature degradation of the microspheres. Post-procedure imaging showed atypical distribution pattern.',
      patientOutcome: 'Patient experienced mild post-embolization syndrome. Close monitoring initiated.',
      deviceUsed: true,
      initialAssessment: 'Critical priority - potential product performance issue affecting drug delivery. Immediate HHE required.',
    },
    assignedTo: [],
    createdAt: new Date('2025-01-20'),
    updatedAt: new Date('2025-01-20'),
    dueDate: new Date('2025-01-25'),
    tags: ['TACE', 'microspheres', 'drug-eluting', 'degradation'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Critical adverse event escalated from regulatory report',
        performedBy: 'system',
        performedAt: new Date('2025-01-20T07:00:00'),
      },
    ],
  }],
  ['ESC-2025-00945', {
    id: 'ESC-2025-00945',
    escalationNumber: 'ESC-2025-00945',
    title: 'NeuWave™ Flexible Probe - Shaft Integrity Concern During Lung Ablation',
    description: 'Interventional pulmonologist reported unusual resistance and potential shaft deformation observed during navigation of NeuWave flexible microwave ablation probe through bronchoscope during lung tumor ablation.',
    status: 'new',
    priority: 'high',
    type: 'safety_signal',
    source: {
      system: 'etq',
      referenceId: 'ETQ-2025-1023',
      receivedAt: new Date('2025-01-22'),
    },
    productInfo: {
      productName: 'NeuWave™ Flexible Microwave Ablation Probe',
      productCode: 'MWA-FLEX-18',
      productFamily: 'Interventional Oncology - Ablation',
      deviceType: 'Flexible Microwave Ablation Probe',
      regulatoryClass: 'Class III',
    },
    complaint: {
      complaintId: 'CMP-2025-05102',
      reportedDate: new Date('2025-01-21'),
      reporterType: 'healthcare_provider',
      eventDescription: 'During bronchoscopic microwave ablation of a 1.8cm peripheral lung nodule, the physician experienced unusual resistance when advancing the flexible probe. Upon withdrawal, mild deformation of the probe shaft was observed. The procedure was aborted and rescheduled with a new probe.',
      patientOutcome: 'No patient harm. Procedure rescheduled. Patient discharged in stable condition.',
      deviceUsed: true,
      initialAssessment: 'Potential mechanical integrity issue requiring immediate evaluation. Device returned for analysis.',
    },
    assignedTo: ['mso-003'],
    createdAt: new Date('2025-01-22'),
    updatedAt: new Date('2025-01-22'),
    dueDate: new Date('2025-02-01'),
    tags: ['microwave-ablation', 'flexible-probe', 'lung', 'mechanical-integrity'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Safety signal escalated from complaint system',
        performedBy: 'system',
        performedAt: new Date('2025-01-22T11:30:00'),
      },
    ],
  }],
  ['ESC-2025-00967', {
    id: 'ESC-2025-00967',
    escalationNumber: 'ESC-2025-00967',
    title: 'Radiofrequency Ablation Generator - Power Output Fluctuation',
    description: 'Multiple reports of intermittent power output fluctuations during RF ablation procedures affecting treatment consistency.',
    status: 'assigned',
    priority: 'high',
    type: 'safety_signal',
    source: {
      system: 'etq',
      referenceId: 'ETQ-2025-1089',
      receivedAt: new Date('2025-01-25'),
    },
    productInfo: {
      productName: 'OncoRF™ Radiofrequency Ablation Generator',
      productCode: 'RFA-GEN-3000',
      productFamily: 'Interventional Oncology - Ablation',
      deviceType: 'RF Ablation Generator',
      regulatoryClass: 'Class III',
    },
    complaint: {
      complaintId: 'CMP-2025-05234',
      reportedDate: new Date('2025-01-24'),
      reporterType: 'healthcare_provider',
      eventDescription: 'Three separate institutions have reported intermittent power output fluctuations during hepatic RF ablation procedures. Fluctuations of 10-15W from set power levels were observed, requiring manual adjustments. All procedures were completed successfully.',
      patientOutcome: 'All procedures completed. No adverse patient outcomes reported.',
      deviceUsed: true,
      initialAssessment: 'Trending issue across multiple sites. Generator firmware and hardware evaluation required.',
    },
    assignedTo: ['mso-001', 'mso-004'],
    createdAt: new Date('2025-01-25'),
    updatedAt: new Date('2025-01-26'),
    dueDate: new Date('2025-02-08'),
    tags: ['RF-ablation', 'generator', 'power-fluctuation', 'trending'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Trending issue identified across multiple complaint reports',
        performedBy: 'system',
        performedAt: new Date('2025-01-25T09:00:00'),
      },
      {
        id: uuidv4(),
        type: 'assigned',
        title: 'Assigned to Senior MSO Team',
        description: 'Assigned to Dr. Sarah Chen and Dr. James Wilson',
        performedBy: 'safety-manager-001',
        performedAt: new Date('2025-01-26T08:30:00'),
      },
    ],
  }],
  ['ESC-2025-00823', {
    id: 'ESC-2025-00823',
    escalationNumber: 'ESC-2025-00823',
    title: 'Irreversible Electroporation (IRE) System - Electrode Positioning Alert',
    description: 'NanoKnife IRE system displayed repeated electrode positioning warnings during pancreatic tumor ablation despite correct placement verified by imaging.',
    status: 'hhe_review',
    priority: 'medium',
    type: 'complaint',
    source: {
      system: 'etq',
      referenceId: 'ETQ-2025-0734',
      receivedAt: new Date('2025-01-10'),
    },
    productInfo: {
      productName: 'NanoKnife™ IRE System',
      productCode: 'IRE-NK-2000',
      productFamily: 'Interventional Oncology - Ablation',
      deviceType: 'Irreversible Electroporation System',
      regulatoryClass: 'Class III',
    },
    complaint: {
      complaintId: 'CMP-2025-04123',
      reportedDate: new Date('2025-01-08'),
      reporterType: 'healthcare_provider',
      eventDescription: 'During IRE ablation of a 2.5cm pancreatic adenocarcinoma, the system repeatedly displayed electrode positioning warnings. CT fluoroscopy confirmed correct electrode placement. The physician proceeded with treatment after multiple recalibrations.',
      patientOutcome: 'Procedure completed after delays. Patient tolerated procedure well. Scheduled for follow-up imaging.',
      deviceUsed: true,
      initialAssessment: 'Software/sensor calibration issue suspected. Clinical impact assessment needed.',
    },
    assignedTo: ['mso-002'],
    createdAt: new Date('2025-01-10'),
    updatedAt: new Date('2025-01-18'),
    dueDate: new Date('2025-01-28'),
    tags: ['IRE', 'NanoKnife', 'pancreatic', 'electrode-positioning', 'software'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Complaint escalated for evaluation',
        performedBy: 'system',
        performedAt: new Date('2025-01-10T14:00:00'),
      },
      {
        id: uuidv4(),
        type: 'status_changed',
        title: 'HHE Review Started',
        description: 'Medical Safety Officer began document review',
        performedBy: 'mso-002',
        performedAt: new Date('2025-01-18T10:00:00'),
      },
    ],
  }],
  ['ESC-2025-00878', {
    id: 'ESC-2025-00878',
    escalationNumber: 'ESC-2025-00878',
    title: 'Y-90 Radioembolization - Microsphere Clumping During Delivery',
    description: 'Report of potential Y-90 microsphere clumping observed during selective internal radiation therapy (SIRT) delivery to hepatic tumor.',
    status: 'new',
    priority: 'critical',
    type: 'adverse_event',
    source: {
      system: 'regulatory',
      referenceId: 'MDR-2025-00198',
      receivedAt: new Date('2025-01-12'),
    },
    productInfo: {
      productName: 'TheraSphere™ Y-90 Glass Microspheres',
      productCode: 'Y90-TS-40',
      productFamily: 'Interventional Oncology - Radioembolization',
      deviceType: 'Radioactive Microspheres',
      regulatoryClass: 'Class III',
    },
    complaint: {
      complaintId: 'CMP-2025-04456',
      reportedDate: new Date('2025-01-11'),
      reporterType: 'healthcare_provider',
      eventDescription: 'During Y-90 radioembolization for multifocal HCC, the interventional radiologist observed increased resistance and suspected clumping of microspheres during delivery. Fluoroscopy showed potentially non-uniform distribution. Procedure was completed with modified injection technique.',
      patientOutcome: 'Patient monitored closely post-procedure. Mild abdominal pain reported. SPECT/CT ordered to assess distribution.',
      deviceUsed: true,
      initialAssessment: 'Critical - potential radiation safety and efficacy concern. Immediate evaluation required.',
    },
    assignedTo: ['mso-001', 'mso-002', 'mso-003'],
    createdAt: new Date('2025-01-12'),
    updatedAt: new Date('2025-01-13'),
    dueDate: new Date('2025-01-19'),
    tags: ['Y-90', 'radioembolization', 'SIRT', 'microsphere-clumping', 'radiation'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Critical adverse event from regulatory report',
        performedBy: 'system',
        performedAt: new Date('2025-01-12T06:00:00'),
      },
      {
        id: uuidv4(),
        type: 'assigned',
        title: 'Emergency Team Assignment',
        description: 'Full MSO team assigned for urgent evaluation',
        performedBy: 'safety-director-001',
        performedAt: new Date('2025-01-12T07:30:00'),
      },
    ],
  }],
  ['ESC-2025-00934', {
    id: 'ESC-2025-00934',
    escalationNumber: 'ESC-2025-00934',
    title: 'Embolization Coils - Coil Migration Post-Deployment',
    description: 'Post-procedural imaging revealed migration of embolization coil from target hepatic artery branch following bland embolization for HCC.',
    status: 'assigned',
    priority: 'high',
    type: 'adverse_event',
    source: {
      system: 'etq',
      referenceId: 'ETQ-2025-0978',
      receivedAt: new Date('2025-01-19'),
    },
    productInfo: {
      productName: 'OncoCoil™ Detachable Embolization System',
      productCode: 'EMB-COIL-6',
      productFamily: 'Interventional Oncology - Embolization',
      deviceType: 'Detachable Embolization Coil',
      regulatoryClass: 'Class III',
    },
    complaint: {
      complaintId: 'CMP-2025-05067',
      reportedDate: new Date('2025-01-18'),
      reporterType: 'healthcare_provider',
      eventDescription: 'Following bland embolization of hepatic artery branch feeding HCC tumor, 24-hour post-procedure CT revealed distal migration of one 6mm embolization coil to a non-target branch. The migrated coil did not cause apparent ischemic complications.',
      patientOutcome: 'Patient asymptomatic. Close observation implemented. No intervention required for migrated coil.',
      deviceUsed: true,
      initialAssessment: 'Coil migration event requiring evaluation of deployment mechanism and patient risk.',
    },
    assignedTo: ['mso-004'],
    createdAt: new Date('2025-01-19'),
    updatedAt: new Date('2025-01-20'),
    dueDate: new Date('2025-02-02'),
    tags: ['embolization', 'coil-migration', 'hepatic', 'HCC'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Adverse event escalated from complaint',
        performedBy: 'system',
        performedAt: new Date('2025-01-19T15:00:00'),
      },
    ],
  }],
  ['ESC-2025-00901', {
    id: 'ESC-2025-00901',
    escalationNumber: 'ESC-2025-00901',
    title: 'Ablation Planning Software - Tumor Margin Calculation Error',
    description: 'Treatment planning software displayed inaccurate ablation margin predictions that did not correlate with actual ablation zone on post-procedure imaging.',
    status: 'hhe_draft',
    priority: 'medium',
    type: 'complaint',
    source: {
      system: 'etq',
      referenceId: 'ETQ-2025-0856',
      receivedAt: new Date('2025-01-14'),
    },
    productInfo: {
      productName: 'OncoVision™ Ablation Planning Software',
      productCode: 'OV-PLAN-3.2',
      productFamily: 'Interventional Oncology - Software',
      deviceType: 'Treatment Planning Software',
      regulatoryClass: 'Class II',
    },
    complaint: {
      complaintId: 'CMP-2025-04678',
      reportedDate: new Date('2025-01-13'),
      reporterType: 'healthcare_provider',
      eventDescription: 'Ablation planning software predicted 10mm circumferential margin for 2.4cm colorectal liver metastasis. Post-ablation contrast CT showed margins of only 5-7mm in two segments. Physician concerned about adequacy of treatment.',
      patientOutcome: 'Patient scheduled for close imaging surveillance. Re-treatment being considered.',
      deviceUsed: true,
      initialAssessment: 'Software algorithm accuracy concern. May affect treatment planning across procedures.',
    },
    assignedTo: ['mso-002', 'mso-005'],
    createdAt: new Date('2025-01-14'),
    updatedAt: new Date('2025-01-21'),
    dueDate: new Date('2025-01-31'),
    hheDocumentId: 'HHE-2025-00901',
    tags: ['planning-software', 'margin-calculation', 'liver-metastasis', 'software-accuracy'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Complaint escalated for software evaluation',
        performedBy: 'system',
        performedAt: new Date('2025-01-14T11:00:00'),
      },
      {
        id: uuidv4(),
        type: 'document_created',
        title: 'HHE Draft Initiated',
        description: 'HHE document generation started',
        performedBy: 'mso-002',
        performedAt: new Date('2025-01-21T09:00:00'),
      },
    ],
  }],
  ['ESC-2025-00956', {
    id: 'ESC-2025-00956',
    escalationNumber: 'ESC-2025-00956',
    title: 'Biopsy Needle - Sample Adequacy Issue in Bone Lesions',
    description: 'Multiple reports of inadequate tissue samples obtained using OncoCore biopsy needle for osseous metastatic lesion sampling.',
    status: 'new',
    priority: 'medium',
    type: 'safety_signal',
    source: {
      system: 'etq',
      referenceId: 'ETQ-2025-1045',
      receivedAt: new Date('2025-01-23'),
    },
    productInfo: {
      productName: 'OncoCore™ Bone Biopsy System',
      productCode: 'BX-BONE-11G',
      productFamily: 'Interventional Oncology - Biopsy',
      deviceType: 'Bone Biopsy Needle',
      regulatoryClass: 'Class II',
    },
    complaint: {
      complaintId: 'CMP-2025-05189',
      reportedDate: new Date('2025-01-22'),
      reporterType: 'healthcare_provider',
      eventDescription: 'Four cases reported where tissue cores obtained from vertebral and pelvic bone metastases were deemed insufficient for molecular testing despite adequate technical approach. Pathology reported fragmented samples.',
      patientOutcome: 'Patients required repeat biopsy procedures. Delays in treatment planning.',
      deviceUsed: true,
      initialAssessment: 'Sample quality trending issue. Needle design or technique evaluation required.',
    },
    assignedTo: [],
    createdAt: new Date('2025-01-23'),
    updatedAt: new Date('2025-01-23'),
    dueDate: new Date('2025-02-06'),
    tags: ['biopsy', 'bone-lesion', 'sample-adequacy', 'trending'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Trending complaint pattern identified',
        performedBy: 'system',
        performedAt: new Date('2025-01-23T13:00:00'),
      },
    ],
  }],
  ['ESC-2025-00889', {
    id: 'ESC-2025-00889',
    escalationNumber: 'ESC-2025-00889',
    title: 'Cryoablation Probe - Gas Leak During Kidney Tumor Treatment',
    description: 'Argon gas leak detected from cryoablation probe connector during renal tumor cryoablation procedure.',
    status: 'hhe_review',
    priority: 'high',
    type: 'safety_signal',
    source: {
      system: 'etq',
      referenceId: 'ETQ-2025-0812',
      receivedAt: new Date('2025-01-13'),
    },
    productInfo: {
      productName: 'CryoCare™ Cryoablation Probe',
      productCode: 'CRYO-P-17G',
      productFamily: 'Interventional Oncology - Ablation',
      deviceType: 'Cryoablation Probe',
      regulatoryClass: 'Class III',
    },
    complaint: {
      complaintId: 'CMP-2025-04523',
      reportedDate: new Date('2025-01-12'),
      reporterType: 'healthcare_provider',
      eventDescription: 'During cryoablation of 3.1cm renal cell carcinoma, the operating team detected an audible hissing sound and identified argon gas leak at the probe-console connector junction. Procedure was paused, probe replaced, and treatment completed with new probe.',
      patientOutcome: 'Procedure completed successfully with replacement probe. No patient harm.',
      deviceUsed: true,
      initialAssessment: 'Connector integrity issue. Safety review of lot and potential environmental factors required.',
    },
    assignedTo: ['mso-003', 'mso-004'],
    createdAt: new Date('2025-01-13'),
    updatedAt: new Date('2025-01-20'),
    dueDate: new Date('2025-01-27'),
    tags: ['cryoablation', 'gas-leak', 'argon', 'renal', 'connector'],
    timeline: [
      {
        id: uuidv4(),
        type: 'created',
        title: 'Escalation Created',
        description: 'Safety signal from procedure room report',
        performedBy: 'system',
        performedAt: new Date('2025-01-13T16:00:00'),
      },
      {
        id: uuidv4(),
        type: 'status_changed',
        title: 'Engineering Review Requested',
        description: 'Device returned for connector analysis',
        performedBy: 'mso-003',
        performedAt: new Date('2025-01-20T11:00:00'),
      },
    ],
  }],
]);

// Get all escalations
router.get('/', (req: Request, res: Response) => {
  let filteredEscalations = Array.from(escalations.values());

  // Apply filters
  if (req.query.status) {
    const statuses = (req.query.status as string).split(',') as EscalationStatus[];
    filteredEscalations = filteredEscalations.filter(e => statuses.includes(e.status));
  }

  if (req.query.priority) {
    const priorities = (req.query.priority as string).split(',') as EscalationPriority[];
    filteredEscalations = filteredEscalations.filter(e => priorities.includes(e.priority));
  }

  if (req.query.assignedTo) {
    filteredEscalations = filteredEscalations.filter(e => 
      e.assignedTo.includes(req.query.assignedTo as string)
    );
  }

  // Sort by priority and date
  filteredEscalations.sort((a, b) => {
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (priorityDiff !== 0) return priorityDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  res.json({
    success: true,
    data: filteredEscalations,
    metadata: { total: filteredEscalations.length },
  });
});

// Get escalation by ID
router.get('/:id', (req: Request, res: Response) => {
  const escalation = escalations.get(req.params.id);
  if (!escalation) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Escalation not found' },
    });
  }
  res.json({ success: true, data: escalation });
});

// Get escalation statistics
router.get('/stats/summary', (_req: Request, res: Response) => {
  const allEscalations = Array.from(escalations.values());
  
  const byStatus: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  
  allEscalations.forEach(e => {
    byStatus[e.status] = (byStatus[e.status] || 0) + 1;
    byPriority[e.priority] = (byPriority[e.priority] || 0) + 1;
  });

  const now = new Date();
  const overdueCount = allEscalations.filter(e => 
    new Date(e.dueDate) < now && !['closed', 'hhe_approved'].includes(e.status)
  ).length;

  const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const dueThisWeek = allEscalations.filter(e => 
    new Date(e.dueDate) <= weekFromNow && 
    new Date(e.dueDate) >= now &&
    !['closed', 'hhe_approved'].includes(e.status)
  ).length;

  res.json({
    success: true,
    data: {
      total: allEscalations.length,
      byStatus,
      byPriority,
      overdueCount,
      dueThisWeek,
      averageResolutionTime: 12, // days (mock)
    },
  });
});

// Update escalation status
router.put('/:id/status', (req: Request, res: Response) => {
  const escalation = escalations.get(req.params.id);
  if (!escalation) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Escalation not found' },
    });
  }

  escalation.status = req.body.status;
  escalation.updatedAt = new Date();
  escalation.timeline.push({
    id: uuidv4(),
    type: 'status_changed',
    title: 'Status Updated',
    description: `Status changed to ${req.body.status}`,
    performedBy: req.body.changedBy,
    performedAt: new Date(),
  });

  escalations.set(req.params.id, escalation);
  res.json({ success: true, data: escalation });
});

// Assign escalation
router.put('/:id/assign', (req: Request, res: Response) => {
  const escalation = escalations.get(req.params.id);
  if (!escalation) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Escalation not found' },
    });
  }

  escalation.assignedTo = req.body.assignedTo;
  escalation.status = 'assigned';
  escalation.updatedAt = new Date();
  escalation.timeline.push({
    id: uuidv4(),
    type: 'assigned',
    title: 'Assigned',
    description: `Assigned to ${req.body.assignedTo.join(', ')}`,
    performedBy: req.body.assignedBy,
    performedAt: new Date(),
  });

  escalations.set(req.params.id, escalation);
  res.json({ success: true, data: escalation });
});

// Link HHE document to escalation
router.put('/:id/link-hhe', (req: Request, res: Response) => {
  const escalation = escalations.get(req.params.id);
  if (!escalation) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Escalation not found' },
    });
  }

  escalation.hheDocumentId = req.body.hheDocumentId;
  escalation.status = 'hhe_draft';
  escalation.updatedAt = new Date();
  escalation.timeline.push({
    id: uuidv4(),
    type: 'document_created',
    title: 'HHE Document Created',
    description: `HHE document ${req.body.hheDocumentId} linked`,
    performedBy: req.body.createdBy || 'system',
    performedAt: new Date(),
  });

  escalations.set(req.params.id, escalation);
  res.json({ success: true, data: escalation });
});

export { router as escalationsRouter };
