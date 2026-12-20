import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Controller } from '../src/api/controller';
import {
  AccountService, BillService, BudgetService, GoalService, GroupSavingsService,
  LoginActivityService, NotificationServiceBL, PaymentsServiceBL, ReportingService,
} from '../src/services/services';
import {
  AccountsRepositoryImpl, BillRepositoryImpl, BudgetRepositoryImpl, GoalRepositoryImpl,
  GroupSavingsRepositoryImpl, LoginActivityRepositoryImpl, NotificationRepositoryImpl,
  PaymentRepositoryImpl, TransactionRepositoryImpl, UserRepositoryImpl,
} from '../src/data/repositories';

function controllerFixture() {
  const accountRepository = new AccountsRepositoryImpl();
  const userRepository = new UserRepositoryImpl();
  const activityRepository = new LoginActivityRepositoryImpl();
  const transactions = new TransactionRepositoryImpl();
  const controller = new Controller(
    new AccountService(accountRepository, userRepository),
    new BudgetService(new BudgetRepositoryImpl(), transactions),
    new GoalService(new GoalRepositoryImpl()),
    new GroupSavingsService(new GroupSavingsRepositoryImpl()),
    new PaymentsServiceBL(new PaymentRepositoryImpl()),
    new ReportingService(transactions),
    new NotificationServiceBL(new NotificationRepositoryImpl()),
    new LoginActivityService(activityRepository),
    new BillService(new BillRepositoryImpl()),
  );
  return { controller, accountRepository, userRepository, activityRepository };
}

test('TC-AUTH-002 registers a normalized account and rejects invalid or duplicate registration data', () => {
  const { controller, accountRepository, userRepository } = controllerFixture();
  const created = controller.ctlCreateAccount(' Ammar_1 ', ' AMMAR@example.com ', 'StrongPass1', '+20 100 000 0000');

  assert.ok(created);
  assert.match(created.userId, /^[0-9a-f-]{36}$/i);
  assert.equal(created.user.username, 'ammar_1');
  assert.equal(created.user.email, 'ammar@example.com');
  assert.equal(created.account.userId, created.userId);
  assert.equal(created.account.balance.amount, 0);
  const storedUser = userRepository.findById(created.userId);
  assert.ok(storedUser);
  assert.notEqual(storedUser.credentials.passwordHash, 'StrongPass1');
  assert.equal(accountRepository.findByUserId(created.userId), created.account);

  assert.equal(controller.ctlCreateAccount('ab', 'bad-email', 'weak', '123'), null);
  assert.equal(controller.ctlCreateAccount('other', 'ammar@example.com', 'StrongPass1', '201000000001'), null);
});

test('TC-AUTH-003 authenticates valid credentials, rejects wrong passwords, and records both attempts', () => {
  const { controller, activityRepository } = controllerFixture();
  const created = controller.ctlCreateAccount('ammar', 'ammar@example.com', 'StrongPass1', '201000000000');
  assert.ok(created);

  const login = controller.ctlLogin(' AMMAR@example.com ', 'StrongPass1', 'web', '127.0.0.1');
  assert.ok(login);
  assert.equal(login.userId, created.userId);
  assert.equal(controller.ctlLogin('ammar@example.com', 'WrongPass1'), null);
  const history = activityRepository.findByUserId(created.userId);
  assert.deepEqual(history.map((entry) => entry.status), ['Failed', 'Success']);
  assert.ok(history.every((entry) => entry.email === 'ammar@example.com'));
});

test('TC-AUTH-004 blocks login after account access is disabled', () => {
  const { controller, userRepository } = controllerFixture();
  const created = controller.ctlCreateAccount('user_2', 'user2@example.com', 'StrongPass1', '201000000002');
  assert.ok(created);
  const user = userRepository.findById(created.userId);
  assert.ok(user);
  user.securitySettings.accountStatus = 'Disabled';

  assert.equal(controller.ctlLogin('user2@example.com', 'StrongPass1'), null);
});

test('TC-AUTH-005 updates profile fields and rejects invalid or duplicate contacts', () => {
  const { controller } = controllerFixture();
  const first = controller.ctlCreateAccount('profile_1', 'first@example.com', 'StrongPass1', '201000000001');
  const second = controller.ctlCreateAccount('profile_2', 'second@example.com', 'StrongPass1', '201000000002');
  assert.ok(first);
  assert.ok(second);

  assert.equal(controller.ctlUpdateUserInfo(first.userId, ' UPDATED@example.com ', '+20 100 000 0099', ' 12 Main St '), true);
  assert.equal(controller.ctlGetAccountDetails(first.userId)?.profile.email, 'updated@example.com');
  assert.equal(controller.ctlGetAccountDetails(first.userId)?.profile.phone, '+20 100 000 0099');
  assert.equal(controller.ctlGetAccountDetails(first.userId)?.profile.address, '12 Main St');
  assert.equal(controller.ctlUpdateUserInfo(first.userId, 'second@example.com', '201000000099', ''), false);
  assert.equal(controller.ctlUpdateUserInfo(first.userId, 'invalid-email', '201000000099', ''), false);
  assert.equal(controller.ctlUpdateUserInfo('missing-user', 'new@example.com', '201000000099', ''), false);
});

test('TC-AUTH-006 changes username and rejects invalid or duplicate values', () => {
  const { controller } = controllerFixture();
  const first = controller.ctlCreateAccount('profile_3', 'third@example.com', 'StrongPass1', '201000000003');
  const second = controller.ctlCreateAccount('profile_4', 'fourth@example.com', 'StrongPass1', '201000000004');
  assert.ok(first);
  assert.ok(second);

  assert.equal(controller.ctlChangeUsername(first.userId, ' New_Name '), true);
  assert.equal(controller.ctlGetAccountDetails(first.userId)?.credentials.username, 'new_name');
  assert.equal(controller.ctlChangeUsername(first.userId, 'profile_4'), false);
  assert.equal(controller.ctlChangeUsername(first.userId, 'x'), false);
  assert.equal(controller.ctlChangeUsername('missing-user', 'valid_name'), false);
});

test('TC-AUTH-007 resets passwords only after validating the old and new credentials', () => {
  const { controller } = controllerFixture();
  const created = controller.ctlCreateAccount('password_1', 'password@example.com', 'StrongPass1', '201000000005');
  assert.ok(created);

  assert.equal(controller.ctlResetPassword(created.userId, 'WrongPass1', 'NewStrong2'), false);
  assert.equal(controller.ctlResetPassword(created.userId, 'StrongPass1', 'weak'), false);
  assert.equal(controller.ctlResetPassword(created.userId, 'StrongPass1', 'NewStrong2'), true);
  assert.equal(controller.ctlLogin('password@example.com', 'StrongPass1'), null);
  assert.ok(controller.ctlLogin('password@example.com', 'NewStrong2'));
  assert.equal(controller.ctlResetPassword('missing-user', 'StrongPass1', 'NewStrong2'), false);
});

test('TC-AUTH-008 enforces two-factor login and validates identity codes', () => {
  const { controller } = controllerFixture();
  const created = controller.ctlCreateAccount('security_1', 'security@example.com', 'StrongPass1', '201000000006');
  assert.ok(created);

  assert.equal(controller.ctlSetTwoFactor(created.userId, true), true);
  assert.equal(controller.ctlLogin('security@example.com', 'StrongPass1'), null);
  assert.ok(controller.ctlLogin('security@example.com', 'StrongPass1', 'browser', 'local', '246810'));
  assert.equal(controller.ctlSetTwoFactor('missing-user', true), false);
  assert.equal(controller.ctlVerifyIdentity(created.userId, '12345', 'email'), false);
  assert.equal(controller.ctlVerifyIdentity(created.userId, '123456', 'email'), true);
  assert.equal(controller.ctlSetTwoFactor(created.userId, false), true);
});

test('TC-AUTH-009 enables, disables, and deletes an existing account', () => {
  const { controller } = controllerFixture();
  const created = controller.ctlCreateAccount('status_1', 'status@example.com', 'StrongPass1', '201000000007');
  assert.ok(created);

  assert.equal(controller.ctlDisableAccount(created.userId), true);
  assert.equal(controller.ctlLogin('status@example.com', 'StrongPass1'), null);
  assert.equal(controller.ctlEnableAccount(created.userId), true);
  assert.ok(controller.ctlLogin('status@example.com', 'StrongPass1'));
  assert.equal(controller.ctlGetLoginActivity(created.userId).length, 2);
  assert.equal(controller.ctlDeleteAccount(created.userId), true);
  assert.equal(controller.ctlGetAccountDetails(created.userId), null);
  assert.equal(controller.ctlDeleteAccount('missing-user'), false);
});

test('TC-CONTROLLER-001 exercises budget, goal, group, report, payment, notification, and bill operations', () => {
  const { controller, userRepository } = controllerFixture();
  userRepository.save({
    userId: 'demo-user',
    credentials: { username: 'demo', passwordHash: 'stored-hash' },
    profile: { email: 'demo@example.com', phone: '201000000000' },
    securitySettings: { twoFactorEnabled: false, accountStatus: 'Active' },
  });
  assert.equal(controller.ctlDemoLogin()?.userId, 'demo-user');

  const budget = controller.ctlCreateBudget('demo-user', 100, '2026-01-01', '2026-12-31', ['food']);
  assert.ok(budget);
  assert.equal(controller.ctlRecordExpense('demo-user', 25, 'food', '2026-06-01', 'card'), true);
  assert.equal(controller.ctlGetBudgets('demo-user')[0].spent, 25);
  assert.equal(controller.ctlGetBudgetTrends('demo-user')[0].amount, 25);

  const goal = controller.ctlSetGoal('demo-user', 'savings', 200, '2030-01-01', 'high');
  assert.ok(goal);
  assert.equal(controller.ctlGetGoals('demo-user').length, 1);
  assert.ok(controller.ctlTrackProgress('demo-user', goal.goalId, true));
  assert.equal(controller.ctlContributeToGoal('demo-user', goal.goalId, 50), true);
  assert.equal(controller.ctlContributeToGoal('demo-user', 'missing-goal', 50), false);

  const group = controller.ctlCreateGroup('Travel fund', ['demo-user'], 500);
  assert.ok(group);
  assert.equal(controller.ctlAddMember(group.groupId, 'friend'), true);
  assert.equal(controller.ctlProcessDeposit(group.groupId, 'demo-user', 75), true);
  assert.equal(controller.ctlRequestGroupWithdrawal(group.groupId, 'demo-user', 25), true);
  assert.match(controller.ctlGenerateGroupReport(group.groupId), /demo-user: 75 USD/);

  assert.match(controller.ctlGenerateIncomeStatement('demo-user'), /Income Statement/);
  assert.match(controller.ctlGenerateMonthlySummary('demo-user'), /Monthly Summary/);
  const report = controller.ctlGenerateReport('demo-user', 'spending');
  assert.ok(report);
  assert.ok(controller.ctlExportToPDF('demo-user', 'spending')?.toString('ascii').startsWith('%PDF'));
  assert.ok(controller.ctlCompareReportPeriods('demo-user', '2026-01-01', '2026-12-31', '2025-01-01', '2025-12-31'));

  assert.equal(controller.ctlProcessPayment('demo-user', 'card', 20, 'merchant'), true);
  const payment = controller.ctlGetPayments('demo-user')[0];
  assert.equal(controller.ctlRequestRefund('demo-user', payment.paymentId, 20, 'duplicate'), true);
  const scheduled = controller.ctlSchedulePayment('demo-user', 'card', 10, 'merchant', 'monthly', '2030-01-01');
  assert.ok(scheduled);
  assert.equal(controller.ctlCancelPayment('demo-user', scheduled.paymentId), true);
  assert.equal(controller.ctlVerifyPaymentMethod('demo-user', 'card', '123'), true);

  assert.equal(controller.ctlSetNotificationPreference('demo-user', 'email', true), true);
  assert.deepEqual(controller.ctlGetNotificationPreferences('demo-user'), { email: true });
  assert.equal(controller.ctlSendAlert('demo-user', 'Budget reminder'), true);
  assert.equal(controller.ctlGetNotificationHistory('demo-user').length, 1);

  const bill = controller.ctlCreateBill('demo-user', 'Utility', 'account-1', 30, '2030-01-01', false);
  assert.ok(bill);
  assert.equal(controller.ctlGetBills('demo-user').length, 1);
  assert.equal(controller.ctlPayBill(bill.billId, 'demo-user')?.status, 'Paid');
});
