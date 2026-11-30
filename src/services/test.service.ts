import { apiRequest } from '@/lib/api-request';
import { API_ENDPOINTS } from '@/lib/api-config';

export const TEST_TYPES = [
  'usb',
  'wifi',
  'bluetooth',
  'manual-entry',
  'questionnaire',
  'multiple',
  'ip',
] as const;

export const TEST_SECTIONS = [
  'basic',
  'advance',
  'advanced-plus',
  'urine-rapid',
  'blood-rapid',
  'eye-examination',
] as const;

export const REPORT_SECTIONS = [
  'Body Composition',
  'Vitals',
  'Blood Tests',
  'Spirometry',
  'Eye Examination',
  'Ear Check',
  'ECG',
  'Lipid Profile',
  'Urine Rapid Test',
  'Blood Rapid Test',
  'Stethoscope',
  'Dermoscope',
  'Mental Health Check',
  'Intra Oral Cam',
  'Blood Group',
  'Cardiac Test',
] as const;

export type TestType = (typeof TEST_TYPES)[number];
export type TestSection = (typeof TEST_SECTIONS)[number];
export type ReportSection = (typeof REPORT_SECTIONS)[number];

export interface TestSummary {
  test_id: string;
  name: string;
  appTestKey?: string;
  description: string;
}

export interface TestDetails {
  _id: string;
  name: string;
  description: string;
  type: TestType;
  section: TestSection;
  appTestKey: string;
  reportSection: ReportSection;
  value?: unknown;
  method: string[];
  price: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTestPayload {
  name: string;
  description: string;
  type: TestType;
  section: TestSection;
  appTestKey: string;
  reportSection: ReportSection;
  method: string[];
  price: number;
  value?: unknown;
}

export interface UpdateTestPayload {
  name?: string;
  description?: string;
  type?: TestType;
  section?: TestSection;
  reportSection?: ReportSection;
  method?: string[];
  price?: number;
  value?: unknown;
  propagatePrice?: boolean;
}

export const listTests = async (): Promise<TestSummary[]> => {
  const res: any = await apiRequest(API_ENDPOINTS.TEST.LIST, {
    method: 'GET',
  });
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  return [];
};

export const getTest = async (id: string): Promise<TestDetails> => {
  const res: any = await apiRequest(API_ENDPOINTS.TEST.GET(id), {
    method: 'GET',
  });
  return res?.data || res;
};

export const addTest = async (data: CreateTestPayload): Promise<TestDetails> => {
  return apiRequest(API_ENDPOINTS.TEST.ADD, {
    method: 'POST',
    data,
  });
};

export const updateTest = async (
  id: string,
  data: UpdateTestPayload
): Promise<{ message?: string; data: TestDetails; productsUpdated?: number }> => {
  return apiRequest(API_ENDPOINTS.TEST.UPDATE(id), {
    method: 'PATCH',
    data,
  });
};

export const deleteTest = async (id: string): Promise<{ message?: string }> => {
  return apiRequest(API_ENDPOINTS.TEST.DELETE(id), {
    method: 'DELETE',
  });
};
