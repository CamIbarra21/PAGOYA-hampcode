import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Transfer } from '../../../core/services/transfer';
import { AccountResponse } from '../../../core/models/account-response';
import { TransferResponse } from '../../../core/models/transfer-response';
import { differentAccounts } from '../../../shared/validators/different-accounts';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-form',
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatButtonModule
  ],
  templateUrl: './form.html',
  styleUrl: '../../../../styles.css',
  standalone: true
})
export class Form implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private transfersService = inject(Transfer);

  accounts = signal<AccountResponse[]>([]);
  loading = signal(false);
  error = signal<string | null> (null);
  isEditing = false;
  id?: number;
  original?: TransferResponse;

  form = this.fb.group({
    origin: ['', Validators.required],
    destination: ['', Validators.required],
    amount: [0, [Validators.required, Validators.min(0.01)]],
    currency: ['PEN'],
    description: ['', [Validators.required, Validators.minLength(5)]]
  }, { validators: differentAccounts });

  get origin() { return this.form.controls.origin; }

  get destination() { return this.form.controls.description; }

  get amount() { return this.form.controls.amount; }

  get description() { return this.form.controls.description; }

  originValue = toSignal(
    this.form.controls.origin.valueChanges,
    { initialValue: this.form.controls.origin.value }
  );

  amountValue = toSignal(
    this.form.controls.amount.valueChanges,
    { initialValue: this.form.controls.amount.value }
  );

  originAccount = computed(() => {
    return this.accounts().find(a => a.id === this.originValue());
  });

  resultingBalance = computed(() => {
    const account = this.originAccount();
    if (!account) return null;
    return account.balance - (this.amountValue() ?? 0);
  });

  insufficientBalance = computed(() => {
    const account = this.originAccount();
    return !!account && (this.amountValue() ?? 0) > account.balance;
  });

  ngOnInit(): void {
    this.transfersService.getAccounts().subscribe(a => this.accounts.set(a));

    this.id = Number(this.route.snapshot.paramMap.get('id'));
    if (this.id) {
      this.isEditing = true;
      this.transfersService.getById(this.id).subscribe(t => {
        this.original = t;
        this.form.patchValue(t);
      })
    }
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.insufficientBalance()) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    const data = this.form.getRawValue() as TransferResponse;

    if (this.isEditing) {
      this.transfersService.update(this.id!, data, this.original!, this.accounts()).subscribe({
        next: () => this.router.navigate(['/transfers']),
        error: err => { this.error.set(err.message); this.loading.set(false); }
      });
      return;
    }

    const origin = this.originAccount();
    const destination = this.accounts().find(a => a.id === data.destination);

    this.transfersService.transfer(data, origin!, destination!).subscribe({
      next: () => this.router.navigate(['/transfers']),
      error: err => { this.error.set(err.message); this.loading.set(false); }
    });
  }
}
