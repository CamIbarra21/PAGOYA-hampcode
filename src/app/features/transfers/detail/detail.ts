import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Transfer } from '../../../core/services/transfer';
import { TransferResponse } from '../../../core/models/transfer-response';

@Component({
  selector: 'app-detail',
  imports: [
    CommonModule, RouterLink, MatCardModule,
    MatButtonModule, MatChipsModule, MatProgressBarModule
  ],
  templateUrl: './detail.html',
  styleUrl: '../../../../styles.css',
  standalone: true
})
export class Detail implements OnInit {
  private route = inject(ActivatedRoute);
  private transferService = inject(Transfer);

  transfer = signal<TransferResponse | null>(null);
  loading = signal(true);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.transferService.getById(id).subscribe(t => {
      this.transfer.set(t);
      this.loading.set(false);
    })
  }
}
