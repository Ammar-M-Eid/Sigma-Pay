import { randomUUID as uuidv4 } from 'crypto';
import {
  IAccount,
  IUserAccount,
  IBudgetPlan,
  IFinancialGoal,
  IGoalProgress,
  IGroupSavings,
  IPayment,
  IReport,
  INotification,
  IMoney,
  ILoginActivity,
  IBill,
} from '../domain/entities';
import {
  IAccountService,
  IBudgetService,
  IGoalService,
  IGroupSavingsService,
  IPaymentsServiceBL,
  IReportingService,
  INotificationServiceBL,
  ILoginActivityService,
  IBillService,
  IBudgetAnalysis,
  IPaymentOperationResult,
  IRecurringSchedule,
  IReportFilter,
} from '../domain/serviceInterfaces';
import {
  IAccountsRepository,
  IUserRepository,
  ITransactionRepository,
  IBudgetRepository,
  IGoalRepository,
  IPaymentRepository,
  IGroupSavingsRepository,
  INotificationRepository,
  ILoginActivityRepository,
  IBillRepository,
} from '../domain/repositoryInterfaces';

// Service Implementations - Business Logic Layer

export class AccountService implements IAccountService {
  constructor(
    private accountsRepository: IAccountsRepository,
    private userRepository: IUserRepository
  ) {}

  createAccount(account: IAccount): string {
    return this.accountsRepository.save(account);
  }

  getAccount(accountId: string): IAccount | null {
    return this.accountsRepository.findById(accountId);
  }

  updateAccount(account: IAccount): void {
    this.accountsRepository.save(account);
  }

  saveUser(user: IUserAccount): string {
    return this.userRepository.save(user);
  }

  findUserByEmail(email: string): IUserAccount | null {
    return this.userRepository.findByEmail(email);
  }

  findUserByUsername(username: string): IUserAccount | null {
    return this.userRepository.findByUsername(username);
  }

  findUserByPhone(phone: string): IUserAccount | null {
    return this.userRepository.findByPhone(phone);
  }

  deleteAccount(accountId: string): void {
    this.accountsRepository.deleteByUserId(accountId);
    this.userRepository.delete(accountId);
  }

  getUserAccount(userId: string): IUserAccount | null {
    return this.userRepository.findById(userId);
  }
}

export class LoginActivityService implements ILoginActivityService {
  constructor(private activityRepository: ILoginActivityRepository) {}

  record(activity: ILoginActivity): void {
    this.activityRepository.save(activity);
  }

  getByUserId(userId: string): ILoginActivity[] {
    return this.activityRepository.findByUserId(userId);
  }
}

export class BudgetService implements IBudgetService {
  constructor(
    private budgetRepository: IBudgetRepository,
    private transactionRepository: ITransactionRepository
  ) {}

  createBudget(plan: IBudgetPlan): string {
    if (!plan.budgetId) {
      plan.budgetId = uuidv4();
    }
    plan.spent = 0;
    return this.budgetRepository.save(plan);
  }

  updateBudget(plan: IBudgetPlan): void {
    this.budgetRepository.save(plan);
  }

  deleteBudget(budgetId: string): void {
    // Mock implementation
  }

  getBudget(budgetId: string): IBudgetPlan | null {
    return this.budgetRepository.findById(budgetId);
  }

  recordExpense(userId: string, amount: number, category: string): boolean {
    if (!Number.isFinite(amount) || amount <= 0 || !category.trim()) return false;
    const budgets = this.budgetRepository.findByUserId(userId);
    const isIncome = category.trim().toLowerCase() === 'income';
    if (isIncome || budgets.length > 0) {
      if (!isIncome) {
      const budget = budgets[0];
      budget.spent += amount;
      this.budgetRepository.save(budget);
      }

      // Create transaction record
      const transaction = {
        transactionId: uuidv4(),
        userId,
        amount: { amount, currency: { code: 'USD', symbol: '$', exchangeRate: 1 } } as IMoney,
        category,
        date: new Date().toISOString(),
        paymentMethod: 'card',
      };
      this.transactionRepository.save(transaction);
      return true;
    }
    return false;
  }

  analyzeSpending(budgetId: string): IBudgetAnalysis | null {
    const budget = this.budgetRepository.findById(budgetId);
    if (budget) {
      const percentSpent = (budget.spent / budget.totalAmount.amount) * 100;
      return {
        budgetId,
        totalAmount: budget.totalAmount.amount,
        spent: budget.spent,
        remaining: budget.totalAmount.amount - budget.spent,
        percentSpent,
      };
    }
    return null;
  }

  getBudgetsByUserId(userId: string): IBudgetPlan[] {
    return this.budgetRepository.findByUserId(userId);
  }

  getSpendingTrends(userId: string): Array<{ category: string; amount: number; currency: string }> {
    const totals = new Map<string, number>();
    for (const transaction of this.transactionRepository.findByUserId(userId)) {
      if (transaction.category.toLowerCase() === 'income') continue;
      totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount.amount);
    }
    return [...totals.entries()].map(([category, amount]) => ({ category, amount, currency: 'USD' }));
  }
}

export class GoalService implements IGoalService {
  constructor(private goalRepository: IGoalRepository) {}

  createGoal(goal: IFinancialGoal): string {
    if (!goal.goalId) {
      goal.goalId = uuidv4();
    }
    if (!goal.currentAmount) {
      goal.currentAmount = { amount: 0, currency: goal.targetAmount.currency };
    }
    goal.state = 'Active';
    return this.goalRepository.save(goal);
  }

  updateGoal(goal: IFinancialGoal): void {
    this.goalRepository.save(goal);
  }

  getGoal(goalId: string): IFinancialGoal | null {
    return this.goalRepository.findById(goalId);
  }

  getGoalsByUserId(userId: string): IFinancialGoal[] {
    return this.goalRepository.findByUserId(userId);
  }

  trackProgress(goalId: string): IGoalProgress | null {
    const goal = this.goalRepository.findById(goalId);
    if (goal) {
      const percentageComplete = (goal.currentAmount.amount / goal.targetAmount.amount) * 100;
      const remainingAmount: IMoney = {
        amount: goal.targetAmount.amount - goal.currentAmount.amount,
        currency: goal.targetAmount.currency,
      };
      const deadline = new Date(goal.deadline);
      const now = new Date();
      const daysRemaining = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      return {
        goalId,
        percentageComplete,
        remainingAmount,
        daysRemaining,
        onTrack: percentageComplete >= 50 || daysRemaining > 30,
      };
    }
    return null;
  }

  contributeToGoal(goalId: string, amount: number): void {
    const goal = this.goalRepository.findById(goalId);
    if (goal) {
      goal.currentAmount.amount += amount;
      if (goal.currentAmount.amount >= goal.targetAmount.amount) {
        goal.state = 'Completed';
      }
      this.goalRepository.save(goal);
    }
  }
}

export class GroupSavingsService implements IGroupSavingsService {
  constructor(private groupSavingsRepository: IGroupSavingsRepository) {}

  createGroup(group: IGroupSavings): string {
    if (!group.groupId) {
      group.groupId = uuidv4();
    }
    if (!group.currentAmount) {
      group.currentAmount = { amount: 0, currency: group.targetAmount.currency };
    }
    return this.groupSavingsRepository.save(group);
  }

  joinGroup(groupId: string, userId: string): void {
    const group = this.groupSavingsRepository.findById(groupId);
    if (group && !group.members.includes(userId)) {
      group.members.push(userId);
      this.groupSavingsRepository.save(group);
    }
  }

  contribute(groupId: string, userId: string, amount: number): boolean {
    const group = this.groupSavingsRepository.findById(groupId);
    if (!group || !group.members.includes(userId) || !Number.isFinite(amount) || amount <= 0) return false;
    group.contributions ??= new Map<string, number>();
    group.contributions.set(userId, (group.contributions.get(userId) ?? 0) + amount);
    group.currentAmount.amount += amount;
    this.groupSavingsRepository.save(group);
    return true;
  }

  requestWithdrawal(groupId: string, userId: string, amount: number): boolean {
    const group = this.groupSavingsRepository.findById(groupId);
    if (!group || !group.members.includes(userId) || !Number.isFinite(amount) || amount <= 0) return false;
    const contributed = group.contributions?.get(userId) ?? 0;
    const pending = (group.withdrawalRequests ?? []).filter((request) => request.memberId === userId && request.status === 'Pending').reduce((total, request) => total + request.amount, 0);
    if (amount > contributed - pending) return false;
    group.withdrawalRequests ??= [];
    group.withdrawalRequests.push({ requestId: uuidv4(), memberId: userId, amount, requestedAt: new Date().toISOString(), status: 'Pending' });
    this.groupSavingsRepository.save(group);
    return true;
  }

  generateGroupReport(groupId: string): string {
    const group = this.groupSavingsRepository.findById(groupId);
    if (group) {
      const contributions = [...(group.contributions ?? new Map<string, number>())].map(([memberId, amount]) => `${memberId}: ${amount} ${group.currentAmount.currency.code}`).join('\n') || 'No member contributions recorded';
      return `Group: ${group.groupName}\nTarget: ${group.targetAmount.amount} ${group.targetAmount.currency.code}\nCurrent: ${group.currentAmount.amount} ${group.currentAmount.currency.code}\nMembers: ${group.members.length}\nContributions:\n${contributions}`;
    }
    return 'Group not found';
  }
}

export class PaymentsServiceBL implements IPaymentsServiceBL {
  constructor(private paymentRepository: IPaymentRepository) {}

  processPayment(payment: IPayment): IPaymentOperationResult {
    if (payment.state !== 'Pending') {
      return { success: false, message: 'Payment must be pending before processing' };
    }
    if (!payment.paymentId) {
      payment.paymentId = uuidv4();
    }
    payment.state = 'Completed';
    payment.timestamp = new Date().toISOString();
    this.paymentRepository.save(payment);
    return { success: true, paymentId: payment.paymentId };
  }

  scheduleRecurringPayment(payment: IPayment, schedule: IRecurringSchedule): string | null {
    if (payment.state !== 'Pending') return null;
    payment.paymentId ||= uuidv4();
    payment.state = 'Scheduled';
    payment.timestamp = new Date().toISOString();
    payment.recurrenceFrequency = schedule.frequency;
    payment.nextRunAt = schedule.nextRunAt;
    return this.paymentRepository.save(payment);
  }

  cancelPayment(paymentId: string): boolean {
    const payment = this.paymentRepository.findById(paymentId);
    if (!payment || payment.state !== 'Scheduled') return false;
    payment.state = 'Cancelled';
    this.paymentRepository.save(payment);
    return true;
  }

  refundPayment(paymentId: string): IPaymentOperationResult {
    const payment = this.paymentRepository.findById(paymentId);
    if (payment?.state === 'Completed') {
      payment.state = 'Refunded';
      this.paymentRepository.save(payment);
      return { success: true, message: 'Refund processed' };
    }
    return { success: false, message: payment ? 'Only completed payments can be refunded' : 'Payment not found' };
  }

  getPaymentsByUserId(userId: string): IPayment[] {
    return this.paymentRepository.findByUserId(userId);
  }
}

export class BillService implements IBillService {
  constructor(private billRepository: IBillRepository) {}

  createBill(bill: IBill): string {
    bill.status = 'Scheduled';
    return this.billRepository.save(bill);
  }

  getBillsByUserId(userId: string): IBill[] {
    return this.billRepository.findByUserId(userId);
  }

  payBill(billId: string, userId: string): IBill | null {
    const bill = this.billRepository.findById(billId);
    if (!bill || bill.userId !== userId || bill.status !== 'Scheduled') return null;
    bill.status = 'Paid';
    bill.paidAt = new Date().toISOString();
    this.billRepository.save(bill);
    return bill;
  }
}

export class ReportingService implements IReportingService {
  constructor(private transactionRepository: ITransactionRepository) {}

  comparePeriods(userId: string, currentStart: string, currentEnd: string, previousStart: string, previousEnd: string) {
    const ranges = [[currentStart, currentEnd], [previousStart, previousEnd]].map(([startDate, endDate]) => ({
      start: new Date(`${startDate}T00:00:00.000Z`).getTime(),
      end: new Date(`${endDate}T23:59:59.999Z`).getTime(),
    }));
    if (!userId || ranges.some(({ start, end }) => !Number.isFinite(start) || !Number.isFinite(end) || start > end)) return null;
    const transactions = this.transactionRepository.findByUserId(userId).filter((transaction) => transaction.category.toLowerCase() !== 'income');
    const spentIn = (range: { start: number; end: number }) => transactions.filter((transaction) => {
      const date = new Date(transaction.date).getTime();
      return date >= range.start && date <= range.end;
    }).reduce((total, transaction) => total + transaction.amount.amount, 0);
    const currentSpent = spentIn(ranges[0]);
    const previousSpent = spentIn(ranges[1]);
    const change = currentSpent - previousSpent;
    return { currentSpent, previousSpent, change, changePercent: previousSpent === 0 ? null : Number((change / previousSpent * 100).toFixed(2)) };
  }

  generateReport(filter: IReportFilter, type: string): IReport | null {
    if (!filter?.userId || !['monthly', 'income', 'spending'].includes(type)) return null;
    const start = filter.startDate ? new Date(`${filter.startDate}T00:00:00`).getTime() : Number.NEGATIVE_INFINITY;
    const end = filter.endDate ? new Date(`${filter.endDate}T23:59:59.999`).getTime() : Number.POSITIVE_INFINITY;
    if ((Number.isNaN(start) && filter.startDate) || (Number.isNaN(end) && filter.endDate) || start > end) return null;
    const transactions = this.transactionRepository.findByUserId(filter.userId).filter((transaction) => {
      const date = new Date(transaction.date).getTime();
      return date >= start && date <= end;
    });
    const income = transactions.filter((transaction) => transaction.category.toLowerCase() === 'income').reduce((sum, transaction) => sum + transaction.amount.amount, 0);
    const expenses = transactions.filter((transaction) => transaction.category.toLowerCase() !== 'income');
    const spent = expenses.reduce((sum, transaction) => sum + transaction.amount.amount, 0);
    const categoryTotals = new Map<string, number>();
    expenses.forEach((transaction) => categoryTotals.set(transaction.category, (categoryTotals.get(transaction.category) ?? 0) + transaction.amount.amount));
    const range = `${filter.startDate ?? 'all'} to ${filter.endDate ?? 'date'}`;
    const content = type === 'income'
      ? `Income statement (${range})\nIncome: $${income.toFixed(2)}\nExpenses: $${spent.toFixed(2)}\nNet: $${(income - spent).toFixed(2)}`
      : type === 'spending'
        ? `Spending report (${range})\nTransactions: ${expenses.length}\nTotal spent: $${spent.toFixed(2)}\nBy category:\n${[...categoryTotals].map(([category, amount]) => `${category}: $${amount.toFixed(2)}`).join('\n') || 'No spending recorded.'}`
        : `Activity summary (${range})\nExpense transactions: ${expenses.length}\nIncome transactions: ${transactions.length - expenses.length}\nTotal spent: $${spent.toFixed(2)}\nIncome recorded: $${income.toFixed(2)}`;
    return {
      reportId: uuidv4(),
      userId: filter.userId,
      reportType: type,
      generatedAt: new Date().toISOString(),
      content,
    };
  }

  generateIncomeStatement(userId: string): string {
    const transactions = this.transactionRepository.findByUserId(userId);
    const totalIncome = transactions
      .filter((t) => t.category.toLowerCase() === 'income')
      .reduce((sum, t) => sum + t.amount.amount, 0);
    const totalExpenses = transactions
      .filter((t) => t.category.toLowerCase() !== 'income')
      .reduce((sum, t) => sum + t.amount.amount, 0);

    return `Income Statement for User ${userId}\nTotal Income: $${totalIncome}\nTotal Expenses: $${totalExpenses}\nNet: $${totalIncome - totalExpenses}`;
  }

  generateMonthlySummary(userId: string): string {
    const transactions = this.transactionRepository.findByUserId(userId);
    const expenses = transactions.filter((t) => t.category.toLowerCase() !== 'income');
    return `Monthly Summary for User ${userId}\nExpense Transactions: ${expenses.length}\nTotal Spent: $${expenses.reduce((sum, t) => sum + t.amount.amount, 0)}`;
  }

  exportToPDF(report: IReport): Buffer {
    const safeText = (value: string) => value
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/[^\x20-\x7e]/g, '?');
    const escapePdfString = (value: string) => safeText(value)
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)');
    const wrapLine = (line: string, width = 92): string[] => {
      const words = safeText(line).trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) return [''];
      const wrapped: string[] = [];
      let current = '';
      for (const word of words) {
        if (word.length > width) {
          if (current) wrapped.push(current);
          current = '';
          for (let offset = 0; offset < word.length; offset += width) wrapped.push(word.slice(offset, offset + width));
          continue;
        }
        const candidate = current ? `${current} ${word}` : word;
        if (candidate.length > width) {
          wrapped.push(current);
          current = word;
        } else current = candidate;
      }
      if (current) wrapped.push(current);
      return wrapped;
    };

    const reportLines = report.content.split(/\r?\n/).flatMap((line) => wrapLine(line));
    const firstPageCapacity = 41;
    const pageCount = reportLines.length <= firstPageCapacity
      ? 1
      : 1 + Math.ceil((reportLines.length - firstPageCapacity) / 44);
    const pages: string[][] = [];
    let cursor = 0;
    for (let pageIndex = 0; pageIndex < pageCount; pageIndex += 1) {
      const header = pageIndex === 0
        ? [
          'SigmaPay Financial Report',
          `Report type: ${report.reportType}`,
          `Account: ${report.userId}`,
          `Generated at: ${report.generatedAt}`,
          '----------------------------------------------------------------',
        ]
        : ['SigmaPay Financial Report (continued)', '----------------------------------------------------------------'];
      const capacity = 47 - header.length - 1;
      const body = reportLines.slice(cursor, cursor + capacity);
      cursor += body.length;
      pages.push([...header, ...body, `Page ${pageIndex + 1} of ${pageCount}`]);
    }

    const objects: string[] = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      `<< /Type /Pages /Kids [${pages.map((_, index) => `${4 + index * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ];
    pages.forEach((lines, index) => {
      const pageObjectId = 4 + index * 2;
      const contentObjectId = pageObjectId + 1;
      const commands = ['BT'];
      let y = 790;
      lines.forEach((line, lineIndex) => {
        if (lineIndex === 0 && index === 0) commands.push('/F1 16 Tf');
        else commands.push('/F1 10 Tf');
        commands.push(`1 0 0 1 50 ${y} Tm (${escapePdfString(line)}) Tj`);
        y -= 15;
      });
      commands.push('ET');
      const stream = commands.join('\n');
      objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectId} 0 R >>`);
      objects.push(`<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}\nendstream`);
    });

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    objects.forEach((object, index) => {
      offsets.push(Buffer.byteLength(pdf, 'ascii'));
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xrefOffset = Buffer.byteLength(pdf, 'ascii');
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.slice(1).forEach((offset) => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n`; });
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    return Buffer.from(pdf, 'ascii');
  }
}

export class NotificationServiceBL implements INotificationServiceBL {
  constructor(private notificationRepository: INotificationRepository) {}

  sendNotification(notification: INotification): void {
    if (!notification.notificationId) {
      notification.notificationId = uuidv4();
    }
    notification.timestamp = new Date().toISOString();
    notification.read = false;
    this.notificationRepository.save(notification);
  }

  sendAlert(userId: string, message: string): boolean {
    const notification: INotification = {
      notificationId: uuidv4(),
      userId,
      message,
      timestamp: new Date().toISOString(),
      read: false,
      type: 'alert',
    };
    this.notificationRepository.save(notification);
    return true;
  }

  getNotifications(userId: string): INotification[] {
    return this.notificationRepository.findByUserId(userId);
  }
}
