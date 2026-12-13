
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Expenses from './Expenses';

import {
  getSocietyMaintenanceRecords,
  getSocietyExpenses,
  getSocietyContributions,
  addSocietyContribution
} from '../../data/mockFinance';

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      society: 'Gandhi Colony',
      societyCode: 'GC-101',
      name: 'Test Resident',
      unitNumber: 'A-101'
    }
  })
}));

vi.mock('../../data/mockFinance', () => ({
  getSocietyMaintenanceRecords: vi.fn(() => []),
  getSocietyExpenses: vi.fn(() => [
    {
      id: 'EXP-101',
      category: 'Repairs & Plumbing',
      vendor: 'ABC Services',
      amount: 3000,
      status: 'Paid',
      date: '2026-12-10'
    }
  ]),
  getSocietyContributions: vi.fn(() => []),
  addSocietyContribution: vi.fn()
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Expenses Page', () => {

  it('should display expenses recorded by the admin', () => {
    render(<Expenses />);

    fireEvent.click(
      screen.getByRole('button', { name: /Total Expenses/i })
    );

    expect(
  screen.getAllByText('Repairs & Plumbing').length
).toBeGreaterThan(0);
    expect(
      screen.getByText('ABC Services')
    ).toBeInTheDocument();
  });

  it('should reject a contribution below ₹100', () => {
    render(<Expenses />);

    const amountInput = screen.getByLabelText(/Amount/i);

    fireEvent.change(amountInput, {
      target: { value: '50' }
    });

    fireEvent.submit(amountInput.closest('form'));

    expect(
      screen.getByText(/at least ₹100/i)
    ).toBeInTheDocument();

    expect(addSocietyContribution).not.toHaveBeenCalled();
  });

  it('should submit a valid contribution', () => {
    render(<Expenses />);

    const amountInput = screen.getByLabelText(/Amount/i);

    fireEvent.change(amountInput, {
      target: { value: '1000' }
    });

    fireEvent.submit(amountInput.closest('form'));

    expect(addSocietyContribution).toHaveBeenCalledWith(
      'GC-101',
      expect.objectContaining({
        projectId: 'reserve',
        amount: 1000,
        isAnonymous: false
      })
    );

    expect(
      screen.getByRole('status')
    ).toHaveTextContent(/contribution of ₹1,000/i);
  });

});
