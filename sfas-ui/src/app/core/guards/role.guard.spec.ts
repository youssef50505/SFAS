import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { roleGuard } from './role.guard';
import { AuthStore } from '../stores/auth.store';
import { Role } from '../models/role.enum';

const routeFor = (roles: Role[]) => ({ data: { roles } }) as any;

describe('roleGuard', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: Router, useValue: { createUrlTree: (commands: string[]) => ({ commands }) } }],
    });
  });

  it('sends an unauthenticated visitor to /login', () => {
    const result = TestBed.runInInjectionContext(() => roleGuard(routeFor([Role.ADMIN]), {} as any));
    expect(result).toEqual({ commands: ['/login'] });
  });

  it('allows a user whose role is listed on the route', () => {
    TestBed.inject(AuthStore).setAuth('t', { id: 'u1', name: 'A', email: 'a@b.c', role: Role.ADMIN });
    const result = TestBed.runInInjectionContext(() => roleGuard(routeFor([Role.ADMIN]), {} as any));
    expect(result).toBe(true);
  });

  it('sends a finance officer away from an admin-only route to the finance dashboard', () => {
    TestBed.inject(AuthStore).setAuth('t', { id: 'u2', name: 'F', email: 'f@b.c', role: Role.FINANCE_OFFICER });
    const result = TestBed.runInInjectionContext(() => roleGuard(routeFor([Role.ADMIN]), {} as any));
    expect(result).toEqual({ commands: ['/finance/dashboard'] });
  });

  it('sends an admin away from a finance-only route to the admin dashboard', () => {
    TestBed.inject(AuthStore).setAuth('t', { id: 'u1', name: 'A', email: 'a@b.c', role: Role.ADMIN });
    const result = TestBed.runInInjectionContext(() => roleGuard(routeFor([Role.FINANCE_OFFICER]), {} as any));
    expect(result).toEqual({ commands: ['/admin/dashboard'] });
  });
});
