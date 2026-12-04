import { apiClient } from './apiClient';
import type { InsightsData } from '../types/insights';

export const insightsService = {
  get: async (from: string, to: string) => {
    const res = await apiClient.get<{ success: boolean; data: InsightsData }>('/insights', { params: { from, to } });
    return res.data.data;
  },
};
