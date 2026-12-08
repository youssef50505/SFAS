import { TestBed } from '@angular/core/testing';
import { HttpRequest, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthStore } from '../stores/auth.store';
import { Role } from '../models/role.enum';

describe('authInterceptor', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('leaves the request untouched when there is no token', () => {
    const request = new HttpRequest('GET', '/api/v1/vendors');
    let seen: HttpRequest<unknown> | undefined;
    TestBed.runInInjectionContext(() =>
      authInterceptor(request, (req) => {
        seen = req as HttpRequest<unknown>;
        return of(new HttpResponse({ status: 200 }));
      }).subscribe()
    );
    expect(seen?.headers.has('Authorization')).toBe(false);
  });

  it('adds the bearer token to outgoing requests', () => {
    TestBed.inject(AuthStore).setAuth('jwt-abc', { id: 'u1', name: 'A', email: 'a@b.c', role: Role.ADMIN });
    const request = new HttpRequest('GET', '/api/v1/vendors');
    let seen: HttpRequest<unknown> | undefined;
    TestBed.runInInjectionContext(() =>
      authInterceptor(request, (req) => {
        seen = req as HttpRequest<unknown>;
        return of(new HttpResponse({ status: 200 }));
      }).subscribe()
    );
    expect(seen?.headers.get('Authorization')).toBe('Bearer jwt-abc');
  });
});
