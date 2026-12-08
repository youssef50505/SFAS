import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthStore } from '../stores/auth.store';
import { Role } from '../models/role.enum';

describe('authGuard', () => {
  let loginTree: UrlTree;

  beforeEach(() => {
    localStorage.clear();
    loginTree = { toString: () => '/login' } as unknown as UrlTree;
    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: { createUrlTree: (commands: string[]) => ({ commands }) } }],
    });
  });

  it('redirects to /login when there is no token', () => {
    const result = TestBed.runInInjectionContext(() => authGuard({} as any, {} as any));
    expect(result).toEqual({ commands: ['/login'] });
  });

  it('allows the route when a token is present', () => {
    TestBed.inject(AuthStore).setAuth('token', { id: 'u1', name: 'A', email: 'a@b.c', role: Role.ADMIN });
    const result = TestBed.runInInjectionContext(() => authGuard({} as any, {} as any));
    expect(result).toBe(true);
  });

  it('redirects again after the session is cleared', () => {
    const store = TestBed.inject(AuthStore);
    store.setAuth('token', { id: 'u1', name: 'A', email: 'a@b.c', role: Role.ADMIN });
    store.clearAuth();
    const result = TestBed.runInInjectionContext(() => authGuard({} as any, {} as any));
    expect(result).toEqual({ commands: ['/login'] });
  });
});
