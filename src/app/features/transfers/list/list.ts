import { Component, inject, OnInit, signal } from '@angular/core';
import { Transfer } from '../../../core/services/transfer';
import { MatDialog } from '@angular/material/dialog';
import { TransferResponse } from '../../../core/models/transfer-response';
import { AccountResponse } from '../../../core/models/account-response';
import { DialogDelete } from '../dialog-delete/dialog-delete';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatButton, MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';

@Component({
  selector: 'app-list',
  imports: [
    CommonModule, RouterLink, FormsModule,
    MatButtonModule, MatTableModule, MatProgressBarModule,
    MatFormFieldModule, MatInputModule, MatDatepickerModule
  ],
  templateUrl: './list.html',
  styleUrl: '../../../../styles.css',
})
export class List implements OnInit {
  private transfersService = inject(Transfer);
  private dialog = inject(MatDialog);

  transfers = signal<TransferResponse[]>([]);
  accounts = signal<AccountResponse[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  dateFrom: Date | null = null;
  dateTo: Date | null = null;

  columns = ['id', 'origin', 'destination', 'amount', 'date', 'actions'];

  private toIsoDate(date: Date | null): string | undefined {
    return date ? date.toISOString().substring(0, 10) : undefined;
  }

  ngOnInit(): void {
    this.load();
    this.transfersService.getAccounts().subscribe(a => this.accounts.set(a));
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.transfersService.getAll({
      dateFrom: this.toIsoDate(this.dateFrom),
      dateTo: this.toIsoDate(this.dateTo)
    }).subscribe({
      next: data => {this.transfers.set(data); this.loading.set(false);},
      error: err => {this.error.set(err.message); this.loading.set(false);}
    });
    
    
  }

  applyFilters() {
    this.load();
  }

  clearFilters() {
    this.dateFrom = null;
    this.dateTo = null;
    this.load();
  }

  confirmDelete(t: TransferResponse) {
    const ref = this.dialog.open(DialogDelete, {data: t});
    ref.afterClosed().subscribe(
      confirmed => {
        if(confirmed && t.id) {
          this.transfersService.remove(t.id).subscribe(() => {
            this.transfers.update(list => list.filter(x => x.id !== t.id));
          })
        }
      }
    )
  }
}
