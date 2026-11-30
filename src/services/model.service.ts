import { apiRequest } from '@/lib/api-request';
import { API_ENDPOINTS } from '@/lib/api-config';

export interface Model {
  id: string;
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
