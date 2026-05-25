// HHE Document Template Management Routes
import { Router, Request, Response } from 'express';
import { HHEDocumentTemplate, HHETemplateSectionInstruction } from '../../types/index.js';
import * as fs from 'fs';
import * as path from 'path';

const router = Router();

// File path for persisting templates
const TEMPLATES_FILE = path.join(process.cwd(), 'data', 'hhe-templates.json');

// Default Long Form HHE Template with section instructions
const defaultLongFormTemplate: HHEDocumentTemplate = {
  id: 'template-long-form-default',
  name: 'Long Form HHE',
  type: 'long_form',
  description: 'Comprehensive Health Hazard Evaluation template for detailed assessment of medical device safety concerns.',
  applicableProductFamilies: ['All'],
  version: '1.0',
  createdBy: 'system',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  isActive: true,
  isDefault: true,
  sections: [
    {
      sectionKey: 'populationAtRisk',
      sectionTitle: 'Segment of Population at Risk',
      order: 1,
      isRequired: true,
      isEnabled: true,
      instructions: 'Identify and characterize the specific populations that may be at risk from exposure to the product or its deficiency.',
      guidingQuestions: [
        'Are there specific clinical conditions that may render a person more susceptible to experience harm on exposure to the product?',
        'Are there any existing conditions of the patients or other persons that could contribute to a clinical situation that could expose humans to a risk of harm?',
        'What is the severity of the harm to various segments of the population that may be exposed to the product?',
        'List any specific populations identified (e.g., infants, elderly, pregnant women, critically ill patients, immunocompromised)',
        'What is the degree of severity of the health hazard to which the population at risk would be exposed?'
      ],
      requiredFields: ['populationDescription', 'susceptibilityFactors', 'severityAssessment'],
      examples: 'Example: Immunocompromised patients undergoing ablation therapy may be at higher risk of infection-related complications.',
      aiPromptGuidance: 'Analyze the patient population characteristics and identify vulnerability factors. Consider age, comorbidities, immune status, and clinical setting.'
    },
    {
      sectionKey: 'potentialHarms',
      sectionTitle: 'Potential Harms',
      order: 2,
      isRequired: true,
      isEnabled: true,
      instructions: 'Document all potential harms that could result from the identified issue, including both direct and indirect consequences.',
      guidingQuestions: [
        'What are the immediate physical harms that could occur?',
        'What are the potential long-term health consequences?',
        'Are there psychological or emotional harms to consider?',
        'What is the probability of each harm occurring?',
        'What is the severity classification for each identified harm?'
      ],
      requiredFields: ['harmDescription', 'probability', 'severity'],
      examples: 'Example: Thermal injury (burn) - Probability: Moderate, Severity: Serious',
      aiPromptGuidance: 'Enumerate potential harms using IMDRF harm categories. Assess probability and severity using ISO 14971 risk assessment methodology.'
    },
    {
      sectionKey: 'clinicalUseContext',
      sectionTitle: 'Clinical Use Context',
      order: 3,
      isRequired: true,
      isEnabled: true,
      instructions: 'Provide reference context for the current expectations of the clinical use of the product or changes in medical practice related to the disease state for which the product is being used.',
      guidingQuestions: [
        'What is the intended clinical use of the device?',
        'What is the current standard of care for this indication?',
        'Have there been recent changes in medical practice that affect device use?',
        'What clinical setting is the device typically used in?',
        'What is the typical patient journey involving this device?'
      ],
      requiredFields: ['intendedUse', 'standardOfCare', 'clinicalSetting'],
      examples: 'Example: The NeuWave™ Ablation System is used for percutaneous microwave ablation of soft tissue, typically in interventional radiology suites under CT or ultrasound guidance.',
      aiPromptGuidance: 'Reference current clinical guidelines (NCCN, SIR) and describe the procedural context. Include any recent evolution in treatment protocols.'
    },
    {
      sectionKey: 'relatedClinicalFactors',
      sectionTitle: 'Related Clinical Factors',
      order: 4,
      isRequired: true,
      isEnabled: true,
      instructions: 'Document clinical factors that may influence the occurrence or severity of the identified issue.',
      guidingQuestions: [
        'Is the product deficiency easily detected prior to use?',
        'Are there standard clinical practices that will mitigate or aggravate the condition (e.g., interaction with other devices or changes in practice since product introduction)?',
        'Was the product used according to labeling instructions?',
        'Are mitigating factors such as adequate labeling, alarm features, established professional standards, and specified conditions for use, and adequate patient monitoring present?',
        'Include a statement specifying if the issue can be recognized by the user and how easy it will be to detect.',
        'Include the context of the environment in which the device is used.'
      ],
      requiredFields: ['detectability', 'mitigatingFactors', 'labelingCompliance'],
      examples: 'Example: The antenna connection issue is not readily detectable during routine pre-procedural checks as the visual indicator may appear normal.',
      aiPromptGuidance: 'Consider the total clinical system within which the device is used, including transport, hospital use, home use, backup systems, interaction with other devices.'
    },
    {
      sectionKey: 'riskAssessmentContext',
      sectionTitle: 'Risk Assessment Context',
      order: 5,
      isRequired: true,
      isEnabled: true,
      instructions: 'The risk assessment and the loss-of-benefit assessment should be conducted considering the total clinical system within which the device is used.',
      guidingQuestions: [
        'What is the total clinical system context for risk assessment?',
        'How does this device interact with other devices and systems?',
        'What is the impact of multiple device environments or multiple device use?',
        'What backup systems are available?',
        'How is the device used across different settings (transport, hospital, home)?'
      ],
      requiredFields: ['systemContext', 'deviceInteractions', 'backupSystems'],
      aiPromptGuidance: 'Apply ISO 14971 risk management framework. Consider the entire use environment and potential failure cascades.'
    },
    {
      sectionKey: 'directConsequences',
      sectionTitle: 'Specific Direct Consequences',
      order: 6,
      isRequired: true,
      isEnabled: true,
      instructions: 'Specify injuries or illnesses that may result from use of or exposure to the device. Describe what are the consequences (immediate or long-range) that might result from use.',
      guidingQuestions: [
        'What immediate injuries could occur?',
        'What long-range health consequences might develop?',
        'Are there any delayed manifestations of harm?',
        'What is the reversibility of the consequences?',
        'What medical interventions would be required to address the consequences?'
      ],
      requiredFields: ['immediateConsequences', 'longTermConsequences', 'medicalIntervention'],
      examples: 'Example: Immediate - Thermal tissue damage at ablation site. Long-range - Potential for incomplete tumor treatment requiring additional intervention.',
      aiPromptGuidance: 'Categorize consequences by timeline (immediate, short-term, long-term) and severity. Include CTCAE grading where applicable.'
    },
    {
      sectionKey: 'indirectConsequences',
      sectionTitle: 'Indirect Clinical Consequences',
      order: 7,
      isRequired: true,
      isEnabled: true,
      instructions: 'Document consequences that are not directly caused by the device issue but may result from the clinical situation it creates.',
      guidingQuestions: [
        'What downstream effects on treatment plans may occur?',
        'Are there psychological impacts on patients?',
        'What is the impact on healthcare system resources?',
        'Could there be delayed complications?',
        'What is the effect on patient quality of life?'
      ],
      requiredFields: ['treatmentImpact', 'psychologicalImpact', 'systemImpact'],
      aiPromptGuidance: 'Consider the ripple effects beyond the immediate clinical event. Include impact on subsequent care decisions and patient outcomes.'
    },
    {
      sectionKey: 'harmAnalysis',
      sectionTitle: 'Harm Analysis',
      order: 8,
      isRequired: true,
      isEnabled: true,
      instructions: 'Conduct a formal harm analysis using established risk assessment methodology.',
      guidingQuestions: [
        'What is the probability of occurrence (P1-P5)?',
        'What is the severity of harm (S1-S5)?',
        'What is the detectability rating?',
        'What is the calculated Risk Priority Number (RPN)?',
        'What risk controls are in place or recommended?'
      ],
      requiredFields: ['probability', 'severity', 'riskPriorityNumber', 'riskControls'],
      aiPromptGuidance: 'Apply ISO 14971 methodology. Use FMEA approach where appropriate. Document risk acceptability determination.'
    },
    {
      sectionKey: 'medicalJudgment',
      sectionTitle: 'Medical Judgment',
      order: 9,
      isRequired: true,
      isEnabled: true,
      instructions: 'Provide clinical reasoning and expert medical judgment on the overall health hazard.',
      guidingQuestions: [
        'What is the clinical significance of the identified issue?',
        'How does this compare to baseline procedural risks?',
        'What is the expert opinion on patient impact?',
        'Are there alternative treatments available?',
        'What is the recommended clinical response?'
      ],
      requiredFields: ['clinicalSignificance', 'expertOpinion', 'recommendations'],
      aiPromptGuidance: 'Synthesize clinical evidence and expert input. Provide balanced assessment considering benefits and risks.'
    },
    {
      sectionKey: 'publicHealthImpact',
      sectionTitle: 'Public Health Impact',
      order: 10,
      isRequired: true,
      isEnabled: true,
      instructions: 'Assess the broader public health implications of the identified issue.',
      guidingQuestions: [
        'What is the estimated size of the affected population?',
        'What is the geographic distribution of impact?',
        'What are the healthcare system burden implications?',
        'Are there epidemiological trends to consider?',
        'What is the societal cost implication?'
      ],
      requiredFields: ['populationSize', 'geographicDistribution', 'systemBurden'],
      aiPromptGuidance: 'Estimate exposure based on device distribution data. Calculate population-level risk metrics.'
    },
    {
      sectionKey: 'conclusion',
      sectionTitle: 'Conclusion and Recommendations',
      order: 11,
      isRequired: true,
      isEnabled: true,
      instructions: 'Summarize findings and provide clear recommendations for action.',
      guidingQuestions: [
        'What is the overall health hazard classification?',
        'What regulatory actions are recommended?',
        'What field actions should be considered?',
        'What is the recommended communication strategy?',
        'What follow-up actions are needed?'
      ],
      requiredFields: ['hazardClassification', 'regulatoryRecommendations', 'fieldActions'],
      aiPromptGuidance: 'Ensure alignment with FDA guidance and internal policies. Provide clear, actionable recommendations.'
    }
  ]
};

// Short Form HHE Template
const defaultShortFormTemplate: HHEDocumentTemplate = {
  id: 'template-short-form-default',
  name: 'Short Form HHE',
  type: 'short_form',
  description: 'Abbreviated Health Hazard Evaluation for lower-risk issues requiring expedited assessment.',
  applicableProductFamilies: ['All'],
  version: '1.0',
  createdBy: 'system',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  isActive: true,
  isDefault: false,
  sections: [
    {
      sectionKey: 'issueDescription',
      sectionTitle: 'Issue Description',
      order: 1,
      isRequired: true,
      isEnabled: true,
      instructions: 'Provide a concise description of the reported issue.',
      guidingQuestions: [
        'What is the nature of the device issue?',
        'When and how was the issue discovered?',
        'What is the scope of the issue?'
      ],
      requiredFields: ['issueDescription', 'discoveryContext'],
      aiPromptGuidance: 'Summarize the complaint concisely. Focus on key facts.'
    },
    {
      sectionKey: 'riskSummary',
      sectionTitle: 'Risk Summary',
      order: 2,
      isRequired: true,
      isEnabled: true,
      instructions: 'Provide a brief risk assessment summary.',
      guidingQuestions: [
        'What is the probability of harm?',
        'What is the severity if harm occurs?',
        'What is the overall risk classification?'
      ],
      requiredFields: ['probability', 'severity', 'riskClassification'],
      aiPromptGuidance: 'Apply abbreviated risk assessment. Classify using standard categories.'
    },
    {
      sectionKey: 'conclusion',
      sectionTitle: 'Conclusion',
      order: 3,
      isRequired: true,
      isEnabled: true,
      instructions: 'Provide brief conclusion and recommended action.',
      guidingQuestions: [
        'What is the recommended disposition?',
        'Are any follow-up actions needed?'
      ],
      requiredFields: ['recommendation', 'followUp'],
      aiPromptGuidance: 'Provide clear, actionable recommendation.'
    }
  ]
};

// In-memory storage with persistence
let templates: HHEDocumentTemplate[] = [];

// Load templates from file
function loadTemplates(): void {
  try {
    if (fs.existsSync(TEMPLATES_FILE)) {
      const data = fs.readFileSync(TEMPLATES_FILE, 'utf-8');
      templates = JSON.parse(data);
      console.log(`Loaded ${templates.length} HHE templates from storage`);
    } else {
      // Initialize with default templates
      templates = [defaultLongFormTemplate, defaultShortFormTemplate];
      saveTemplates();
      console.log('Initialized default HHE templates');
    }
  } catch (error) {
    console.error('Error loading templates:', error);
    templates = [defaultLongFormTemplate, defaultShortFormTemplate];
  }
}

// Save templates to file
function saveTemplates(): void {
  try {
    const dir = path.dirname(TEMPLATES_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(TEMPLATES_FILE, JSON.stringify(templates, null, 2));
  } catch (error) {
    console.error('Error saving templates:', error);
  }
}

// Initialize on module load
loadTemplates();

// GET all templates
router.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: templates.filter(t => t.isActive)
  });
});

// GET all templates including inactive
router.get('/all', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: templates
  });
});

// GET template by ID
router.get('/:id', (req: Request, res: Response) => {
  const template = templates.find(t => t.id === req.params.id);
  if (!template) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Template not found' }
    });
  }
  res.json({ success: true, data: template });
});

// GET default template for a type
router.get('/default/:type', (req: Request, res: Response) => {
  const template = templates.find(t => t.type === req.params.type && t.isDefault && t.isActive);
  if (!template) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Default template not found for type' }
    });
  }
  res.json({ success: true, data: template });
});

// POST create new template
router.post('/', (req: Request, res: Response) => {
  const newTemplate: HHEDocumentTemplate = {
    ...req.body,
    id: `template-${Date.now()}`,
    createdAt: new Date(),
    updatedAt: new Date(),
    version: '1.0'
  };
  
  templates.push(newTemplate);
  saveTemplates();
  
  res.status(201).json({ success: true, data: newTemplate });
});

// PUT update template
router.put('/:id', (req: Request, res: Response) => {
  const index = templates.findIndex(t => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Template not found' }
    });
  }
  
  templates[index] = {
    ...templates[index],
    ...req.body,
    id: req.params.id,
    updatedAt: new Date()
  };
  
  saveTemplates();
  res.json({ success: true, data: templates[index] });
});

// PATCH update template sections
router.patch('/:id/sections', (req: Request, res: Response) => {
  const index = templates.findIndex(t => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Template not found' }
    });
  }
  
  const { sections } = req.body;
  templates[index].sections = sections;
  templates[index].updatedAt = new Date();
  
  saveTemplates();
  res.json({ success: true, data: templates[index] });
});

// DELETE template (soft delete)
router.delete('/:id', (req: Request, res: Response) => {
  const index = templates.findIndex(t => t.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Template not found' }
    });
  }
  
  // Soft delete
  templates[index].isActive = false;
  templates[index].updatedAt = new Date();
  
  saveTemplates();
  res.json({ success: true, message: 'Template deleted' });
});

// POST duplicate template
router.post('/:id/duplicate', (req: Request, res: Response) => {
  const template = templates.find(t => t.id === req.params.id);
  if (!template) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Template not found' }
    });
  }
  
  const duplicatedTemplate: HHEDocumentTemplate = {
    ...template,
    id: `template-${Date.now()}`,
    name: `${template.name} (Copy)`,
    isDefault: false,
    createdAt: new Date(),
    updatedAt: new Date()
  };
  
  templates.push(duplicatedTemplate);
  saveTemplates();
  
  res.status(201).json({ success: true, data: duplicatedTemplate });
});

// POST set as default
router.post('/:id/set-default', (req: Request, res: Response) => {
  const template = templates.find(t => t.id === req.params.id);
  if (!template) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Template not found' }
    });
  }
  
  // Remove default from other templates of same type
  templates.forEach(t => {
    if (t.type === template.type) {
      t.isDefault = false;
    }
  });
  
  template.isDefault = true;
  template.updatedAt = new Date();
  
  saveTemplates();
  res.json({ success: true, data: template });
});

export default router;
