import { apiRequest } from "@/lib/api-request";

export const scanShareRoles = [
  "super-admin", "executive-admin", "cluster-head", "user-head", "technician", "nurse",
];
export const scanShareEnabled = import.meta.env.VITE_ABDM_SCAN_SHARE_ENABLED === "true";
export const scanSharePath = "scan-and-share";

export interface RegisteredCounter {
  counterId: string;
  productId: string;
  label: string;
  createdAt?: string;
}

interface Counter {
  counterId: string;
  productId: string;
  created: boolean;
}

export interface QueueEntry {
  tokenNumber: string;
  patientCode: string;
  expiresAt: string;
}

async function counterRequest<T>(path: string, method = "GET", data?: object, signal?: AbortSignal) {
  try {
    const response = await apiRequest<{ status: string; data: T; error?: string }>(
      `/api/abdm/counters${path}`, { method, data, signal, silent: true },
    );
    if (response.status !== "success" || !response.data) {
      throw new Error(response.error || "The counter request did not complete.");
    }
    return response.data;
  } catch (error) {
    const failure = error as { data?: { error?: string }; message?: string };
    throw new Error(failure.data?.error || failure.message || "The counter request did not complete.");
  }
}

export function registerCounter(data: { productId: string; counterId: string; label: string }) {
  return counterRequest<Counter>("", "POST", data);
}

export function listCounters(signal?: AbortSignal) {
  return counterRequest<{ counters: RegisteredCounter[] }>("", "GET", undefined, signal);
}

export function getCounterQr(counterId: string, signal?: AbortSignal) {
  return counterRequest<{ counterId: string; url: string }>(
    `/${encodeURIComponent(counterId)}/qr`, "GET", undefined, signal,
  );
}

export function getCounterQueue(counterId: string, signal?: AbortSignal) {
  return counterRequest<{ counterId: string; entries: QueueEntry[] }>(
    `/${encodeURIComponent(counterId)}/queue`, "GET", undefined, signal,
  );
}

export function closeCounterEntry(counterId: string, tokenNumber: string) {
  return counterRequest<{ counterId: string; tokenNumber: string; status: string }>(
    `/${encodeURIComponent(counterId)}/queue/${encodeURIComponent(tokenNumber)}/close`, "POST",
  );
}
