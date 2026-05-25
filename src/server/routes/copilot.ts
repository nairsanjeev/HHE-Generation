// CopilotKit API Routes
import { Router, Request, Response } from 'express';
import { getHHEOrchestrator } from '../../agents/orchestrator.js';
import { getAzureOpenAIService } from '../../services/azureOpenAIService.js';

const router = Router();

// CopilotKit runtime endpoint - handles the CopilotKit protocol
router.post('/', async (req: Request, res: Response) => {
  try {
    const { messages, actions } = req.body;
    const openAIService = getAzureOpenAIService();

    // Build system message for HHE context
    const systemMessage = {
      role: 'system' as const,
      content: `You are an AI assistant helping Medical Safety Officers (MSOs) at Zava create and refine Health Hazard Evaluation (HHE) documents for Interventional Oncology products.

Your capabilities:
1. Help refine and improve HHE document sections
2. Provide clinical context and regulatory guidance
3. Suggest improvements based on best practices
4. Answer questions about the document content
5. Help with medical terminology and standards

Be professional, accurate, and focused on patient safety. When asked to refine content, provide the improved text directly.`,
    };

    // Extract just the messages from CopilotKit format
    const chatMessages = [
      systemMessage,
      ...(messages || []).map((m: any) => ({
        role: m.role || 'user',
        content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content),
      })),
    ];

    const response = await openAIService.chat(chatMessages, {
      temperature: 0.4,
      maxTokens: 2000,
    });

    // Return in CopilotKit expected format
    res.json({
      id: `chatcmpl-${Date.now()}`,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model: 'gpt-4',
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: response.content,
        },
        finish_reason: 'stop',
      }],
      usage: response.usage,
    });
  } catch (error) {
    console.error('Copilot runtime error:', error);
    res.status(500).json({
      error: { message: 'Failed to process request' },
    });
  }
});

// CopilotKit chat endpoint
router.post('/chat', async (req: Request, res: Response) => {
  try {
    const { messages, documentContext } = req.body;
    const openAIService = getAzureOpenAIService();

    // Build system context based on document state
    const systemMessage = {
      role: 'system' as const,
      content: `You are an AI assistant helping Medical Safety Officers (MSOs) at Zava create and refine Health Hazard Evaluation (HHE) documents for Interventional Oncology products.

Your capabilities:
1. Help refine and improve HHE document sections
2. Provide clinical context and regulatory guidance
3. Suggest improvements based on best practices
4. Answer questions about the document content
5. Help with medical terminology and standards

${documentContext ? `Current document context:\n${documentContext}` : ''}

Be professional, accurate, and focused on patient safety. Always cite sources when providing clinical information. When asked to improve a section, provide the complete improved text that can be directly used.`,
    };

    const chatMessages = [
      systemMessage,
      ...(messages || []).map((m: any) => ({
        role: m.role,
        content: m.content,
      })),
    ];

    const response = await openAIService.chat(chatMessages, {
      temperature: 0.4,
      maxTokens: 2000,
    });

    // Return response in format expected by AIChatPanel
    res.json({
      response: response.content,
      success: true,
    });
  } catch (error) {
    console.error('Copilot chat error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'CHAT_ERROR', message: 'Failed to process chat request' },
    });
  }
});

// CopilotKit action: Refine section
router.post('/actions/refine-section', async (req: Request, res: Response) => {
  try {
    const { sectionId, sectionContent, instruction, documentContext } = req.body;
    const openAIService = getAzureOpenAIService();

    const prompt = `You are refining a section of an HHE document for Zava Interventional Oncology.

Section: ${sectionId}
Current Content:
${sectionContent}

User Instruction: ${instruction}

Document Context:
${JSON.stringify(documentContext, null, 2)}

Please provide the refined content that addresses the user's instruction while maintaining:
- Professional medical-regulatory tone
- Factual accuracy
- Proper structure and formatting
- Regulatory compliance

Respond with ONLY the refined content, no explanations.`;

    const response = await openAIService.chat([
      { role: 'system', content: 'You are an expert medical writer specializing in regulatory documentation.' },
      { role: 'user', content: prompt },
    ], {
      temperature: 0.3,
      maxTokens: 3000,
    });

    res.json({
      success: true,
      data: {
        refinedContent: response.content,
        sectionId,
      },
    });
  } catch (error) {
    console.error('Refine section error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'REFINE_ERROR', message: 'Failed to refine section' },
    });
  }
});

// CopilotKit action: Suggest improvements
router.post('/actions/suggest-improvements', async (req: Request, res: Response) => {
  try {
    const { sectionId, sectionContent, documentContext } = req.body;
    const openAIService = getAzureOpenAIService();

    const prompt = `Analyze this HHE document section and provide specific improvement suggestions.

Section: ${sectionId}
Content:
${sectionContent}

Document Context:
${JSON.stringify(documentContext, null, 2)}

Provide 3-5 specific, actionable suggestions to improve:
1. Clinical accuracy
2. Regulatory compliance
3. Clarity and readability
4. Completeness
5. Evidence support

Format as a JSON array of suggestions:
[
  {
    "type": "clinical|regulatory|clarity|completeness|evidence",
    "suggestion": "The specific suggestion",
    "priority": "high|medium|low",
    "location": "Where in the text this applies"
  }
]`;

    const response = await openAIService.chat([
      { role: 'system', content: 'You are a regulatory affairs expert reviewing HHE documents.' },
      { role: 'user', content: prompt },
    ], {
      temperature: 0.4,
      maxTokens: 2000,
    });

    let suggestions = [];
    try {
      suggestions = JSON.parse(response.content);
    } catch {
      suggestions = [{ type: 'general', suggestion: response.content, priority: 'medium', location: 'general' }];
    }

    res.json({
      success: true,
      data: {
        suggestions,
        sectionId,
      },
    });
  } catch (error) {
    console.error('Suggest improvements error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SUGGEST_ERROR', message: 'Failed to generate suggestions' },
    });
  }
});

// CopilotKit action: Generate section content
router.post('/actions/generate-section', async (req: Request, res: Response) => {
  try {
    const { sectionId, prompt, documentContext, escalation } = req.body;
    const orchestrator = getHHEOrchestrator();

    // Use the appropriate agent based on section
    const agentMap: Record<string, string> = {
      issueDescription: 'issue_description',
      clinicalContext: 'clinical_context',
      contraindications: 'ifu',
      cautionsAndWarnings: 'ifu',
      directClinicalConsequences: 'direct_consequence',
      relevantClinicalFacts: 'clinical_text',
      medicalJudgment: 'relevance_filtering',
    };

    const openAIService = getAzureOpenAIService();
    
    const systemPrompt = `You are generating content for the ${sectionId} section of an HHE document.

Document Context:
${JSON.stringify(documentContext, null, 2)}

Generate professional, accurate content for this section based on the provided context and user instructions.`;

    const response = await openAIService.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt },
    ], {
      temperature: 0.3,
      maxTokens: 3000,
    });

    res.json({
      success: true,
      data: {
        content: response.content,
        sectionId,
        aiGenerated: true,
      },
    });
  } catch (error) {
    console.error('Generate section error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'GENERATE_ERROR', message: 'Failed to generate section content' },
    });
  }
});

// CopilotKit action: Answer question about document
router.post('/actions/answer-question', async (req: Request, res: Response) => {
  try {
    const { question, documentContext } = req.body;
    const openAIService = getAzureOpenAIService();

    const prompt = `Based on the HHE document context provided, answer the following question:

Document Context:
${JSON.stringify(documentContext, null, 2)}

Question: ${question}

Provide a clear, accurate answer based on the document content. If the answer is not found in the document, indicate this clearly.`;

    const response = await openAIService.chat([
      { role: 'system', content: 'You are an expert assistant helping MSOs understand HHE documents.' },
      { role: 'user', content: prompt },
    ], {
      temperature: 0.3,
      maxTokens: 1500,
    });

    res.json({
      success: true,
      data: {
        answer: response.content,
      },
    });
  } catch (error) {
    console.error('Answer question error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'ANSWER_ERROR', message: 'Failed to answer question' },
    });
  }
});

// CopilotKit action: Check compliance
router.post('/actions/check-compliance', async (req: Request, res: Response) => {
  try {
    const { documentContent } = req.body;
    const openAIService = getAzureOpenAIService();

    const prompt = `Review this HHE document for regulatory compliance and completeness.

Document Content:
${JSON.stringify(documentContent, null, 2)}

Check for:
1. Required sections presence (Issue Description, Clinical Context, Contraindications, Cautions/Warnings, Direct Consequences, Indirect Consequences, Clinical Fact-Finding, Harm Analysis, Medical Judgment, Public Health Impact, Conclusion)
2. Proper risk assessment methodology
3. Evidence-based conclusions
4. Clear recommendations
5. Appropriate citations

Provide a compliance report as JSON:
{
  "overallScore": number (0-100),
  "status": "compliant|needs_review|non_compliant",
  "missingSections": ["section names"],
  "issues": [
    {
      "section": "section name",
      "issue": "description",
      "severity": "high|medium|low",
      "recommendation": "how to fix"
    }
  ],
  "summary": "brief summary"
}`;

    const response = await openAIService.chat([
      { role: 'system', content: 'You are a regulatory compliance expert for medical device documentation.' },
      { role: 'user', content: prompt },
    ], {
      temperature: 0.2,
      maxTokens: 2000,
    });

    let complianceReport;
    try {
      complianceReport = JSON.parse(response.content);
    } catch {
      complianceReport = {
        overallScore: 70,
        status: 'needs_review',
        missingSections: [],
        issues: [],
        summary: response.content,
      };
    }

    res.json({
      success: true,
      data: complianceReport,
    });
  } catch (error) {
    console.error('Compliance check error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'COMPLIANCE_ERROR', message: 'Failed to check compliance' },
    });
  }
});

export { router as copilotRouter };
