// backend/src/services/marketAnalysisService.ts
import { aiProvider } from './aiProvider';
import { logger } from '../utils/logger';

export interface MarketData {
  marketSize: string;
  competition: string;
  demand: string;
  culturalFit: number;
  pricePoint: string;
  seasonality: string;
  localPartners: number;
  distributionChannels: number;
  marketEntry: string;
  investmentNeeded: string;
}

export interface ExpansionPhase {
  title: string;
  duration: string;
  actions: string[];
  aiInsights?: string[];
  marketingChannels?: string[];
  aiGeneratedContacts?: any[];
}

export interface ExpansionPlan {
  phase1: ExpansionPhase;
  phase2: ExpansionPhase;
  phase3: ExpansionPhase;
}

export interface MarketAnalysisResult {
  marketData: MarketData;
  expansionPlan: ExpansionPlan;
}

export class MarketAnalysisService {
  async analyzeMarket(
    sourceState: string,
    targetState: string,
    product: string
  ): Promise<MarketAnalysisResult> {
    logger.info(`Generating full market analysis using AI for ${product} from ${sourceState} to ${targetState}`);
    
    try {
      const prompt = `
        You are an expert business analyst for Indian artisans and small businesses.
        Analyze the market expansion for a business based in "${sourceState}" selling "${product}" and expanding to the market in "${targetState}".
        
        Provide the response strictly as a JSON object matching this structure:
        {
          "marketData": {
            "marketSize": "e.g. ₹65L annually",
            "competition": "e.g. Medium (12 active sellers)",
            "demand": "e.g. High (78% year-on-year growth)",
            "culturalFit": 85,
            "pricePoint": "e.g. ₹2,500 - ₹8,500",
            "seasonality": "e.g. Peak: Oct-Mar",
            "localPartners": 34,
            "distributionChannels": 12,
            "marketEntry": "e.g. 6-8 weeks estimated",
            "investmentNeeded": "e.g. ₹25,000 - ₹50,000"
          },
          "expansionPlan": {
            "phase1": {
              "title": "Phase title",
              "duration": "e.g. 2-3 weeks",
              "actions": ["action 1", "action 2", "action 3"]
            },
            "phase2": {
              "title": "Phase title",
              "duration": "e.g. 3-4 weeks",
              "actions": ["action 1", "action 2"],
              "aiInsights": ["insight 1", "insight 2"]
            },
            "phase3": {
              "title": "Phase title",
              "duration": "e.g. 4-6 weeks",
              "actions": ["action 1", "action 2"],
              "marketingChannels": ["channel 1", "channel 2"]
            }
          }
        }
        Only return valid JSON without Markdown blocks.
      `;
      
      const text = await aiProvider.generateContent(prompt);
      const cleanedText = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      
      return JSON.parse(cleanedText) as MarketAnalysisResult;
    } catch (error) {
      logger.error('AI full market analysis failed, falling back to partial mock data:', error);
    }
    
    // MOCK DATA FALLBACK
    return this.getMockData(sourceState, targetState, product);
  }

  private getMockData(sourceState: string, targetState: string, product: string): MarketAnalysisResult {
    return {
      marketData: {
        marketSize: '₹45L annually',
        competition: 'Medium (15 active sellers)',
        demand: 'High (25% growth)',
        culturalFit: 80,
        pricePoint: '₹2,500 - ₹7,500',
        seasonality: 'Peak: Oct-Feb',
        localPartners: 25,
        distributionChannels: 8,
        marketEntry: '8-10 weeks estimated',
        investmentNeeded: '₹40,000 - ₹1L'
      },
      expansionPlan: {
        phase1: {
          title: 'Market Research & Local Partnerships',
          duration: '2-3 weeks',
          actions: [
            `Connect with local boutique owners in ${targetState}`,
            'Partner with wedding planners in the region',
            'Establish relationships with textile retailers'
          ]
        },
        phase2: {
          title: 'Cultural Adaptation & Localization',
          duration: '3-4 weeks',
          actions: [
            `Adapt ${product} styles for ${targetState} preferences`,
            'Create regional fusion designs'
          ],
          aiInsights: [
            'Local preference for vibrant colours',
            'Demand for gift-oriented packaging'
          ]
        },
        phase3: {
          title: 'Marketing & Brand Launch',
          duration: '4-6 weeks',
          actions: [
            'Launch digital heritage campaign',
            'Participate in regional craft fairs'
          ],
          marketingChannels: [
            'WhatsApp Business',
            'Instagram Local Targetting'
          ]
        }
      }
    };
  }
}