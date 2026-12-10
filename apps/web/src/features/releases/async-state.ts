import { ApiError } from '../../data-access/api-client';

export type AsyncState<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly data: T }
  | { readonly status: 'empty' }
  | { readonly status: 'error'; readonly message: string }
  | { readonly status: 'not-found' };

const GENERIC_ERROR_MESSAGE = 'Something went wrong while loading releases.';
const HTTP_NOT_FOUND = 404;

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === HTTP_NOT_FOUND;
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError && error.status === 0 ? error.message : GENERIC_ERROR_MESSAGE;
}
