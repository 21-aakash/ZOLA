import { ApiError, apiFetch } from '../src/lib/api/client';

describe('apiFetch resilience regression tests', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps TypeError: Failed to fetch to a friendly connection ApiError', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(apiFetch('/api/meals?date=2026-12-08')).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: 'Unable to reach the server. Please check your connection.',
    });
  });

  it('maps AbortError timeout to HTTP 408 ApiError', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new DOMException('The operation was aborted.', 'AbortError'),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(apiFetch('/api/meals/analyze', { timeoutMs: 50 })).rejects.toMatchObject({
      name: 'ApiError',
      status: 408,
      message: 'Request timed out. Please try again.',
    });
  });

  it('handles non-JSON HTML 502 proxy responses without crashing JSON.parse', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        new Response('<html><body>502 Bad Gateway</body></html>', {
          status: 502,
          headers: { 'Content-Type': 'text/html' },
        }),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(apiFetch('/api/profile/goals')).rejects.toThrow(ApiError);
    await expect(apiFetch('/api/profile/goals')).rejects.toMatchObject({
      status: 502,
      message: 'Server error (502). Please try again shortly.',
    });
  });
});
