import { Component, inject, signal, OnInit, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, CurrencyPipe, NgClass } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Bill } from '../../core/models/bill.model';
import { Item } from '../../core/models/item.model';
import { AuthStore } from '../../core/stores/auth.store';
import { DocumentStatus } from '../../core/models/status.enum';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { GsapFadeDirective } from '../../shared/directives/gsap-fade.directive';
import { ToastService } from '../../shared/components/toast/toast.service';
import { ConfirmationService } from '../../shared/components/confirmation-modal/confirmation.service';
import { ReviewModalComponent, ReviewModalConfig } from '../../shared/components/review-modal/review-modal.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { BillStore } from './store/bill.store';

interface PreviewImage {
  file: File;
  url: string;
  name: string;
}

@Component({
  selector: 'app-bills',
  standalone: true,
  imports: [DatePipe, CurrencyPipe, NgClass, ReactiveFormsModule, PageHeaderComponent, GsapFadeDirective, ReviewModalComponent, EmptyStateComponent],
  templateUrl: './bills.component.html',
  styleUrl: './bills.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BillsComponent implements OnInit {
  images: PreviewImage[] = [];
  isDragOver = false;

  store = inject(BillStore);
  private fb = inject(FormBuilder);
  private confirmationService = inject(ConfirmationService);
  authStore = inject(AuthStore);
  showAddModal = signal(false);
  selectedItems = signal<Item[]>([]);
  selectedItemId = '';
  itemSelectionError = signal(false);
  DocumentStatus = DocumentStatus;
  private destroyRef = inject(DestroyRef);

  billForm = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    vendorId: ['', [Validators.required]],
    amount: [null as number | null, [Validators.required, Validators.min(0.01)]],

    description: [''],
    date: [new Date(new Date().getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 16), [Validators.required]],
    // imagePath: ['']
  });

  ngOnInit() {
    this.store.loadBills().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    if (this.authStore.isAdmin()) {
      this.store.loadVendors().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
      this.store.loadItems().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }
  }

  addItemToSelection() {
    const itemId = this.selectedItemId;
    if (!itemId) return;

    const item = this.store.items().find(i => i.id === itemId);
    if (!item) return;

    if (this.selectedItems().some(i => i.id === itemId)) {
      this.selectedItemId = '';
      return;
    }

    this.selectedItems.set([...this.selectedItems(), item]);
    this.selectedItemId = '';
    this.itemSelectionError.set(false);
  }

  removeSelectedItem(itemId: string) {
    this.selectedItems.set(this.selectedItems().filter(item => item.id !== itemId));
  }

  clearSelectedItems() {
    this.selectedItems.set([]);
    this.selectedItemId = '';
  }

  onFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input || !input.files) return;

    const files = Array.from(input.files);
    files.forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      this.images.push({ file, url, name: file.name });
    });

    // allow selecting the same file again
    input.value = '';
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragOver = false;
    if (!event.dataTransfer) return;
    const files = Array.from(event.dataTransfer.files || []);
    files.forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const url = URL.createObjectURL(file);
      this.images.push({ file, url, name: file.name });
    });
  }

  removeImage(index: number) {
    const img = this.images[index];
    if (img) {
      URL.revokeObjectURL(img.url);
      this.images.splice(index, 1);
    }
  }

  ngOnDestroy(): void {
    this.images.forEach((img) => URL.revokeObjectURL(img.url));
  }

  openAddModal() {
    this.billForm.reset({
      date: new Date(new Date().getTime() - (new Date().getTimezoneOffset() * 60000)).toISOString().slice(0, 16),
      // imagePath: ''
    });
    this.clearSelectedItems();
    this.itemSelectionError.set(false);

    this.images.forEach((img) => URL.revokeObjectURL(img.url));
    this.images = [];

    this.showAddModal.set(true);
  }

  closeAddModal() {
    this.showAddModal.set(false);
  }



  async submitBill() {
    if (this.billForm.invalid) {
      this.billForm.markAllAsTouched();
      return;
    }

    if (this.selectedItems().length === 0) {
      this.itemSelectionError.set(true);
      return;
    }

    const billData = { ...this.billForm.value } as any;
    billData.itemId = this.selectedItems()[0]?.id;

    if (this.images.length > 0) {
      try {
        const base64Images = await Promise.all(this.images.map(img => this.fileToBase64(img.file)));
        billData.imageBase64 = JSON.stringify(base64Images);
        billData.imagePath = this.images.map(img => img.name).join(', ');
      } catch (error) {
        console.error('Error converting images', error);
      }
    }

    this.store.createBill(billData)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.store.loadBills().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
          this.clearSelectedItems();
          this.closeAddModal();
        }
      });
  }

  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  }

  selectedBillForReview = signal<Bill | null>(null);

  getReviewConfig(): ReviewModalConfig | null {
    const bill = this.selectedBillForReview();
    if (!bill) return null;

    let parsedImages: string[] | undefined;
    if (bill.imageBase64) {
      try {
        parsedImages = JSON.parse(bill.imageBase64);
      } catch (e) {
        parsedImages = undefined;
      }
    }

    return {
      type: 'bill',
      id: bill.id.substring(0, 8).toUpperCase(),
      submittedDate: bill.date,
      title: bill.title,
      grossAmount: bill.amount,
      details: [
        { label: 'VENDOR', value: bill.vendor.name },
        { label: 'ITEM', value: bill.item.name }
      ],
      description: bill.description,
      documentName: bill.imagePath,
      images: parsedImages,
      status: bill.status,
      comments: bill.reviewComments,
      isReadOnly: bill.status !== DocumentStatus.PENDING || !this.authStore.isFinanceOfficer()
    };
  }

  openReviewModal(bill: Bill) {
    this.selectedBillForReview.set(bill);
  }

  closeReviewModal() {
    this.selectedBillForReview.set(null);
  }

  handleReviewAction(comments: string, status: DocumentStatus) {
    const bill = this.selectedBillForReview();
    if (!bill) return;

    const actionText = status === DocumentStatus.APPROVED ? 'approve' : (status === DocumentStatus.REJECTED ? 'reject' : 'mark pending');

    this.confirmationService.confirm({
      title: `${status === DocumentStatus.APPROVED ? 'Approve' : (status === DocumentStatus.REJECTED ? 'Reject' : 'Pending')} Bill`,
      message: `Are you sure you want to ${actionText} the bill "${bill.title}" for EGP ${bill.amount}?`,
      confirmText: `Yes, ${actionText}`,
      cancelText: 'Cancel',
      isDanger: status === 'REJECTED'
    }).then(confirmed => {
      if (confirmed) {
        this.store.updateBillStatus(bill.id, status, comments)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: () => {
              this.store.loadBills().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
              this.closeReviewModal();
            }
          });
      }
    });
  }

  // Getters for template
  get f() { return this.billForm.controls; }
}
