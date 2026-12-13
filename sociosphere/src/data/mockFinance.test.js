import { describe, it, expect, beforeEach, vi } from 'vitest';

import {
  getSocietyExpenses,
  addSocietyExpense,
  approveSocietyExpense,
  getSocietyContributions,
  addSocietyContribution
} from './mockFinance.js';
beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});
describe('Expenses Feature', () => {

  it('should retrieve all expenses for Gandhi Colony', () => {
    const expenses = getSocietyExpenses('GC-101');

    expect(expenses).toHaveLength(7);
    expect(expenses[0].id).toBe('EXP-101');
    expect(expenses[0].category).toBe('Security Salaries');
  });
  it('should add a new expense', () => {
  const expenses = addSocietyExpense('GC-101', {
    category: 'Repairs & Plumbing',
    vendor: 'ABC Services',
    amount: 3000
  });

  expect(expenses).toHaveLength(8);
  expect(expenses[0].amount).toBe(3000);
  expect(expenses[0].vendor).toBe('ABC Services');
});
it('should approve a pending expense', () => {
  const expenses = approveSocietyExpense('GC-101', 'EXP-106');

  const approvedExpense = expenses.find(
    expense => expense.id === 'EXP-106'
  );

  expect(approvedExpense.status).toBe('Paid');
});
it('should save the new expense in localStorage', () => {
  addSocietyExpense('GC-101', {
    category: 'Repairs & Plumbing',
    vendor: 'ABC Services',
    amount: 3000
  });

  const savedExpenses = getSocietyExpenses('GC-101');

  expect(savedExpenses[0].amount).toBe(3000);
  expect(savedExpenses[0].vendor).toBe('ABC Services');
});
it('should keep contributions separate from expenses', () => {
  addSocietyContribution('GC-101', {
    projectId: 'PROJ-101',
    projectName: 'Garden Renovation',
    amount: 1000,
    isAnonymous: false,
    name: 'Rahul'
  });

  const expenses = getSocietyExpenses('GC-101');
  const contributions = getSocietyContributions('GC-101');

  expect(expenses).toHaveLength(7);
  expect(contributions).toHaveLength(1);
});
});
