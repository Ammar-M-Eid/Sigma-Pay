import apiClient from './apiClient';

describe('report PDF export', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('TC-FRONT-001 requests a validated PDF export with encoded date filters', async () => {
    const response = { ok: true, status: 200, json: jest.fn() } as unknown as Response;
    const fetchMock = jest.fn().mockResolvedValue(response);
    global.fetch = fetchMock;

    await apiClient.exportReportPdf('user_7', 'monthly', '2026-01-01', '2026-01-31');

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3001/api/reports/user_7/export/pdf?type=monthly&startDate=2026-01-01&endDate=2026-01-31',
    );
  });

  it('TC-FRONT-002 rejects malformed account identifiers without making a request', async () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock;

    await expect(apiClient.exportReportPdf('../private', 'monthly')).rejects.toThrow(
      'The account identifier is invalid.',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('TC-FRONT-003 exports a JSON report with encoded date filters', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    global.fetch = fetchMock;

    await apiClient.exportReport('user-1', 'spending', '2026-01-01', '2026-01-31');

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3001/api/reports/user-1/export?type=spending&startDate=2026-01-01&endDate=2026-01-31',
    );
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

  it('TC-FRONT-004 uses a configured production API URL and removes a trailing slash', async () => {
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

  it('TC-FRONT-005 uses the Pages base path when no production API URL is configured', async () => {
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

describe('API request behavior', () => {
  const originalFetch = global.fetch;
  const baseUrl = 'http://localhost:3001/api';

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('TC-FRONT-006 sends expected account, budget, and goal requests', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({ success: true }),
    });
    global.fetch = fetchMock;

    const cases = [
      { invoke: () => apiClient.register('sam', 'sam@example.test', 'secret', '555'), path: '/accounts/register', method: 'POST', body: { username: 'sam', email: 'sam@example.test', password: 'secret', phoneNumber: '555' } },
      { invoke: () => apiClient.login('sam@example.test', 'secret', '123456'), path: '/accounts/login', method: 'POST', body: { email: 'sam@example.test', password: 'secret', verificationCode: '123456' } },
      { invoke: () => apiClient.getAccount('user-1'), path: '/accounts/user-1' },
      { invoke: () => apiClient.updateAccount('user-1', 'new@example.test', '555', 'address'), path: '/accounts/user-1', method: 'PUT', body: { email: 'new@example.test', phoneNumber: '555', address: 'address' } },
      { invoke: () => apiClient.changePassword('user-1', 'old', 'new'), path: '/accounts/user-1/password', method: 'PUT', body: { oldPassword: 'old', newPassword: 'new' } },
      { invoke: () => apiClient.getLoginActivity('user-1'), path: '/accounts/user-1/login-activity' },
      { invoke: () => apiClient.enableTwoFactor('user-1', 'sms'), path: '/accounts/user-1/2fa/enable', method: 'POST', body: { method: 'sms' } },
      { invoke: () => apiClient.disableTwoFactor('user-1'), path: '/accounts/user-1/2fa/disable', method: 'POST' },
      { invoke: () => apiClient.verifyIdentity('user-1', '123', 'email'), path: '/accounts/user-1/verify', method: 'POST', body: { verificationCode: '123', method: 'email' } },
      { invoke: () => apiClient.createBudget('user-1', 500, '2026-01-01', '2026-01-31', ['food']), path: '/budgets/create', method: 'POST', body: { userId: 'user-1', totalAmount: 500, startDate: '2026-01-01', endDate: '2026-01-31', categories: ['food'] } },
      { invoke: () => apiClient.recordExpense('user-1', 20, 'food', '2026-01-02', 'card'), path: '/budgets/expense', method: 'POST', body: { userId: 'user-1', amount: 20, category: 'food', date: '2026-01-02', paymentMethod: 'card' } },
      { invoke: () => apiClient.getBudgets('user-1'), path: '/budgets/user-1' },
      { invoke: () => apiClient.getBudgetTrends('user-1', 'two weeks'), path: '/budgets/user-1/trends?period=two%20weeks' },
      { invoke: () => apiClient.checkBudgetAlerts('user-1', 80), path: '/budgets/user-1/alerts/check', method: 'POST', body: { thresholdPercent: 80 } },
      { invoke: () => apiClient.createGoal('user-1', 'savings', 1000, '2026-12-31', 'high'), path: '/goals/create', method: 'POST', body: { userId: 'user-1', goalType: 'savings', targetAmount: 1000, deadline: '2026-12-31', priorityLevel: 'high' } },
      { invoke: () => apiClient.getGoals('user-1'), path: '/goals/user-1' },
      { invoke: () => apiClient.contributeToGoal('goal-1', 'user-1', 25), path: '/goals/goal-1/contributions', method: 'POST', body: { userId: 'user-1', amount: 25 } },
      { invoke: () => apiClient.getGoalRecommendations('user-1', 12, true), path: '/goals/recommendations', method: 'POST', body: { userId: 'user-1', timeFrame: 12, riskSensitive: true } },
      { invoke: () => apiClient.trackProgress('user-1', 'goal-1'), path: '/goals/goal-1/progress?userId=user-1' },
    ];

    for (const testCase of cases) await testCase.invoke();

    expect(fetchMock).toHaveBeenCalledTimes(cases.length);
    cases.forEach((testCase, index) => {
      expect(fetchMock).toHaveBeenNthCalledWith(index + 1, `${baseUrl}${testCase.path}`, {
        method: testCase.method ?? 'GET',
        headers: { 'Content-Type': 'application/json' },
        ...(testCase.body === undefined ? {} : { body: JSON.stringify(testCase.body) }),
      });
    });
  });

  it('TC-FRONT-007 sends report, payment, bill, group, and notification requests', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({ success: true }),
    });
    global.fetch = fetchMock;

    const cases = [
      { invoke: () => apiClient.generateMonthlySummary('user-1'), path: '/reports/monthly/user-1' },
      { invoke: () => apiClient.generateIncomeStatement('user-1'), path: '/reports/income/user-1' },
      { invoke: () => apiClient.generateReport('user-1', 'custom', '2026-01-01', '2026-01-31'), path: '/reports/user-1', method: 'POST', body: { reportType: 'custom', startDate: '2026-01-01', endDate: '2026-01-31' } },
      { invoke: () => apiClient.processPayment('user-1', 'method-1', 10, 'merchant-1'), path: '/payments/process', method: 'POST', body: { userId: 'user-1', methodId: 'method-1', amount: 10, merchantId: 'merchant-1' } },
      { invoke: () => apiClient.requestRefund('user-1', 'tx-1', 5, 'duplicate'), path: '/payments/refund', method: 'POST', body: { userId: 'user-1', transactionId: 'tx-1', amount: 5, reason: 'duplicate' } },
      { invoke: () => apiClient.verifyPaymentMethod('user-1', 'method-1', '123'), path: '/payments/verify', method: 'POST', body: { userId: 'user-1', methodId: 'method-1', CVV: '123' } },
      { invoke: () => apiClient.getPaymentHistory('user-1'), path: '/payments/user-1' },
      { invoke: () => apiClient.scheduleRecurringPayment('user-1', 'method-1', 10, 'merchant-1', 'monthly', '2026-02-01'), path: '/payments/recurring', method: 'POST', body: { userId: 'user-1', methodId: 'method-1', amount: 10, merchantId: 'merchant-1', frequency: 'monthly', nextRunAt: '2026-02-01' } },
      { invoke: () => apiClient.getRecurringPayments('user-1'), path: '/payments/user-1/recurring' },
      { invoke: () => apiClient.cancelRecurringPayment('payment-1', 'user one'), path: '/payments/recurring/payment-1?userId=user%20one', method: 'DELETE' },
      { invoke: () => apiClient.getBills('user-1'), path: '/bills/user-1' },
      { invoke: () => apiClient.createBill('user-1', 'utility', 'acct-1', 45, '2026-02-01', true), path: '/bills', method: 'POST', body: { userId: 'user-1', provider: 'utility', accountRef: 'acct-1', amount: 45, dueAt: '2026-02-01', recurring: true } },
      { invoke: () => apiClient.payBill('bill-1', 'user-1'), path: '/bills/bill-1/pay', method: 'POST', body: { userId: 'user-1' } },
      { invoke: () => apiClient.createGroup('Trip', ['user-1', 'user-2']), path: '/groups/create', method: 'POST', body: { groupName: 'Trip', members: ['user-1', 'user-2'] } },
      { invoke: () => apiClient.addMemberToGroup('group-1', 'user-2'), path: '/groups/group-1/member', method: 'POST', body: { memberId: 'user-2' } },
      { invoke: () => apiClient.processGroupDeposit('group-1', 'user-1', 15), path: '/groups/group-1/deposit', method: 'POST', body: { memberId: 'user-1', amount: 15 } },
      { invoke: () => apiClient.getGroupReport('group-1'), path: '/groups/group-1/report' },
      { invoke: () => apiClient.getNotifications('user-1'), path: '/notifications/user-1' },
      { invoke: () => apiClient.getNotificationPreferences('user-1'), path: '/notifications/user-1/preferences' },
      { invoke: () => apiClient.sendAlert('user-1', 'Review your budget'), path: '/notifications/alert', method: 'POST', body: { userId: 'user-1', message: 'Review your budget' } },
      { invoke: () => apiClient.setNotificationPreference('user-1', 'email', false), path: '/notifications/preferences', method: 'POST', body: { userId: 'user-1', preferenceType: 'email', isEnabled: false } },
    ];

    for (const testCase of cases) await testCase.invoke();

    expect(fetchMock).toHaveBeenCalledTimes(cases.length);
    cases.forEach((testCase, index) => {
      expect(fetchMock).toHaveBeenNthCalledWith(index + 1, `${baseUrl}${testCase.path}`, {
        method: testCase.method ?? 'GET',
        headers: { 'Content-Type': 'application/json' },
        ...(testCase.body === undefined ? {} : { body: JSON.stringify(testCase.body) }),
      });
    });
  });

  it('TC-FRONT-008 sends investment, advisory, learning, offer, and account lifecycle requests', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({ success: true }),
    });
    global.fetch = fetchMock;

    const cases = [
      { invoke: () => apiClient.changeUsername('user-1', 'new-name'), path: '/accounts/user-1/username', method: 'PUT', body: { newUsername: 'new-name' } },
      { invoke: () => apiClient.deleteAccount('user-1'), path: '/accounts/user-1', method: 'DELETE' },
      { invoke: () => apiClient.getInvestmentOptions(), path: '/investments/options' },
      { invoke: () => apiClient.getInvestmentStrategy('user-1'), path: '/investments/user-1/strategy' },
      { invoke: () => apiClient.saveInvestmentStrategy('user-1', ['option-1']), path: '/investments/user-1/strategy', method: 'PUT', body: { optionIds: ['option-1'] } },
      { invoke: () => apiClient.getAdvisoryInsights('user-1'), path: '/advisory/user-1/insights' },
      { invoke: () => apiClient.askAdvisoryQuestion('user-1', 'How can I save?'), path: '/advisory/user-1/questions', method: 'POST', body: { question: 'How can I save?' } },
      { invoke: () => apiClient.requestAdvisorConsultation('user-1', 'retirement'), path: '/advisory/user-1/consultations', method: 'POST', body: { topic: 'retirement' } },
      { invoke: () => apiClient.getConsultationHistory('user-1'), path: '/advisory/user-1/history' },
      { invoke: () => apiClient.getLearningResources(), path: '/learning/resources' },
      { invoke: () => apiClient.getLearningQuiz(), path: '/learning/quiz' },
      { invoke: () => apiClient.submitLearningQuiz('user-1', [1, 0]), path: '/learning/quiz/submit', method: 'POST', body: { userId: 'user-1', answers: [1, 0] } },
      { invoke: () => apiClient.getLearningHistory('user-1'), path: '/learning/user-1/history' },
      { invoke: () => apiClient.getOffers(), path: '/offers' },
      { invoke: () => apiClient.getCardActivity('user-1'), path: '/cards/user-1/activity' },
      { invoke: () => apiClient.getFinancialConnections('user-1'), path: '/connections/user-1' },
    ];

    for (const testCase of cases) await testCase.invoke();

    expect(fetchMock).toHaveBeenCalledTimes(cases.length);
    cases.forEach((testCase, index) => {
      expect(fetchMock).toHaveBeenNthCalledWith(index + 1, `${baseUrl}${testCase.path}`, {
        method: testCase.method ?? 'GET',
        headers: { 'Content-Type': 'application/json' },
        ...(testCase.body === undefined ? {} : { body: JSON.stringify(testCase.body) }),
      });
    });
  });

  it('TC-FRONT-009 preserves error responses and handles unreadable or unreachable services', async () => {
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({ ok: false, status: 403, json: jest.fn().mockResolvedValue({ message: 'Forbidden' }) })
      .mockResolvedValueOnce({ ok: false, status: 502, json: jest.fn().mockRejectedValue(new Error('invalid JSON')) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: jest.fn().mockRejectedValue(new Error('invalid JSON')) })
      .mockRejectedValueOnce(new Error('offline'));
    global.fetch = fetchMock;

    await expect(apiClient.getAccount('user-1')).resolves.toMatchObject({ success: false, message: 'Forbidden' });
    await expect(apiClient.getAccount('user-1')).resolves.toMatchObject({ success: false, message: 'Request failed (502).' });
    await expect(apiClient.getAccount('user-1')).resolves.toMatchObject({ success: false, message: 'The server returned an unreadable response.' });
    await expect(apiClient.getAccount('user-1')).resolves.toMatchObject({
      success: false,
      message: 'The service could not be reached. Check your connection and try again.',
    });
  });
});
