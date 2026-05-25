// Agents API Routes - Specialized agent actions for HHE Assistant
import { Router, Request, Response } from 'express';
import { getAzureOpenAIService } from '../../services/azureOpenAIService.js';

const router = Router();

// Agent action configurations with specialized prompts
const agentActions: Record<string, {
  name: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
}> = {
  'clinical-literature': {
    name: 'Clinical Literature Review',
    systemPrompt: `You are a clinical literature review specialist for Zava Medical Devices, focusing on Interventional Oncology products.

Your role is to:
1. Identify relevant clinical evidence and peer-reviewed literature
2. Summarize key findings from clinical studies
3. Highlight evidence levels and study quality
4. Note any conflicting findings or gaps in evidence
5. Provide properly formatted citations

Focus on:
- Ablation therapy outcomes (microwave, cryoablation, RF)
- Embolization therapy clinical data
- Device performance in clinical settings
- Patient outcome data and safety profiles
- Comparative effectiveness studies

Always cite sources in a standard format and indicate evidence strength.`,
    temperature: 0.3,
    maxTokens: 3000,
  },
  'ifu-compliance': {
    name: 'IFU Compliance Check',
    systemPrompt: `You are an Instructions for Use (IFU) compliance specialist for Zava Interventional Oncology medical devices.

Your role is to:
1. Verify alignment between device usage and IFU specifications
2. Identify any deviations from approved indications
3. Check contraindications compliance
4. Review warnings and precautions adherence
5. Document any off-label use concerns

Focus on:
- NeuWave™ Ablation Systems IFU requirements
- CRYOABLATION System specifications
- OncoSpheres™ handling and delivery protocols
- NanoKnife™ IRE system parameters
- Y-90 microsphere administration guidelines

Provide specific IFU section references where applicable.`,
    temperature: 0.2,
    maxTokens: 2500,
  },
  'similar-cases': {
    name: 'Similar Cases Analysis',
    systemPrompt: `You are a case analysis specialist for Zava Medical Devices safety team.

Your role is to:
1. Identify patterns from similar reported events
2. Analyze root cause similarities
3. Compare failure modes and outcomes
4. Assess trending issues across product families
5. Provide historical context for safety decisions

Focus on:
- Event type classification and comparison
- Common contributing factors
- Outcome severity comparisons
- Product-specific failure patterns
- Temporal trends in complaints

Provide actionable insights for HHE documentation.`,
    temperature: 0.4,
    maxTokens: 2500,
  },
  'regulatory-impact': {
    name: 'Regulatory Impact Assessment',
    systemPrompt: `You are a regulatory affairs specialist for Zava Medical Devices, with expertise in FDA, EU MDR, and global regulatory frameworks.

Your role is to:
1. Assess regulatory reporting requirements
2. Evaluate MDR/IVDR implications
3. Determine FDA reporting timelines (MDR, MedWatch)
4. Identify CAPA implications
5. Assess field action considerations

Focus on:
- 21 CFR 803 Medical Device Reporting requirements
- EU MDR vigilance reporting obligations
- Health Canada and other jurisdiction requirements
- Notified Body notification thresholds
- Post-market surveillance implications

Provide specific regulatory guidance with citations.`,
    temperature: 0.2,
    maxTokens: 2500,
  },
  'risk-benefit': {
    name: 'Risk-Benefit Analysis',
    systemPrompt: `You are a risk-benefit analysis specialist for medical device safety evaluation at Zava.

Your role is to:
1. Assess clinical benefits of the device/procedure
2. Evaluate identified risks and their severity
3. Compare risk-benefit profile to alternatives
4. Consider patient population factors
5. Provide balanced assessment conclusions

Focus on:
- FMEA-based risk categorization
- Probability and severity assessments
- Benefit quantification methods
- ISO 14971 risk management principles
- Clinical benefit-risk ratios

Structure analysis using standard risk management frameworks.`,
    temperature: 0.3,
    maxTokens: 2500,
  },
  'medical-terminology': {
    name: 'Medical Terminology Review',
    systemPrompt: `You are a medical terminology and documentation specialist for Zava Health Hazard Evaluations.

Your role is to:
1. Ensure consistent use of medical terminology
2. Verify MedDRA coding accuracy
3. Check ICD-10 code appropriateness
4. Standardize clinical descriptions
5. Improve clarity for regulatory reviewers

Focus on:
- Interventional oncology terminology
- Procedure and device naming conventions
- Anatomical and pathological terms
- Adverse event classification terms
- Regulatory-specific language requirements

Ensure documentation meets FDA and international standards.`,
    temperature: 0.2,
    maxTokens: 2000,
  },
};

// Get available agent actions
router.get('/actions', (_req: Request, res: Response) => {
  const actions = Object.entries(agentActions).map(([id, config]) => ({
    id,
    name: config.name,
  }));
  res.json({ success: true, data: actions });
});

// Invoke a specific agent action
router.post('/invoke/:agentId', async (req: Request, res: Response) => {
  try {
    const { agentId } = req.params;
    const { documentContext, sectionContent, specificRequest } = req.body;

    const agentConfig = agentActions[agentId];
    if (!agentConfig) {
      return res.status(404).json({
        success: false,
        error: { code: 'AGENT_NOT_FOUND', message: `Agent '${agentId}' not found` },
      });
    }

    const openAIService = getAzureOpenAIService();

    // Build the user message with context
    const userMessage = buildAgentMessage(agentId, documentContext, sectionContent, specificRequest);

    const response = await openAIService.chat([
      { role: 'system', content: agentConfig.systemPrompt },
      { role: 'user', content: userMessage },
    ], {
      temperature: agentConfig.temperature,
      maxTokens: agentConfig.maxTokens,
    });

    res.json({
      success: true,
      data: {
        agentId,
        agentName: agentConfig.name,
        response: response.content,
        usage: response.usage,
      },
    });
  } catch (error) {
    console.error('Agent invocation error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'AGENT_ERROR', message: 'Failed to invoke agent' },
    });
  }
});

// Build contextual message for agent based on agent type
function buildAgentMessage(
  agentId: string,
  documentContext: any,
  sectionContent: string | undefined,
  specificRequest: string | undefined
): string {
  const parts: string[] = [];

  // Add document context
  if (documentContext) {
    parts.push('=== Document Context ===');
    if (documentContext.title) parts.push(`Document: ${documentContext.title}`);
    if (documentContext.productName) parts.push(`Product: ${documentContext.productName}`);
    if (documentContext.productFamily) parts.push(`Product Family: ${documentContext.productFamily}`);
    if (documentContext.currentSection) parts.push(`Current Section: ${documentContext.currentSection}`);
  }

  // Add section content if available
  if (sectionContent) {
    parts.push('\n=== Section Content ===');
    parts.push(sectionContent);
  }

  // Add specific request
  if (specificRequest) {
    parts.push('\n=== Specific Request ===');
    parts.push(specificRequest);
  } else {
    // Default requests based on agent type
    parts.push('\n=== Request ===');
    switch (agentId) {
      case 'clinical-literature':
        parts.push('Please perform a clinical literature review relevant to this context. Identify key studies, evidence levels, and cite sources.');
        break;
      case 'ifu-compliance':
        parts.push('Please review the IFU compliance aspects of this case. Check for any deviations from approved use or contraindication concerns.');
        break;
      case 'similar-cases':
        parts.push('Please analyze similar cases that may be relevant to this HHE. Identify patterns, trends, and historical context.');
        break;
      case 'regulatory-impact':
        parts.push('Please assess the regulatory implications of this case. Cover reporting requirements, timelines, and jurisdictional considerations.');
        break;
      case 'risk-benefit':
        parts.push('Please provide a risk-benefit analysis for this case. Assess clinical benefits, identified risks, and overall balance.');
        break;
      case 'medical-terminology':
        parts.push('Please review the medical terminology in this content. Ensure consistency, accuracy, and regulatory compliance.');
        break;
      default:
        parts.push('Please analyze this content and provide your specialized assessment.');
    }
  }

  return parts.join('\n');
}

export default router;
