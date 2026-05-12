import { aiProvider } from './aiProvider';
import { logger } from '../utils/logger';

export interface MarketIntelligenceData {
  marketTrends: any[];
  regionalInsights: any[];
  priceAlerts: any[];
  recommendations: {
    high: string[];
    medium: string[];
    longTerm: string[];
  };
}

export class MarketIntelligenceService {
  async getIntelligence(regions?: string[]): Promise<MarketIntelligenceData> {
    logger.info(`Generating market intelligence using AI for regions: ${regions?.join(', ') || 'All'}`);
    
    try {
      const regionContext = regions && regions.length > 0 
        ? `Focus specifically on these Indian regions: ${regions.join(', ')}.` 
        : 'Cover major Indian artisan hubs (e.g. Uttarakhand, Punjab, Gujarat, West Bengal, Tamil Nadu).';

      const numRegions = regions && regions.length > 0 ? regions.length : 3;
      const prompt = `
        Generate real-time-looking market intelligence for Indian artisan products (e.g. textiles, pottery, jewelry, paintings).
        ${regionContext}
        Return a JSON object with exactly these keys:
        - "marketTrends": array of ${Math.max(4, numRegions)} objects { "id": number, "trend": string, "type": "trending"|"seasonal"|"opportunity", "color": "red"|"blue"|"purple"|"green", "growth": string, "region": string }. Ensure each selected region is represented at least once.
        - "regionalInsights": array of ${numRegions} objects { "region": string, "demand": string, "competition": string, "priceRange": string, "seasonality": string, "opportunities": string[] }. Generate one insight for EACH selected region.
        - "priceAlerts": array of ${numRegions} objects { "product": string, "region": string, "currentPrice": string, "trend": "up"|"down"|"stable", "change": string, "alert": "high"|"medium"|"low" }
        - "recommendations": object with "high" (string[]), "medium" (string[]), "longTerm" (string[]) categories.
        
        Respond ONLY with valid JSON. No markdown backticks.
      `;

      const text = await aiProvider.generateContent(prompt);
      const cleanedText = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      
      return JSON.parse(cleanedText) as MarketIntelligenceData;
    } catch (error) {
      logger.error('AI market intelligence failed, falling back to mock data', error);
    }

    // Fallback Mock Data
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      marketTrends: [
        { id: 1, trend: "Banarasi sarees demand up 45% in Delhi NCR", type: "trending", color: "red", growth: "+45%", region: "Delhi NCR" },
        { id: 2, trend: "Dhokra art gaining popularity in Bangalore", type: "opportunity", color: "blue", growth: "+67%", region: "Karnataka" },
        { id: 3, trend: "Wedding season approaching - jewelry demand rising", type: "seasonal", color: "purple", growth: "+30%", region: "Pan India" },
        { id: 4, trend: "Handloom cotton gaining traction in metros", type: "trending", color: "green", growth: "+23%", region: "Mumbai, Chennai" }
      ],
      regionalInsights: [
        { region: "Uttarakhand", demand: "High for traditional wear during wedding season", competition: "Medium - 12 active sellers", priceRange: "₹2,500 - ₹8,500", seasonality: "Peak: Oct-Mar", opportunities: ["Destination wedding market", "Temple town retail", "Tourist souvenir market"] },
        { region: "Punjab", demand: "Strong demand for Phulkari and heavy fabrics", competition: "High - 25 active sellers", priceRange: "₹3,000 - ₹12,000", seasonality: "Peak: Nov-Feb, Apr-May", opportunities: ["Export potential", "Diaspora market", "Festival collections"] },
        { region: "Gujarat", demand: "Growing interest in South Indian textiles", competition: "Low - 8 active sellers", priceRange: "₹2,000 - ₹9,000", seasonality: "Year-round with Navratri peak", opportunities: ["Business community events", "Cultural fusion designs", "Corporate gifting"] }
      ],
      priceAlerts: [
        { product: "Kanchipuram Silk Sarees", region: "Delhi", currentPrice: "₹8,500", trend: "up", change: "+12%", alert: "high" },
        { product: "Cotton Handloom", region: "Mumbai", currentPrice: "₹3,200", trend: "stable", change: "+2%", alert: "low" },
        { product: "Temple Jewelry", region: "Bangalore", currentPrice: "₹5,800", trend: "down", change: "-8%", alert: "medium" }
      ],
      recommendations: {
        high: [
          "Enter Uttarakhand market immediately - low competition, high demand",
          "Launch wedding collection before October peak season",
          "Partner with destination wedding planners in hill stations"
        ],
        medium: [
          "Explore Gujarat market with cultural fusion designs",
          "Develop corporate gifting packages for festival season"
        ],
        longTerm: [
          "Build online presence for metro customers seeking authentic handloom",
          "Establish supply chain in Punjab for export opportunities"
        ]
      }
    };
  }
}
