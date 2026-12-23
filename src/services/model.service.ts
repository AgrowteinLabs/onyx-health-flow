import { apiRequest } from '@/lib/api-request';
import { API_ENDPOINTS } from '@/lib/api-config';

export interface Model {
  _id: string;
  id?: string;
  modelNo: string;
  version: string;
  tests?: Array<string | { _id: string; [key: string]: any }>;
  [key: string]: any;
}

export interface UpdateModelTestsPayload {
  add?: string[];
  remove?: string[];
  syncProducts?: boolean;
  removeFromProducts?: boolean;
}

export interface UpdateModelTestsResult {
  message: string;
  modelNo: string;
  version: string;
  tests: string[];
  productsUpdated: number;
}

export const listModels = async (q?: string): Promise<Model[]> => {
  const query = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
  const res = await apiRequest<any>(`${API_ENDPOINTS.MODEL.LIST}${query}`, {
    method: 'GET',
  });
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.models)) return res.models;
  if (Array.isArray(res?.data)) return res.data;
  return [];
};

export const addModel = async (data: any): Promise<Model> => {
  return apiRequest(API_ENDPOINTS.MODEL.ADD, {
    method: 'POST',
    data,
  });
};

export const updateModelTests = async (
  modelId: string,
  payload: UpdateModelTestsPayload
): Promise<UpdateModelTestsResult> => {
  return apiRequest(API_ENDPOINTS.MODEL.UPDATE_TESTS(modelId), {
    method: 'PATCH',
    data: payload,
  });
};
