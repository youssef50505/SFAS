import {
  Component,
  inject,
  signal,
  ViewChild,
  ElementRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthStore } from '../../core/stores/auth.store';
import { NotificationService } from '../../core/services/notification.service';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { LayoutService } from '../../core/services/layout.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterModule, FormsModule],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  protected readonly authStore = inject(AuthStore);
  protected readonly notificationService = inject(NotificationService);
  protected readonly themeService = inject(ThemeService);
  protected readonly layoutService = inject(LayoutService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  isDropdownOpen = signal(false);
  isEditNameModalOpen = signal(false);
  newName = signal('');

  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  toggleDropdown(): void {
    this.isDropdownOpen.update((v) => !v);
  }

  openEditNameModal(): void {
    this.newName.set(this.authStore.currentUser()?.name || '');
    this.isEditNameModalOpen.set(true);
    this.isDropdownOpen.set(false);
  }

  closeEditNameModal(): void {
    this.isEditNameModalOpen.set(false);
  }

  saveName(): void {
    const updatedName = this.newName().trim();
    if (!updatedName) return;

    this.authService.updateProfile({ name: updatedName }).subscribe({
      next: () => {
        this.closeEditNameModal();
      },
      error: (err) => console.error('Failed to update name', err),
    });
  }

  triggerAvatarUpload(): void {
    // Click FIRST before closing dropdown — input must be in DOM when click fires
    this.fileInput.nativeElement.click();
    this.isDropdownOpen.set(false);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_SIZE = 150;
          let width = img.width;
          let height = img.height;

          // Maintain aspect ratio while resizing
          if (width > height) {
            if (width > MAX_SIZE) {
              height *= MAX_SIZE / width;
              width = MAX_SIZE;
            }
          } else {
            if (height > MAX_SIZE) {
              width *= MAX_SIZE / height;
              height = MAX_SIZE;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          // Compress to JPEG with 80% quality
          const base64String = canvas.toDataURL('image/jpeg', 0.8);

          const currentName = this.authStore.currentUser()?.name || 'User';
          this.authService.updateProfile({ name: currentName, avatar: base64String }).subscribe({
            next: () => {
              input.value = ''; // Reset file input
            },
            error: (err) => console.error('Failed to update avatar', err),
          });
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  toggleTheme(): void {
    this.themeService.toggle();
  }

  navigateToNotifications(): void {
    this.router.navigate(['/notifications']);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
