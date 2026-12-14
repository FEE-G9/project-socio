import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Members from './Members';
import ManageEmergency from './ManageEmergency';
import ManageEvents from './ManageEvents';
import Announcements from '../citizen/Announcements';
import AdminSOSReceiver from '../../components/ui/AdminSOSReceiver';
import { AlertProvider, useAlert } from '../../context/AlertContext';

// Mock AuthContext with Gandhi Colony sole admin Vansh Goyal
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'gc-admin-1',
      name: 'Vansh Goyal',
      email: 'goyalvansh63708@gmail.com',
      role: 'authority',
      type: 'member',
      society: 'Gandhi Colony',
      societyCode: 'GC-101',
      communityId: 'colony-gandhi',
    },
    isAuthenticated: true,
  }),
}));

// Mock Web Audio API siren utility so jsdom never attempts audio playback
vi.mock('../../utils/audioAlarm', () => ({
  default: {
    startSiren: vi.fn(),
    startWarningBeeps: vi.fn(),
    playChime: vi.fn(),
    stop: vi.fn(),
  },
}));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.clearAllMocks();
});

describe('Member 4 Authority Directory UI (Members.jsx)', () => {
  it('displays society-locked Gandhi Colony header and validates empty Add Person form', () => {
    render(
      <MemoryRouter>
        <Members />
      </MemoryRouter>
    );

    expect(screen.getByText(/Gandhi Colony Directory & Members/i)).toBeInTheDocument();
    expect(screen.getByText('Vansh Goyal')).toBeInTheDocument();

    // Open Direct Admin Registration modal
    fireEvent.click(screen.getByRole('button', { name: /Add Person/i }));
    expect(screen.getByText(/Direct Admin Registration/i)).toBeInTheDocument();

    // Submit empty form to trigger controlled form validation errors
    fireEvent.click(screen.getByRole('button', { name: /Save to Database/i }));
    expect(screen.getByText('Full Name is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Phone is required')).toBeInTheDocument();
  });

  it('directly adds a verified resident without approval request and shows confirmation toast', () => {
    render(
      <MemoryRouter>
        <Members />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Add Person/i }));

    fireEvent.change(screen.getByPlaceholderText('e.g. Ramesh Chandra'), {
      target: { value: 'Karan Malhotra' },
    });
    fireEvent.change(screen.getByPlaceholderText('name@sociosphere.io'), {
      target: { value: 'karan.new@sociosphere.io' },
    });
    fireEvent.change(screen.getByPlaceholderText('9876543210'), {
      target: { value: '9876512345' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. 34'), {
      target: { value: '31' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. Doctor, Architect'), {
      target: { value: 'Civil Engineer' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. Flat 304'), {
      target: { value: 'Flat 608' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save to Database/i }));

    expect(
      screen.getByText(/Karan Malhotra directly added to Gandhi Colony database as Verified Resident/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Karan Malhotra')).toBeInTheDocument();
  });
});

// Helper component to trigger a Citizen SOS inside the real AlertProvider during test
function CitizenSOSTriggerButton() {
  const { triggerCitizenSOS } = useAlert();
  return (
    <button
      type="button"
      onClick={() =>
        triggerCitizenSOS({
          id: 'SOS-TEST-77',
          senderName: 'Priya Patel',
          senderPhone: '+91 98100 55443',
          residence: 'Flat 304',
          block: 'Block A',
          unit: 'Block A - Flat 304',
          society: 'Gandhi Colony',
          type: 'Medical Crisis',
          note: 'Urgent medical assistance needed in Flat 304.',
        })
      }
    >
      Trigger Test SOS
    </button>
  );
}

describe('Member 4 Emergency Command & SOS Lifecycle (AdminSOSReceiver + ManageEmergency)', () => {
  it('silences takeover modal while preserving active distress call until marked handled', () => {
    render(
      <MemoryRouter>
        <AlertProvider>
          <CitizenSOSTriggerButton />
          <AdminSOSReceiver />
          <ManageEmergency />
        </AlertProvider>
      </MemoryRouter>
    );

    // 1. Trigger Citizen SOS -> Takeover modal opens immediately
    fireEvent.click(screen.getByRole('button', { name: /Trigger Test SOS/i }));
    expect(screen.getByText(/CITIZEN SOS ALARM TRIGGERED/i)).toBeInTheDocument();

    // 2. Click "Silence the Alarm" -> Takeover closes, distress call STAYS active in Emergency page
    fireEvent.click(screen.getByRole('button', { name: /Silence the Alarm/i }));
    expect(screen.queryByText(/CITIZEN SOS ALARM TRIGGERED/i)).not.toBeInTheDocument();
    expect(screen.getByText('Priya Patel')).toBeInTheDocument();
    expect(screen.getAllByText(/Alarm Silenced \(Active\)/i).length).toBeGreaterThanOrEqual(1);

    // 3. Click "Mark Handled" on each active SOS card until campus is clear
    while (screen.queryAllByRole('button', { name: /Mark Handled/i }).length > 0) {
      const [nextHandledBtn] = screen.getAllByRole('button', { name: /Mark Handled/i });
      fireEvent.click(nextHandledBtn);
    }

    expect(screen.queryByText('Priya Patel')).not.toBeInTheDocument();
    expect(screen.getByText(/All Quiet on Society Campus/i)).toBeInTheDocument();
  });
});

describe('Member 4 Manage Events <-> Resident Events Sync', () => {
  it('publishes an event via ManageEvents and displays it live on Resident Events page', () => {
    render(
      <MemoryRouter>
        <ManageEvents />
        <Announcements eventsOnly />
      </MemoryRouter>
    );

    // 1. Apply Quick Template in Admin ManageEvents and publish
    fireEvent.click(screen.getByRole('button', { name: /Morning Yoga Camp/i }));
    fireEvent.click(screen.getByRole('button', { name: /Publish event/i }));

    expect(
      screen.getByText(/Event published for your community/i)
    ).toBeInTheDocument();

    // 2. Same event appears immediately in BOTH ManageEvents and Resident Events view
    const matches = screen.getAllByText('Community Sunrise Yoga & Wellness Session');
    expect(matches.length).toBeGreaterThanOrEqual(2);

    // 3. Resident registers on the Citizen Events side -> registration updates Admin counter
    fireEvent.click(screen.getByRole('button', { name: /Register \/ volunteer/i }));
    expect(screen.getByRole('button', { name: /Registered/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /View Attendees \(1\)/i })).toBeInTheDocument();
  });
});
