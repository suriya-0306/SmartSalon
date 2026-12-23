import axios, { type AxiosError } from 'axios';

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
export const API_BASE_URL = (rawBaseUrl || '/api').replace(/\/+$/, '');

const rawMediaBaseUrl = (import.meta.env.VITE_MEDIA_BASE_URL as string | undefined)?.trim();
export const MEDIA_BASE_URL = (rawMediaBaseUrl || API_BASE_URL).replace(/\/+$/, '');

/**
 * Centralized Axios client for the existing Smart Salon PHP API.
 * - Uses VITE_API_BASE_URL (default `/api` proxied by Vite in local dev).
 * - Does not hardcode localhost for production.
 * - Never embeds database credentials, SMTP passwords, or payment keys.
 */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 25000,
  headers: {
    Accept: 'application/json',
  },
});

export function toFormUrlEncoded(fields: Record<string, string>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) {
    params.append(key, value);
  }
  return params;
}

export function resolveMediaUrl(relativePath?: string | null): string | null {
  if (!relativePath) return null;
  const trimmed = relativePath.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed;
  }
  const clean = trimmed.replace(/^\/+/, '');
  return `${MEDIA_BASE_URL}/${clean}`;
}

export class ApiError extends Error {
  public readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

/**
 * Normalizes network errors, non-JSON PHP error output, HTTP errors, and API error messages.
 */
export function extractApiError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{ message?: string } | string>;

    if (axiosErr.code === 'ECONNABORTED') {
      return 'The request timed out. Please check that the PHP API server is running and try again.';
    }

    if (!axiosErr.response) {
      return 'Could not connect to the Smart Salon API server. Verify that Apache/XAMPP is running and VITE_API_BASE_URL is configured correctly.';
    }

    const { status, data } = axiosErr.response;
    if (status === 401 || status === 403) {
      return typeof data === 'object' && data?.message
        ? data.message
        : 'Your session is not authorized for this action. Please sign in again.';
    }

    if (typeof data === 'object' && data !== null && typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }

    if (typeof data === 'string' && data.trim()) {
      const snippet = data.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
      return `Server returned HTTP ${status}: ${snippet}`;
    }

    return `Server returned HTTP ${status}. ${fallback}`;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

export function ensureJsonObject<T>(data: unknown, endpointName: string): T {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new ApiError(`The server returned an unexpected response from ${endpointName}.`);
  }
  return data as T;
}
