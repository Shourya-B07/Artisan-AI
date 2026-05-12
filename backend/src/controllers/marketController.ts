import { Request, Response } from 'express';
import { MarketAnalysisService } from '../services/marketAnalysisService';
import { ContactDiscoveryService } from '../services/contactDiscoveryService';
import { MarketIntelligenceService } from '../services/marketIntelligenceService';

const marketService = new MarketAnalysisService();
const contactService = new ContactDiscoveryService();
const intelligenceService = new MarketIntelligenceService();

export const analyzeMarket = async (req: Request, res: Response): Promise<void> => {
  try {
    const { sourceState, targetState, product, monthlyRevenue } = req.body;

    if (!sourceState || !targetState || !product) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'sourceState, targetState and product are required' },
      });
      return;
    }

    const { marketData, expansionPlan } = await marketService.analyzeMarket(sourceState, targetState, product);
    const contacts = await contactService.findContacts(targetState, 'retailer', product);

    // Inject contacts into Phase 1
    if (expansionPlan.phase1) {
      expansionPlan.phase1.aiGeneratedContacts = contacts.slice(0, 2);
    }

    res.json({
      success: true,
      data: { marketData, expansionPlan },
    });
  } catch (error: any) {
    console.error('Market analysis error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'ANALYSIS_FAILED', message: error.message ?? 'Failed to analyse market' },
    });
  }
};

export const getIntelligence = async (req: Request, res: Response): Promise<void> => {
  try {
    const { regions } = req.query;
    const regionArray = regions ? (Array.isArray(regions) ? regions : (regions as string).split(',')) : undefined;
    
    const data = await intelligenceService.getIntelligence(regionArray as string[] | undefined);
    res.json({
      success: true,
      data
    });
  } catch (error: any) {
    console.error('Market intelligence error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'INTELLIGENCE_FAILED', message: error.message ?? 'Failed to fetch market intelligence' },
    });
  }
};