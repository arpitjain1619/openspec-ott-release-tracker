import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse } from '../test/release-fixtures';
import { ApiError, getJson, isAbortError } from './api-client';

function stubFetch(implementation: typeof fetch) {
  const fetchMock = vi.fn(implementation);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error('expected the request to fail');
    },
    (error: unknown) => error,
  );
}

const signal = new AbortController().signal;

describe('getJson', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns parsed JSON and builds the URL from the base URL and params', async () => {
    const fetchMock = stubFetch(() => Promise.resolve(jsonResponse({ ok: true })));

    const result = await getJson<{ ok: boolean }>('/releases', {
      signal,
      params: new URLSearchParams('platform=netflix&platform=sonyliv'),
    });

    expect(result).toEqual({ ok: true });
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'http://api.test/api/v1/releases?platform=netflix&platform=sonyliv',
    );
  });

  it('throws ApiError with the shared error body on 404', async () => {
    const body = { statusCode: 404, error: 'NotFound', message: 'Release 9 was not found.' };
    stubFetch(() => Promise.resolve(jsonResponse(body, 404)));

    const error = await rejectionOf(getJson('/releases/9', { signal }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, body, message: 'Release 9 was not found.' });
  });

  it('throws ApiError with details on 400', async () => {
    const body = { statusCode: 400, error: 'BadRequest', message: 'Invalid.', details: [] };
    stubFetch(() => Promise.resolve(jsonResponse(body, 400)));

    const error = await rejectionOf(getJson('/releases', { signal }));

    expect(error).toMatchObject({ status: 400, body });
  });

  it('throws ApiError with status 0 on network failure', async () => {
    stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));

    const error = await rejectionOf(getJson('/releases', { signal }));

    expect(error).toMatchObject({ status: 0, body: null });
  });

  it('rethrows aborts unchanged', async () => {
    stubFetch(() => Promise.reject(new DOMException('Aborted', 'AbortError')));

    const error = await rejectionOf(getJson('/releases', { signal }));

    expect(isAbortError(error)).toBe(true);
  });

  it('uses the status text when the error body is not the shared shape', async () => {
    stubFetch(() =>
      Promise.resolve(new Response('oops', { status: 502, statusText: 'Bad Gateway' })),
    );

    const error = await rejectionOf(getJson('/releases', { signal }));

    expect(error).toMatchObject({ status: 502, body: null, message: 'Bad Gateway' });
  });
});
