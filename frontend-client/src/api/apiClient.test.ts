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

describe('API endpoint configuration', () => {
  const originalFetch = global.fetch;
  const originalNodeEnv = process.env.NODE_ENV;
  const originalApiUrl = process.env.REACT_APP_API_URL;
  const originalPublicUrl = process.env.PUBLIC_URL;

  afterEach(() => {
    global.fetch = originalFetch;
    process.env.NODE_ENV = originalNodeEnv;
    if (originalApiUrl === undefined) delete process.env.REACT_APP_API_URL;
    else process.env.REACT_APP_API_URL = originalApiUrl;
    if (originalPublicUrl === undefined) delete process.env.PUBLIC_URL;
    else process.env.PUBLIC_URL = originalPublicUrl;
    jest.resetModules();
  });

  it('uses a configured production API URL and removes a trailing slash', async () => {
    process.env.NODE_ENV = 'production';
    process.env.REACT_APP_API_URL = 'https://api.example.test/';
    process.env.PUBLIC_URL = 'https://account.github.io/Sigma-Pay';
    jest.resetModules();
    let configuredClient: typeof apiClient;
    jest.isolateModules(() => { configuredClient = require('./apiClient').default; });
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    global.fetch = fetchMock;

    await configuredClient!.exportReportPdf('user_1', 'monthly');

    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/api/reports/user_1/export/pdf?type=monthly');
  });

  it('uses the Pages base path when no production API URL is configured', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.REACT_APP_API_URL;
    process.env.PUBLIC_URL = 'https://account.github.io/Sigma-Pay';
    jest.resetModules();
    let pagesClient: typeof apiClient;
    jest.isolateModules(() => { pagesClient = require('./apiClient').default; });
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    global.fetch = fetchMock;

    await pagesClient!.exportReportPdf('user_2', 'spending');

    expect(fetchMock).toHaveBeenCalledWith('https://account.github.io/Sigma-Pay/api/reports/user_2/export/pdf?type=spending');
  });
});
