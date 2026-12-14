import { describe, it, expect, beforeEach } from 'vitest';
import {
  getUsers,
  registerUser,
  addUser,
  approveUser,
  deleteUser,
  authenticateUser,
} from './mockUsers.js';
import { getSocietyMaintenanceRecords } from './mockFinance.js';

beforeEach(() => {
  localStorage.clear();
});

describe('Member 4 Authority Directory & Multi-Society Logic (mockUsers)', () => {
  it('enforces multi-society admin isolation for Gandhi Colony and Shayam Nagar', () => {
    const gcUsers = getUsers('GC-101');
    const snUsers = getUsers('SN-202');

    const gcHead = gcUsers.find((u) => u.email === 'goyalvansh63708@gmail.com');
    const snHead = snUsers.find((u) => u.email === 'ekjyot@gmail.com');

    expect(gcHead).toBeDefined();
    expect(gcHead.name).toBe('Vansh Goyal');
    expect(gcHead.role).toBe('authority');
    expect(gcUsers.every((u) => u.societyCode === 'GC-101')).toBe(true);

    expect(snHead).toBeDefined();
    expect(snHead.name).toBe('Ekjyot Kaur');
    expect(snHead.role).toBe('authority');
    expect(snUsers.every((u) => u.societyCode === 'SN-202')).toBe(true);
  });

  it('places self-registered users into Pending Approval and blocks login until approved', () => {
    const signupResult = registerUser({
      name: 'Meera Nair',
      email: 'meera.nair@sociosphere.io',
      password: 'Meera@2026',
      age: 29,
      society: 'Gandhi Colony',
      societyCode: 'GC-101',
      blockNumber: 'Block B',
      houseOrFlatNo: 'Flat 205',
      role: 'citizen',
    });

    expect(signupResult.success).toBe(true);
    expect(signupResult.user.status).toBe('Pending Approval');

    const blockedLogin = authenticateUser('meera.nair@sociosphere.io', 'Meera@2026');
    expect(blockedLogin.success).toBe(false);
    expect(blockedLogin.isPending).toBe(true);
  });

  it('approves a pending user and enables immediate authentication', () => {
    const { user } = registerUser({
      name: 'Suresh Iyer',
      email: 'suresh.iyer@sociosphere.io',
      password: 'Suresh@40',
      age: 40,
      society: 'Gandhi Colony',
      societyCode: 'GC-101',
      blockNumber: 'Block C',
      houseOrFlatNo: 'Flat 404',
      role: 'authority',
      type: 'member',
    });

    const approved = approveUser(user.id);
    expect(approved.success).toBe(true);
    expect(approved.user.status).toBe('Verified');
    expect(approved.user.badges).toContain('Committee Member');

    const loginResult = authenticateUser('suresh.iyer@sociosphere.io', 'Suresh@40');
    expect(loginResult.success).toBe(true);
    expect(loginResult.user.name).toBe('Suresh Iyer');
  });

  it('directly verifies users added by Admin via addUser and auto-enrolls them in Maintenance Ledger', () => {
    const result = addUser({
      name: 'Ramesh Chandra',
      email: 'ramesh.chandra@sociosphere.io',
      phone: '+91 9876543219',
      age: 35,
      society: 'Gandhi Colony',
      societyCode: 'GC-101',
      occupation: 'Doctor',
      blockNumber: 'Block B',
      houseOrFlatNo: 'Flat 509',
      type: 'resident',
      role: 'citizen',
    });

    expect(result.success).toBe(true);
    expect(result.user.status).toBe('Verified');
    expect(result.user.badges).toContain('Verified Resident');
    expect(result.user.password).toBe('Ramesh@35#');

    // Immediately eligible to log in without pending approval
    const loginResult = authenticateUser('ramesh.chandra@sociosphere.io', 'Ramesh@35#');
    expect(loginResult.success).toBe(true);

    // Auto-enrolled in Maintenance Finance records
    const feeRecords = getSocietyMaintenanceRecords('GC-101', 'Gandhi Colony');
    const enrolled = feeRecords.find((r) => r.userId === result.user.id);
    expect(enrolled).toBeDefined();
    expect(enrolled.name).toBe('Ramesh Chandra');
    expect(enrolled.status).toBe('Pending');
  });

  it('rejects duplicate email registration gracefully', () => {
    const duplicate = addUser({
      name: 'Duplicate Test',
      email: 'goyalvansh63708@gmail.com',
      age: 28,
      society: 'Gandhi Colony',
      societyCode: 'GC-101',
      blockNumber: 'Block A',
      houseOrFlatNo: 'Flat 101',
    });

    expect(duplicate.success).toBe(false);
    expect(duplicate.error).toMatch(/already exists/i);
  });

  it('deletes a user from the society database via deleteUser', () => {
    const { user } = addUser({
      name: 'Temp Resident',
      email: 'temp.res@sociosphere.io',
      age: 30,
      society: 'Gandhi Colony',
      societyCode: 'GC-101',
      blockNumber: 'Block D',
      houseOrFlatNo: 'Flat 102',
    });

    expect(getUsers('GC-101').some((u) => u.id === user.id)).toBe(true);
    deleteUser(user.id);
    expect(getUsers('GC-101').some((u) => u.id === user.id)).toBe(false);
  });
});
