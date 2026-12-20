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
  ILoginActivity,
  IBill,
} from './entities';

// Service Interfaces - matching UML diagram

export interface IBudgetAnalysis {
  budgetId: string;
  totalAmount: number;
  spent: number;
  remaining: number;
  percentSpent: number;
}

export interface IPaymentOperationResult {
  success: boolean;
  message?: string;
  paymentId?: string;
}

export interface IRecurringSchedule {
  frequency: string;
  nextRunAt: string;
}

export interface IReportFilter {
  userId: string;
  startDate?: string;
  endDate?: string;
}

export interface IAccountService {
  createAccount(account: IAccount): string;
  getAccount(accountId: string): IAccount | null;
  updateAccount(account: IAccount): void;
  deleteAccount(accountId: string): void;
  saveUser(user: IUserAccount): string;
  findUserByEmail(email: string): IUserAccount | null;
  findUserByUsername(username: string): IUserAccount | null;
  findUserByPhone(phone: string): IUserAccount | null;
  getUserAccount(userId: string): IUserAccount | null;
}

export interface ILoginActivityService {
  record(activity: ILoginActivity): void;
  getByUserId(userId: string): ILoginActivity[];
}

export interface IBudgetService {
  createBudget(plan: IBudgetPlan): string;
  updateBudget(plan: IBudgetPlan): void;
  deleteBudget(budgetId: string): void;
  getBudget(budgetId: string): IBudgetPlan | null;
  recordExpense(userId: string, amount: number, category: string): boolean;
  analyzeSpending(budgetId: string): IBudgetAnalysis | null;
  getBudgetsByUserId(userId: string): IBudgetPlan[];
  getSpendingTrends(userId: string): Array<{ category: string; amount: number; currency: string }>;
}

export interface IGoalService {
  createGoal(goal: IFinancialGoal): string;
  updateGoal(goal: IFinancialGoal): void;
  trackProgress(goalId: string): IGoalProgress | null;
  contributeToGoal(goalId: string, amount: number): void;
  getGoal(goalId: string): IFinancialGoal | null;
  getGoalsByUserId(userId: string): IFinancialGoal[];
}

export interface IGroupSavingsService {
  createGroup(group: IGroupSavings): string;
  joinGroup(groupId: string, userId: string): void;
  contribute(groupId: string, userId: string, amount: number): boolean;
  requestWithdrawal(groupId: string, userId: string, amount: number): boolean;
  generateGroupReport(groupId: string): string;
}

export interface IPaymentsServiceBL {
  processPayment(payment: IPayment): IPaymentOperationResult;
  scheduleRecurringPayment(payment: IPayment, schedule: IRecurringSchedule): string | null;
  cancelPayment(paymentId: string): boolean;
  refundPayment(paymentId: string): IPaymentOperationResult;
  getPaymentsByUserId(userId: string): IPayment[];
}

export interface IBillService {
  createBill(bill: IBill): string;
  getBillsByUserId(userId: string): IBill[];
  payBill(billId: string, userId: string): IBill | null;
}

export interface IReportingService {
  generateReport(filter: IReportFilter, type: string): IReport | null;
  comparePeriods(userId: string, currentStart: string, currentEnd: string, previousStart: string, previousEnd: string): { currentSpent: number; previousSpent: number; change: number; changePercent: number | null } | null;
  generateIncomeStatement(userId: string): string;
  generateMonthlySummary(userId: string): string;
  exportToPDF(report: IReport): Buffer;
}

export interface INotificationServiceBL {
  sendNotification(notification: INotification): void;
  sendAlert(userId: string, message: string): boolean;
  getNotifications(userId: string): INotification[];
}
