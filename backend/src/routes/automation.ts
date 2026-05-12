import { Router } from 'express';
import { AutomationService } from '../services/automationService';

const router = Router();
const automationService = new AutomationService();

router.get('/dashboard', async (req, res) => {
  try {
    const data = await automationService.getAutomationDashboard();
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'AUTOMATION_FAILED', message: error.message ?? 'Failed to fetch automation data' },
    });
  }
});

export default router;
