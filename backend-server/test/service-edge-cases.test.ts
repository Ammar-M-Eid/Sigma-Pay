import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BudgetRepositoryImpl, GoalRepositoryImpl, TransactionRepositoryImpl } from '../src/data/repositories';
import { IBudgetPlan, IFinancialGoal, ITransaction } from '../src/domain/entities';
import { BudgetService, GoalService } from '../src/services/services';

const usd = { code: 'USD', symbol: '$', exchangeRate: 1 };

test('TC-BUDGET-003 initializes, updates, and analyzes a budget', () => {
  const budgets = new BudgetRepositoryImpl();
  const transactions = new TransactionRepositoryImpl();
  const service = new BudgetService(budgets, transactions);
  const plan: IBudgetPlan = {
    budgetId: '',
    userId: 'budget-user',
    totalAmount: { amount: 100, currency: usd },
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    categories: ['Food'],
    spent: 40,
  };

  const budgetId = service.createBudget(plan);
  assert.match(budgetId, /^[0-9a-f-]{36}$/i);
  assert.equal(service.getBudget(budgetId)?.spent, 0);

  plan.spent = 50;
  service.updateBudget(plan);
  assert.deepEqual(service.analyzeSpending(budgetId), {
    budgetId,
    totalAmount: 100,
    spent: 50,
    remaining: 50,
    percentSpent: 50,
  });
  assert.equal(service.analyzeSpending('missing-budget'), null);
});

test('TC-BUDGET-004 records income without a budget and aggregates only expenses', () => {
  const transactions = new TransactionRepositoryImpl();
  const service = new BudgetService(new BudgetRepositoryImpl(), transactions);

  assert.equal(service.recordExpense('budget-user', 250, 'Income'), true);
  assert.equal(service.recordExpense('budget-user', 40, 'Food'), false);
  assert.equal(service.recordExpense('budget-user', Number.NaN, 'Food'), false);
  assert.equal(service.recordExpense('budget-user', 10, '  '), false);

  const saved: ITransaction = {
    transactionId: 'expense-1',
    userId: 'budget-user',
    amount: { amount: 40, currency: usd },
    category: 'Food',
    date: '2026-01-01T00:00:00.000Z',
    paymentMethod: 'card',
  };
  transactions.save(saved);
  assert.deepEqual(service.getSpendingTrends('budget-user'), [{ category: 'Food', amount: 40, currency: 'USD' }]);
});

test('TC-GOAL-002 initializes goals, tracks progress, and completes contributions', () => {
  const repository = new GoalRepositoryImpl();
  const service = new GoalService(repository);
  const goal: IFinancialGoal = {
    goalId: '',
    userId: 'goal-user',
    goalType: 'Emergency fund',
    targetAmount: { amount: 200, currency: usd },
    currentAmount: { amount: 0, currency: usd },
    deadline: '2099-12-31',
    priorityLevel: 'high',
    state: 'Draft',
  };

  const goalId = service.createGoal(goal);
  assert.match(goalId, /^[0-9a-f-]{36}$/i);
  assert.equal(goal.state, 'Active');
  assert.deepEqual(service.getGoalsByUserId('goal-user'), [goal]);

  service.contributeToGoal(goalId, 50);
  const progress = service.trackProgress(goalId);
  assert.equal(progress?.percentageComplete, 25);
  assert.equal(progress?.remainingAmount.amount, 150);
  assert.equal(progress?.onTrack, true);

  service.contributeToGoal(goalId, 150);
  assert.equal(service.getGoal(goalId)?.state, 'Completed');
  assert.equal(service.trackProgress('missing-goal'), null);
});
