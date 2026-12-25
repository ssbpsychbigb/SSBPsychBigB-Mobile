/**
 * Institute studio revenue ledger. CSV export stays on web.
 */

import { apiRequest } from '@/shared/api';

export type StudioRevenueItem = {
  id: string;
  invoiceNo: string;
  courseId: string;
  courseTitle: string;
  buyerName: string;
  amount: number;
  taxable: number;
  gst: number;
  currency: string;
  provider: string;
  paidAt: string | null;
  couponCode: string;
};

export type StudioRevenueCourse = {
  id: string;
  title: string;
  slug: string;
  status: string;
  listPrice: number;
  sales: number;
  gross: number;
};

export type StudioRevenueResponse = {
  summary: {
    orders: number;
    gross: number;
    taxable: number;
    gst: number;
    sandboxGross: number;
    razorpayGross: number;
    refunds: number;
    gstInclusive: boolean;
    gstRatePct: number;
  };
  refunds: { enabled: boolean; items: unknown[]; note: string };
  settlements: { mode: string; note: string };
  courses: StudioRevenueCourse[];
  items: StudioRevenueItem[];
};

export const instituteRevenueApi = {
  studio(token: string) {
    return apiRequest<StudioRevenueResponse>('/payments/studio/revenue', {
      token,
    });
  },
};

export function formatInr(value: number): string {
  return `₹${Math.round(value || 0).toLocaleString('en-IN')}`;
}
