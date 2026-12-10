import type { ErrorResponse } from '@ott/shared';

const NETWORK_ERROR_STATUS = 0;
const NETWORK_ERROR_MESSAGE = 'Could not reach the releases service.';

/** Any failed API call: an HTTP error status, or status 0 for network failures. */
export class ApiError extends Error {
  readonly status: number;
  readonly body: ErrorResponse | null;

  constructor(status: number, message: string, body: ErrorResponse | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export interface GetJsonOptions {
  readonly signal: AbortSignal;
  readonly params?: URLSearchParams;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function apiBaseUrl(): string {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;
  if (baseUrl === undefined || baseUrl === '') {
    throw new Error('VITE_API_BASE_URL is not set; see apps/web/.env.example');
  }
  return baseUrl.replace(/\/+$/, '');
}

function buildUrl(path: string, params?: URLSearchParams): string {
  const query = params?.toString() ?? '';
  return `${apiBaseUrl()}${path}${query === '' ? '' : `?${query}`}`;
}

function isErrorResponse(value: unknown): value is ErrorResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return 'statusCode' in value && 'message' in value && typeof value.message === 'string';
}

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  const errorBody = isErrorResponse(body) ? body : null;
  return new ApiError(response.status, errorBody?.message ?? response.statusText, errorBody);
}

async function send(url: string, signal: AbortSignal): Promise<Response> {
  try {
    return await fetch(url, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new ApiError(NETWORK_ERROR_STATUS, NETWORK_ERROR_MESSAGE);
  }
}

/**
 * GETs JSON from the API. The body is trusted to match T because the types are
 * generated from the same API's OpenAPI schema.
 */
export async function getJson<T>(path: string, options: GetJsonOptions): Promise<T> {
  const response = await send(buildUrl(path, options.params), options.signal);
  if (!response.ok) {
    throw await toApiError(response);
  }
  return (await response.json()) as T;
}
