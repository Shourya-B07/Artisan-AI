import { aiProvider } from './aiProvider';
import { logger } from '../utils/logger';

export interface AutomationData {
  workflows: any[];
  tasks: any[];
  metrics: any[];
}

export class AutomationService {
  async getAutomationDashboard(): Promise<AutomationData> {
    logger.info('Generating automation dashboard using AI');
    
    try {
      const prompt = `
        Generate realistic business automation data for an Indian artisan business.
        Return a JSON object with exactly these keys:
        - "workflows": array of 3 objects { "id": number, "name": string, "description": string, "type": string, "status": "active"|"paused", "triggers": string[], "actions": string[], "performance": { "executed": number, "success": number, "revenue": string }, "schedule": string, "lastRun": string, "nextRun": string }
        - "tasks": array of 5 objects { "id": number, "title": string, "type": "email"|"call"|"meeting"|"follow-up", "priority": "high"|"medium"|"low", "dueDate": string, "contact": string, "status": "pending"|"completed"|"overdue" }
        - "metrics": array of 6 objects { "label": string, "value": string, "change": string, "trend": "up"|"down"|"stable" }
        
        Respond ONLY with valid JSON.
      `;

      const text = await aiProvider.generateContent(prompt);
      const cleanedText = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      
      return JSON.parse(cleanedText) as AutomationData;
    } catch (error) {
      logger.error('AI automation data failed, falling back to mock data', error);
    }

    // Fallback Mock Data
    return {
      workflows: [
        {
          id: 1,
          name: "New Lead Welcome Sequence",
          description: "Automated email sequence for new potential retailers",
          type: "lead-nurturing",
          status: "active",
          triggers: ["New contact discovered"],
          actions: ["Send intro email", "Schedule follow-up"],
          performance: { executed: 12, success: 11, revenue: "₹85,000" },
          schedule: "Instant",
          lastRun: "2 hours ago",
          nextRun: "Continuous"
        }
      ],
      tasks: [
        { id: 1, title: "Follow up with Sunita Boutique", type: "call", priority: "high", dueDate: "Today", contact: "Sunita Sharma", status: "pending" }
      ],
      metrics: [
        { label: "Tasks Automated", value: "155", change: "+23%", trend: "up" }
      ]
    };
  }
}
