import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { DatePipe } from '@angular/common';
import { NotificationService } from '../../core/services/notification.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { GsapFadeDirective } from '../../shared/directives/gsap-fade.directive';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { Notification } from '../../core/models/notification.model';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [PageHeaderComponent, GsapFadeDirective, EmptyStateComponent, DatePipe],
  templateUrl: './notifications.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './notifications.component.css',
})
export class NotificationsComponent {
  notificationService = inject(NotificationService);
  private router = inject(Router);

  getRecentAlerts() {
    return this.notificationService.notifications();
  }

  clearAll() {
    this.notificationService.clearNotifications();
  }

  dismiss(id: string) {
    this.notificationService.dismissNotification(id);
  }

  review(alert: Notification) {
    if (alert.type === 'BILL') {
      this.router.navigate(['/bills']);
    } else if (alert.type === 'FUND') {
      this.router.navigate(['/funds']);
    } else if (alert.type === 'REPORT') {
      this.router.navigate(['/reports']);
    }
  }
}
