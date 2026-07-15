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
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { TransfersReport } from '../../../core/models/transfers-report';
import { MatListModule } from '@angular/material/list';
import { MatDividerModule } from '@angular/material/divider';

@Component({
  selector: 'app-list',
  imports: [
    CommonModule, RouterLink, FormsModule,
    MatButtonModule, MatTableModule, MatProgressBarModule,
    MatFormFieldModule, MatInputModule, MatDatepickerModule, MatSelectModule,
    MatCheckboxModule, //Ordernar
    MatListModule, MatDividerModule //Listar reporte
  ],
  templateUrl: './list.html',
  styleUrl: '../../../../styles.css',
})
export class List implements OnInit {
  private transfersService = inject(Transfer);
  private dialog = inject(MatDialog);

  transfers = signal<TransferResponse[]>([]);
  accounts = signal<AccountResponse[]>([]);
  allAccounts = signal<AccountResponse[]>([]);
  transferReport = signal<TransfersReport | null>(null);
  banks = signal<string[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  dateFrom: Date | null = null;
  dateTo: Date | null = null;
  bankFilter: string | null = null;

  columns = ['id', 'origin', 'destination', 'amount', 'date', 'actions'];

  private toIsoDate(date: Date | null): string | undefined {
    return date ? date.toISOString().substring(0, 10) : undefined;
  }

  hideOrderByAmount = signal(false);
  hideOrderByDate = signal(false);

  onOrderByAmount() {
    this.hideOrderByAmount.update(value => !value);
    this.load(); 
  }

  onOrderByDate() {
    this.hideOrderByDate.update(value => !value);
    this.load();
  }

  ngOnInit(): void {
    this.load();
    this.loadAccounts();
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.transfersService.getAll({
      dateFrom: this.toIsoDate(this.dateFrom),
      dateTo: this.toIsoDate(this.dateTo)
    }).subscribe({
      next: data => {
        this.transfers.set(data);
        this.generateReport();
        this.loading.set(false);
        if (this.hideOrderByDate()) {
          this.sortByDate();
        }
        if (this.hideOrderByAmount()) {
          this.sortByAmount();
        }

      },
      error: err => {this.error.set(err.message); this.loading.set(false);}
    });
  }

  sortByDate() {
    this.transfers.update(list =>
      [...list].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    );
  }

  sortByAmount() {
    this.transfers.update(list =>
      [...list].sort((a, b) => a.amount - b.amount)
    );
  }

  private applyAccountFilter() {
    const selectedBank = this.bankFilter?.trim();
    this.accounts.set(
      !selectedBank
        ? this.allAccounts()
        : this.allAccounts().filter(a => a.bank === selectedBank)
    );
  }

  loadAccounts() {
    this.transfersService.getAccounts().subscribe({
      next: data => {
        this.allAccounts.set(data);
        this.banks.set([...new Set(data.map(a => a.bank).filter(Boolean))].sort());
        this.applyAccountFilter();
      },
      error: err => {
        this.error.set(err.message);
      }
    });
  }

  onBankChange() {
    this.applyAccountFilter();
  }

  applyFilters() {
    this.load();
    this.loadAccounts();
  }

  clearFilters() {
    this.dateFrom = null;
    this.dateTo = null;
    this.load();
    this.bankFilter = null;
    this.hideOrderByAmount.set(false);
    this.hideOrderByDate.set(false);
    this.applyAccountFilter();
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

  generateReport() {
    const transfers = this.transfers();
    const totalAmount = transfers.reduce((sum, t) => sum + t.amount, 0);
    const averageAmount = totalAmount / transfers.length;
    const originAccounts = [...new Set(transfers.map(t => t.origin))].sort();
    let countAccounts: number[] = [];

    for (let index = 0; index < originAccounts.length; index++) {
      const o = originAccounts[index];
      const count = transfers.filter(t => t.origin === o).reduce((count) => count + 1, 0);
      countAccounts.push(count);
    }
    
    this.transferReport.set(
      {
        totalAmount: totalAmount,
        averageAmount: averageAmount,
        transferPerOrigin: countAccounts,
        allOriginsAccounts: originAccounts
      }
    )
  }
}
