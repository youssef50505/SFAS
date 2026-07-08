import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, timer, switchMap, catchError, of, EMPTY } from 'rxjs';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../stores/auth.store';
import { Notification } from '../models/notification.model';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private http = inject(HttpClient);
  private authStore = inject(AuthStore);
  private baseUrl = environment.apiUrl + '/api/v1/notifications';

  private notificationsSignal = signal<Notification[]>([]);
  public readonly notifications = computed(() => this.notificationsSignal());
  public readonly unreadCount = computed(() => this.notificationsSignal().length);

  constructor() {
    toObservable(this.authStore.isAuthenticated)
      .pipe(
        switchMap(isAuth => 
          isAuth 
            ? timer(0, 30000).pipe(switchMap(() => this.fetchNotifications()))
            : EMPTY
        ),
        takeUntilDestroyed()
      )
      .subscribe();
  }

  fetchNotifications(): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.baseUrl).pipe(
      tap(data => this.notificationsSignal.set(data)),
      catchError(() => of([]))
    );
  }

  dismissNotification(id: string): void {
    this.http.delete(`${this.baseUrl}/${id}`).subscribe(() => {
      this.notificationsSignal.update(alerts => alerts.filter(a => a.id !== id));
    });
  }

  clearNotifications(): void {
    this.http.delete(this.baseUrl).subscribe(() => {
      this.notificationsSignal.set([]);
    });
  }
}
