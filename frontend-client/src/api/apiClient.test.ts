import apiClient from './apiClient';

describe('report PDF export', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('requests a validated report export with encoded date filters', async () => {
    const response = { ok: true, status: 200, json: jest.fn() } as unknown as Response;
    const fetchMock = jest.fn().mockResolvedValue(response);
    global.fetch = fetchMock;

    await apiClient.exportReportPdf('user_7', 'monthly', '2026-01-01', '2026-01-31');

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3001/api/reports/user_7/export/pdf?type=monthly&startDate=2026-01-01&endDate=2026-01-31',
    );
  });

  it('rejects malformed account identifiers without making a request', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock;

    await expect(apiClient.exportReportPdf('../private', 'monthly')).rejects.toThrow(
      'The account identifier is invalid.',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
