import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

// ── Mocks ─────────────────────────────────────────────────────────────────────
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

const mockContinueAsGuest = vi.fn();
const mockSignInWithGoogle = vi.fn();
const mockSetMyGender = vi.fn();
vi.mock('../../store/authStore', () => ({
  useAuthStore: () => ({
    signInWithGoogle: mockSignInWithGoogle,
    continueAsGuest: mockContinueAsGuest,
    setMyGender: mockSetMyGender,
  }),
}));

import Onboarding from '../../pages/Onboarding';

function renderOnboarding() {
  return render(
    <MemoryRouter>
      <Onboarding />
    </MemoryRouter>
  );
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('Onboarding — initial render', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders without crashing', () => {
    renderOnboarding();
    expect(screen.getByText(/hey buddy/i)).toBeInTheDocument();
  });

  // Regression #14: gender must be null by default (no card pre-selected)
  it('no gender card is pre-selected on load', () => {
    renderOnboarding();
    const maleCard = screen.getByText('Male').closest('button') ?? screen.getByText('Male');
    const femaleCard = screen.getByText('Female').closest('button') ?? screen.getByText('Female');
    // Neither should have the selected/primary styling applied by default
    expect(maleCard?.getAttribute('aria-pressed')).not.toBe('true');
    expect(femaleCard?.getAttribute('aria-pressed')).not.toBe('true');
  });

  // Fix #15: typo corrected
  it('shows the corrected "people" spelling (not "pepole")', () => {
    renderOnboarding();
    expect(screen.queryByText(/pepole/i)).not.toBeInTheDocument();
    expect(screen.getByText(/people/i)).toBeInTheDocument();
  });

  it('"CONTINUE AS GUEST" button is disabled when no gender selected and not agreed', () => {
    renderOnboarding();
    const btn = screen.getByText(/continue as guest/i).closest('button');
    expect(btn).toBeDisabled();
  });

  it('"CONTINUE WITH GOOGLE" button is disabled when terms not agreed', () => {
    renderOnboarding();
    const btn = screen.getByText(/continue with google/i).closest('button');
    expect(btn).toBeDisabled();
  });
});

describe('Onboarding — gender selection', () => {
  beforeEach(() => vi.clearAllMocks());

  it('selecting Male keeps CONTINUE AS GUEST disabled without terms', async () => {
    renderOnboarding();
    await userEvent.click(screen.getByText('Male'));
    const btn = screen.getByText(/continue as guest/i).closest('button');
    expect(btn).toBeDisabled();
  });

  it('agreeing to terms without gender keeps CONTINUE AS GUEST disabled', async () => {
    renderOnboarding();
    const checkbox = screen.getByRole('checkbox');
    await userEvent.click(checkbox);
    const btn = screen.getByText(/continue as guest/i).closest('button');
    expect(btn).toBeDisabled();
  });

  it('selecting gender AND agreeing enables CONTINUE AS GUEST', async () => {
    renderOnboarding();
    await userEvent.click(screen.getByText('Female'));
    await userEvent.click(screen.getByRole('checkbox'));
    const btn = screen.getByText(/continue as guest/i).closest('button');
    expect(btn).not.toBeDisabled();
  });

  it('selecting Others AND agreeing enables CONTINUE AS GUEST', async () => {
    renderOnboarding();
    await userEvent.click(screen.getByText('Others'));
    await userEvent.click(screen.getByRole('checkbox'));
    const btn = screen.getByText(/continue as guest/i).closest('button');
    expect(btn).not.toBeDisabled();
  });
});

describe('Onboarding — sign-in flows', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calls setMyGender and continueAsGuest when guest button clicked', async () => {
    mockContinueAsGuest.mockResolvedValue(undefined);
    renderOnboarding();
    await userEvent.click(screen.getByText('Male'));
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByText(/continue as guest/i));
    await waitFor(() => {
      expect(mockSetMyGender).toHaveBeenCalledWith('male');
      expect(mockContinueAsGuest).toHaveBeenCalledOnce();
    });
  });

  it('navigates to /desktop after successful guest sign-in', async () => {
    mockContinueAsGuest.mockResolvedValue(undefined);
    renderOnboarding();
    await userEvent.click(screen.getByText('Male'));
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByText(/continue as guest/i));
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/desktop');
    });
  });

  it('calls setMyGender and signInWithGoogle when Google button clicked', async () => {
    mockSignInWithGoogle.mockResolvedValue(undefined);
    renderOnboarding();
    await userEvent.click(screen.getByText('Female'));
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByText(/continue with google/i));
    await waitFor(() => {
      expect(mockSetMyGender).toHaveBeenCalledWith('female');
      expect(mockSignInWithGoogle).toHaveBeenCalledOnce();
    });
  });

  it('Google button requires BOTH gender and terms (consistent with guest flow)', async () => {
    renderOnboarding();
    const googleBtn = screen.getByText(/continue with google/i).closest('button');
    // Before anything: disabled
    expect(googleBtn).toBeDisabled();
    // Terms only — still disabled (gender missing)
    await userEvent.click(screen.getByRole('checkbox'));
    expect(googleBtn).toBeDisabled();
    // Gender only — still disabled (terms missing)
    await userEvent.click(screen.getByRole('checkbox')); // uncheck
    await userEvent.click(screen.getByText('Male'));
    expect(googleBtn).toBeDisabled();
    // Both gender AND terms — now enabled
    await userEvent.click(screen.getByRole('checkbox'));
    expect(googleBtn).not.toBeDisabled();
  });
});
