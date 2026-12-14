import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import FAQs, { FAQ_DATA } from './FAQs';

// Fake the logged-out visitor and the theme, so we test only the FAQ page
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: null })
}));

vi.mock('../../context/ThemeContext', () => ({
  useTheme: () => ({ theme: 'light', toggleTheme: vi.fn() })
}));

const renderPage = () => {
  render(
    <MemoryRouter>
      <FAQs />
    </MemoryRouter>
  );
  return userEvent.setup();
};

const searchBox = () => screen.getByLabelText('Search frequently asked questions');

beforeEach(() => {
  localStorage.clear();
});

describe('FAQs Page', () => {

  it('should show the heading and every question', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: /Frequently Asked Questions/i })).toBeInTheDocument();
    expect(screen.getByText(`${FAQ_DATA.length} Questions`)).toBeInTheDocument();
  });

  it('should filter questions when the user searches', async () => {
    const user = renderPage();

    await user.type(searchBox(), 'pothole');

    expect(screen.getByText(/report a civic problem like a pothole/i)).toBeInTheDocument();
    expect(screen.queryByText(/Is SocioSphere free/i)).not.toBeInTheDocument();
  });

  it('should show a message when nothing matches the search', async () => {
    const user = renderPage();

    await user.type(searchBox(), 'zzzzzz');

    expect(screen.getByText('No matching questions found')).toBeInTheDocument();
  });

  it('should bring all questions back after clearing filters', async () => {
    const user = renderPage();

    await user.type(searchBox(), 'zzzzzz');
    await user.click(screen.getByRole('button', { name: 'Clear Filters' }));

    expect(searchBox()).toHaveValue('');
    expect(screen.getByText(`${FAQ_DATA.length} Questions`)).toBeInTheDocument();
  });

  it('should show only finance questions for the Fees & Finance tab', async () => {
    const user = renderPage();
    const financeCount = FAQ_DATA.filter((faq) => faq.category === 'finance').length;

    await user.click(screen.getByRole('button', { name: /^Fees & Finance\s*\d+$/ }));

    expect(screen.getByText(`${financeCount} Questions`)).toBeInTheDocument();
    expect(screen.queryByText(/Is SocioSphere free/i)).not.toBeInTheDocument();
  });

  it('should open and close an answer when its question is clicked', async () => {
    const user = renderPage();
    const question = screen.getByRole('button', { name: /find my Society \/ Colony Code/i });

    expect(question).toHaveAttribute('aria-expanded', 'false');

    await user.click(question);
    expect(question).toHaveAttribute('aria-expanded', 'true');

    await user.click(question);
    expect(question).toHaveAttribute('aria-expanded', 'false');
  });

  it('should save a question sent to the colony admin', async () => {
    const user = renderPage();

    await user.click(screen.getByRole('button', { name: 'Ask Colony Admin' }));
    await user.type(screen.getByPlaceholderText('e.g., Aryan Sharma'), 'Asha');
    await user.type(screen.getByPlaceholderText('e.g., Block B, Flat 304'), 'A-101');
    await user.type(screen.getByPlaceholderText(/Type your question/i), 'Where do I park?');
    await user.click(screen.getByRole('button', { name: 'Submit Question' }));

    expect(screen.getByText('Question Submitted Successfully!')).toBeInTheDocument();

    const saved = JSON.parse(localStorage.getItem('sociosphere_user_faq_inquiries'));
    expect(saved[0]).toMatchObject({ name: 'Asha', flat: 'A-101', questionText: 'Where do I park?' });
  });

});
