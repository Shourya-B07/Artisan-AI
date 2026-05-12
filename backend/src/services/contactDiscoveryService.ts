import { aiProvider } from './aiProvider';
import { logger } from '../utils/logger';

export interface Contact {
  name: string;
  owner: string;
  phone: string;
  location: string;
  specialty: string;
  aiScore: number;
  reason: string;
  type?: string;
  compatibility?: number;
  contact?: string;
  bestTime?: string;
  language?: string;
  approach?: string;
}

export class ContactDiscoveryService {
  async findContacts(region: string, type: string, product: string): Promise<Contact[]> {
    logger.info(`Finding contacts using AI for ${product} in ${region}`);
    
    try {
      const isAll = region.toLowerCase() === 'all' || region.toLowerCase() === 'india';
      const count = isAll ? 20 : 6;
      
      const prompt = `
        You are an AI business networking assistant helping an artisan selling "${product}" to find contacts in the "${region}" region of India.
        The artisan is looking for "${type}" contacts (e.g., retailers, distributors, partners).
        Generate a realistic list of ${count} potential business contacts that fit this profile.
        
        Respond ONLY with a JSON array of objects. Do NOT wrap it in backticks or markdown.
        Each object must strictly have these fields:
        - "name": string (business name)
        - "owner": string (person's name)
        - "phone": string (realistic Indian phone number)
        - "location": string (MUST include City and State name, e.g. "Patna, Bihar")
        - "specialty": string (what they specialize in)
        - "aiScore": number (compatibility score between 70 and 99)
        - "reason": string (short reason why this is a good match)
      `;

      const text = await aiProvider.generateContent(prompt);
      
      // Robust JSON extraction
      const jsonMatch = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
      const cleanedText = jsonMatch ? jsonMatch[0] : text.replace(/```json/gi, '').replace(/```/g, '').trim();
      
      const contacts = JSON.parse(cleanedText) as Contact[];
      
      return contacts.map(contact => ({
        ...contact,
        type: type,
        compatibility: contact.aiScore,
        contact: contact.phone,
        bestTime: this.getRandomTime(),
        language: this.getRegionalLanguage(region),
        approach: this.getApproachStrategy(contact.specialty)
      }));
    } catch (error) {
      logger.error('AI contact discovery failed, falling back to mock data', error);
    }

    // Fallback Mock Data
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const mockContacts: Contact[] = [
      { name: "Sunita Boutique", owner: "Sunita Sharma", phone: "+91-9876543210", location: "Rajpur Road, Dehradun, Uttarakhand", specialty: "Bridal wear", aiScore: 94, reason: "Specializes in hill-region textiles" },
      { name: "Patna Handicrafts", owner: "Amit Kumar", phone: "+91-9876543214", location: "Maurya Lok, Patna, Bihar", specialty: "Madhubani Art", aiScore: 92, reason: "Major retailer in Bihar state" },
      { name: "Mumbai Heritage Store", owner: "Rohan Mehra", phone: "+91-9876543215", location: "Colaba, Mumbai, Maharashtra", specialty: "Premium Silk", aiScore: 95, reason: "High-end clientele for traditional crafts" },
      { name: "Lucknow Chikan House", owner: "Zaid Khan", phone: "+91-9876543216", location: "Hazratganj, Lucknow, Uttar Pradesh", specialty: "Embroidery", aiScore: 91, reason: "Extensive network in UP" },
      { name: "Bangalore Craft Collective", owner: "Deepa Nair", phone: "+91-9876543217", location: "Indiranagar, Bangalore, Karnataka", specialty: "Handloom", aiScore: 93, reason: "Modern boutique focusing on artisan goods" },
      { name: "Kolkata Saree Emporium", owner: "S. Banerjee", phone: "+91-9876543218", location: "Gariahat, Kolkata, West Bengal", specialty: "Tant Silk", aiScore: 96, reason: "Heritage store with 40+ years experience" }
    ];

    return mockContacts.map(contact => ({
      ...contact,
      type: type,
      compatibility: contact.aiScore,
      contact: contact.phone,
      bestTime: this.getRandomTime(),
      language: this.getRegionalLanguage(region),
      approach: this.getApproachStrategy(contact.specialty)
    }));
  }

  private getRandomTime(): string {
    const times = ["10-12 AM", "2-4 PM", "Evening 6-8 PM"];
    return times[Math.floor(Math.random() * times.length)];
  }

  private getRegionalLanguage(region: string): string {
    const languageMap: { [key: string]: string } = {
      'uttarakhand': 'Hindi, Garhwali',
      'punjab': 'Hindi, Punjabi',
      'gujarat': 'Hindi, Gujarati',
      'maharashtra': 'Hindi, Marathi',
      'karnataka': 'Kannada, English',
      'tamil nadu': 'Tamil, English',
      'telangana': 'Telugu, Urdu',
      'andhra pradesh': 'Telugu',
      'west bengal': 'Bengali, English',
      'kerala': 'Malayalam, English',
      'rajasthan': 'Hindi, Rajasthani',
      'uttar pradesh': 'Hindi, Urdu',
      'bihar': 'Hindi, Maithili',
      'odisha': 'Odia',
      'assam': 'Assamese',
      'arunachal pradesh': 'English, Hindi',
      'chhattisgarh': 'Hindi, Chhattisgarhi',
      'goa': 'Konkani, Marathi',
      'haryana': 'Hindi, Haryanvi',
      'himachal pradesh': 'Hindi, Pahari',
      'jharkhand': 'Hindi, Santali',
      'madhya pradesh': 'Hindi',
      'manipur': 'Meitei (Manipuri)',
      'meghalaya': 'Khasi, Garo, English',
      'mizoram': 'Mizo, English',
      'nagaland': 'English, Nagamese',
      'sikkim': 'Nepali, Sikkimese, English',
      'tripura': 'Bengali, Kokborok'
    };
    return languageMap[region.toLowerCase()] || 'Hindi, English';
  }

  private getApproachStrategy(specialty: string): string {
    const strategies = [
      "Formal business proposal with heritage emphasis",
      "Volume partnership proposal", 
      "Cultural bridge storytelling",
      "Premium quality showcase"
    ];
    return strategies[Math.floor(Math.random() * strategies.length)];
  }
}