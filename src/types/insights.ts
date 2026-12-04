export type InsightPriority = 'high' | 'medium' | 'tip';

export interface InsightSuggestion {
  id: string;
  priority: InsightPriority;
  title: string;
  detail: string;
  impact?: number;
  action?: { label: string; href: string };
}

export interface InsightPeriodSummary {
  revenue: number;
  paidOrders: number;
  allOrders: number;
  failedOrders: number;
  averageOrderValue: number;
  buyers: number;
  newBuyers: number;
  returningBuyers: number;
  newRevenue: number;
  returningRevenue: number;
}

export interface InsightProduct {
  productId: string | null;
  name: string;
  inStock: boolean | null;
  orders: number;
  revenue: number;
  prevOrders: number;
  prevRevenue: number;
  change: number | null;
  repeatShare: number;
}

export type CustomerSegment = 'one_time' | 'repeat' | 'loyal' | 'top_spenders' | 'at_risk';

export interface InsightsData {
  range: { from: string; to: string; days: number; timezone: string; previous: { from: string; to: string } };
  currency: string;
  summary: InsightPeriodSummary;
  previous: InsightPeriodSummary;
  changes: {
    revenue: number | null;
    paidOrders: number | null;
    averageOrderValue: number | null;
    newBuyers: number | null;
    returningBuyers: number | null;
  };
  lifetime: { customers: number; repeatCustomers: number; repeatRate: number; avgDaysBetweenOrders: number | null };
  segments: Record<CustomerSegment, number> & { topSpenderMinSpend: number };
  renewals: { due: number; customers: number; potentialRevenue: number };
  payments: { pending: number; oldestPendingHours: number | null; avgVerifyHours: number | null };
  topProducts: InsightProduct[];
  planMix: { bucket: string; orders: number }[];
  paymentMethods: { method: string; count: number; amount: number }[];
  heatmap: { dow: number; hour: number; orders: number }[];
  trend: {
    granularity: 'day' | 'week';
    points: { date: string; newOrders: number; returningOrders: number; newRevenue: number; returningRevenue: number }[];
  };
  thresholds: Record<string, number>;
  suggestions: InsightSuggestion[];
}
