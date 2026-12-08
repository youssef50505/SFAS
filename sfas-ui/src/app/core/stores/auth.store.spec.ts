import { TestBed } from '@angular/core/testing';
import { AuthStore } from './auth.store';
import { Role } from '../models/role.enum';
import { User } from '../models/user.model';

const adminUser: User = { id: 'u1', name: 'Admin', email: 'admin@school.com', role: Role.ADMIN };
const financeUser: User = { id: 'u2', name: 'Finance', email: 'finance@company.com', role: Role.FINANCE_OFFICER };

describe('AuthStore', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('starts signed out when localStorage is empty', () => {
    const store = TestBed.inject(AuthStore);
    expect(store.currentUser()).toBeNull();
    expect(store.currentToken()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.isAdmin()).toBe(false);
  });

  it('stores the token and user in state and in localStorage on setAuth', () => {
    const store = TestBed.inject(AuthStore);
    store.setAuth('jwt-123', adminUser);

    expect(store.isAuthenticated()).toBe(true);
    expect(store.currentUser()).toEqual(adminUser);
    expect(store.isAdmin()).toBe(true);
    expect(store.isFinanceOfficer()).toBe(false);
    expect(localStorage.getItem('jwt_token')).toBe('jwt-123');
    expect(JSON.parse(localStorage.getItem('user_data')!)).toEqual(adminUser);
  });

  it('exposes the finance officer role', () => {
    const store = TestBed.inject(AuthStore);
    store.setAuth('jwt-456', financeUser);
    expect(store.isFinanceOfficer()).toBe(true);
    expect(store.isAdmin()).toBe(false);
  });

  it('restores a previous session from localStorage on construction', () => {
    localStorage.setItem('jwt_token', 'persisted-token');
    localStorage.setItem('user_data', JSON.stringify(financeUser));

    const store = TestBed.inject(AuthStore);

    expect(store.currentToken()).toBe('persisted-token');
    expect(store.currentUser()?.email).toBe('finance@company.com');
    expect(store.isAuthenticated()).toBe(true);
  });

  it('ignores a token that has no user payload', () => {
    localStorage.setItem('jwt_token', 'orphan-token');
    const store = TestBed.inject(AuthStore);
    expect(store.isAuthenticated()).toBe(false);
    expect(store.currentUser()).toBeNull();
  });

  it('clears state and localStorage on clearAuth', () => {
    const store = TestBed.inject(AuthStore);
    store.setAuth('jwt-789', adminUser);
    store.clearAuth();

    expect(store.isAuthenticated()).toBe(false);
    expect(store.currentUser()).toBeNull();
    expect(localStorage.getItem('jwt_token')).toBeNull();
    expect(localStorage.getItem('user_data')).toBeNull();
  });

  it('merges a partial update into the current user', () => {
    const store = TestBed.inject(AuthStore);
    store.setAuth('jwt-abc', adminUser);
    store.updateUser({ name: 'Renamed Admin' });

    expect(store.currentUser()?.name).toBe('Renamed Admin');
    expect(store.currentUser()?.email).toBe('admin@school.com');
    expect(JSON.parse(localStorage.getItem('user_data')!).name).toBe('Renamed Admin');
  });

  it('does nothing on updateUser while signed out', () => {
    const store = TestBed.inject(AuthStore);
    store.updateUser({ name: 'Ghost' });
    expect(store.currentUser()).toBeNull();
  });
});
