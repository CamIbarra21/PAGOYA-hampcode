import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { TransferResponse } from '../../../core/models/transfer-response';

@Component({
  selector: 'app-dialog-delete',
  imports: [MatDialogModule, MatButtonModule],
  templateUrl: './dialog-delete.html',
  styleUrl: '../../../../styles.css',
})
export class DialogDelete {
  data = inject<TransferResponse>(MAT_DIALOG_DATA);
}
