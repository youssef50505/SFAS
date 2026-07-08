import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap, Observable } from 'rxjs';
import { AuthStore } from '../stores/auth.store';
import { AuthResponse } from '../models/user.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private authStore = inject(AuthStore);
  private baseUrl = environment.apiUrl + '/api/v1/auth';

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/login`, { email, password }).pipe(
      tap(response => {
        const user = {
          id: response.userId,
          name: response.name,
          email: response.email,
          role: response.role,
          avatar: response.avatar
        };
        this.authStore.setAuth(response.token, user);
      })
    );
  }

  updateProfile(data: { name: string; avatar?: string }): Observable<any> {
    return this.http.put(`${environment.apiUrl}/api/v1/users/profile`, data).pipe(
      tap((response: any) => {
        this.authStore.updateUser({
          name: response.name,
          avatar: response.avatar
        });
      })
    );
  }

  logout(): void {
    this.authStore.clearAuth();
  }
}
