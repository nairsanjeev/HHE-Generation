// Settings API Routes
import { Router, Request, Response } from 'express';
import { 
  AVAILABLE_MODELS, 
  getModelSettings, 
  setModelSettings 
} from '../../services/azureOpenAIService.js';

const router = Router();

// Get available models
router.get('/models', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      availableModels: AVAILABLE_MODELS,
      currentSettings: getModelSettings(),
    },
  });
});

// Update model settings
router.put('/models', (req: Request, res: Response) => {
  try {
    const { selectedModel, fallbackModel, enableFallback } = req.body;
    
    // Validate model IDs
    if (selectedModel && !AVAILABLE_MODELS.find(m => m.id === selectedModel)) {
      return res.status(400).json({
        success: false,
        error: { message: `Invalid model: ${selectedModel}` },
      });
    }
    
    if (fallbackModel && !AVAILABLE_MODELS.find(m => m.id === fallbackModel)) {
      return res.status(400).json({
        success: false,
        error: { message: `Invalid fallback model: ${fallbackModel}` },
      });
    }
    
    setModelSettings({
      selectedModel,
      fallbackModel,
      enableFallback,
    });
    
    console.log(`[SETTINGS] Model settings updated:`, getModelSettings());
    
    res.json({
      success: true,
      data: getModelSettings(),
    });
  } catch (error) {
    console.error('Failed to update model settings:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to update settings' },
    });
  }
});

export { router as settingsRouter };
