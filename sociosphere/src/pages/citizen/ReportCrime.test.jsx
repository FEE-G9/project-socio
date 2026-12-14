import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ReportCrime from './ReportCrime';
import { addCrime } from '../../data/mockCrimes';
import { addIssue } from '../../data/mockIssues';

// Fake the logged-in resident, the theme and the functions that save data
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', name: 'Test Resident', email: 'test@example.com' }
  })
}));

vi.mock('../../context/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light' })
}));

vi.mock('../../data/mockCrimes', () => ({ addCrime: vi.fn() }));
vi.mock('../../data/mockIssues', () => ({ addIssue: vi.fn() }));

const renderPage = () => {
  render(
    <MemoryRouter>
      <ReportCrime />
    </MemoryRouter>
  );
  return userEvent.setup();
};

const submitButton = () => screen.getByRole('button', { name: /Submit Crime Report/i });
const descriptionBox = () => screen.getByPlaceholderText(/Provide exact facts/i);

// Fills the two empty required fields
const fillForm = async (user) => {
  await user.selectOptions(screen.getByRole('combobox'), 'theft');
  await user.type(descriptionBox(), 'My bicycle was stolen');
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('Report Crime Page', () => {

  it('should keep the submit button disabled on an empty form', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Report a Crime or Incident' })).toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
  });

  it('should enable submit only after a category and a real description', async () => {
    const user = renderPage();

    await user.selectOptions(screen.getByRole('combobox'), 'theft');
    await user.type(descriptionBox(), '   ');
    expect(submitButton()).toBeDisabled();

    await user.type(descriptionBox(), 'My bicycle was stolen');
    expect(submitButton()).toBeEnabled();
  });

  it('should disable submit when the location is removed', async () => {
    const user = renderPage();
    await fillForm(user);

    await user.clear(screen.getByDisplayValue('Sector 4 - Central Promenade'));

    expect(submitButton()).toBeDisabled();
  });

  it('should save the report and show the success screen', async () => {
    const user = renderPage();
    await fillForm(user);

    await user.click(submitButton());

    expect(screen.getByRole('heading', { name: /Incident Report Submitted/i })).toBeInTheDocument();
    expect(addCrime).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'Theft & Burglary',
        description: 'My bicycle was stolen',
        priority: 'HIGH PRIORITY',
        reporterName: 'Test Resident'
      })
    );
    expect(addIssue).toHaveBeenCalledTimes(1);
  });

  it('should hide the identity of an anonymous reporter', async () => {
    const user = renderPage();
    await fillForm(user);

    // The anonymous switch has no text, so find it from the row it sits in
    const row = screen.getByText('Submit Anonymously').closest('div.justify-between');
    await user.click(row.querySelector('button'));
    expect(screen.queryByPlaceholderText('Your Name (Optional)')).not.toBeInTheDocument();

    await user.click(submitButton());

    expect(addCrime).toHaveBeenCalledWith(
      expect.objectContaining({
        reporterName: 'Anonymous Resident',
        reportedByEmail: '',
        reportedById: ''
      })
    );
  });

  it('should mark the report as critical when Critical Threat is chosen', async () => {
    const user = renderPage();
    await fillForm(user);

    await user.click(screen.getByRole('button', { name: /Critical Threat/i }));
    await user.click(submitButton());

    expect(addCrime).toHaveBeenCalledWith(
      expect.objectContaining({ priority: 'CRITICAL PRIORITY' })
    );
  });

  it('should return to the form to report another incident', async () => {
    const user = renderPage();
    await fillForm(user);
    await user.click(submitButton());

    await user.click(screen.getByRole('button', { name: /Submit Another Incident/i }));

    expect(screen.getByRole('heading', { name: 'Report a Crime or Incident' })).toBeInTheDocument();
  });

});
