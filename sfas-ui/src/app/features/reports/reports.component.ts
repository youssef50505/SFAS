import {
  Component,
  inject,
  OnInit,
  signal,
  DestroyRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe, CurrencyPipe, NgClass } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Report } from '../../core/models/report.model';
import { AuthStore } from '../../core/stores/auth.store';
import { ReportType } from '../../core/models/status.enum';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { GsapFadeDirective } from '../../shared/directives/gsap-fade.directive';
import { ReportStore } from './store/report.store';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [DatePipe, NgClass, ReactiveFormsModule, PageHeaderComponent, GsapFadeDirective],
  templateUrl: './reports.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './reports.component.css',
})
export class ReportsComponent implements OnInit {
  store = inject(ReportStore);
  private fb = inject(FormBuilder);
  authStore = inject(AuthStore);

  showAddModal = signal(false);
  showViewModal = signal(false);
  selectedReport = signal<Report | null>(null);
  private destroyRef = inject(DestroyRef);

  reportForm = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    description: ['', [Validators.required, Validators.minLength(10)]],
    date: [new Date().toISOString().slice(0, 16), [Validators.required]],
    typeOfReport: [ReportType.IN_APP as string, [Validators.required]],
    recipientEmail: ['', [Validators.email]],
    parentReportId: [''],
  });

  ngOnInit() {
    this.store.loadReports().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();

    this.reportForm
      .get('typeOfReport')
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((type) => {
        const emailControl = this.reportForm.get('recipientEmail');
        if (type === 'EMAIL') {
          emailControl?.setValidators([Validators.required, Validators.email]);
        } else {
          emailControl?.setValidators([Validators.email]);
          emailControl?.setValue('');
        }
        emailControl?.updateValueAndValidity();
      });
  }

  openAddModal() {
    this.reportForm.reset({
      date: new Date().toISOString().slice(0, 16),
      typeOfReport: ReportType.IN_APP as string,
    });
    this.showAddModal.set(true);
  }

  closeAddModal() {
    this.showAddModal.set(false);
  }

  viewReport(report: Report) {
    this.selectedReport.set(report);
    this.showViewModal.set(true);
  }

  closeViewModal() {
    this.showViewModal.set(false);
    this.selectedReport.set(null);
  }

  hideReport(id: string) {
    this.store.hideReport(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  replyReport(report: Report) {
    this.reportForm.reset({
      title: `Re: ${report.title}`,
      date: new Date().toISOString().slice(0, 16),
      typeOfReport: ReportType.IN_APP as string,
      parentReportId: report.id,
    });
    this.showAddModal.set(true);
  }

  submitReport() {
    if (this.reportForm.invalid) {
      this.reportForm.markAllAsTouched();
      return;
    }

    const reportData = this.reportForm.value as Partial<Report>;

    this.store
      .createReport(reportData)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.store.loadReports().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
          this.closeAddModal();
        },
      });
  }

  // Getters for form validation
  get f() {
    return this.reportForm.controls;
  }
}
