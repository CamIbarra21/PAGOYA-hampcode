import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { forkJoin, Observable, switchMap } from 'rxjs';
import { TransferResponse } from '../models/transfer-response';
import { TransferRequest } from '../models/transfer-request';
import { AccountResponse } from '../models/account-response';

const API_URL = environment.apiUrl;

@Injectable({
  providedIn: 'root',
})
export class Transfer {
  private http = inject(HttpClient);

  getAll(filters?: { dateFrom?: string, dateTo?: string }): Observable<TransferResponse[]> {
    let params = new HttpParams();
    if (filters?.dateFrom) params = params.set('date_gte', filters.dateFrom);
    if (filters?.dateTo) params = params.set('date_lte', filters.dateTo + 'TT23:59:59');
    return this.http.get<TransferResponse[]>(`${API_URL}/transfers`, {params})
  }

  getById(id: number): Observable<TransferResponse> {
    return this.http.get<TransferResponse>(`${API_URL}/transfers/${id}`);
  }

  create(transfer: TransferRequest): Observable<TransferResponse> {
    const newTransfer = {
      ...transfer,
      date: new Date().toISOString()
    };

    return this.http.post<TransferResponse>(`${API_URL}/transfers`, newTransfer);
  }

  transfer(dataTransfer: TransferRequest, origin: AccountResponse, destination: AccountResponse): 
  Observable<AccountResponse[]> {
    return this.create(dataTransfer).pipe(
      switchMap(() => forkJoin([
        this.updateAccountBalance(origin.id, origin.balance - dataTransfer.amount),
        this.updateAccountBalance(destination.id, destination.balance + dataTransfer.amount)
      ]))
    );
  }

  updateAccountBalance(id: string, balance: number): Observable<AccountResponse> {
    return this.http.patch<AccountResponse>(`${API_URL}/accounts/${id}`, {balance})
  }

  update(id: number, dataTransfer: TransferRequest, original: TransferResponse, accounts: AccountResponse[]):
  Observable<AccountResponse[]> {
    //Es un diccionario de key atring y value number
    const deltas: { [accountId: string] : number } = {};
    //Actualiza los valores del diccioanrio, sin sobreescribir el número, sino agregando
    const addDelta = (accountId: string, value: number) => {
      deltas[accountId] = (deltas[accountId] ?? 0) + value;
    };

    addDelta(original.origin, original.amount);
    addDelta(original.destination, -original.amount);
    addDelta(dataTransfer.origin, -dataTransfer.amount);
    addDelta(dataTransfer.destination, dataTransfer.amount);

    const balanceUpdates = Object.keys(deltas).map(accountId => {
      //El "!" indica que nunca será undefined
      const account = accounts.find(a => a.id === accountId)!;
      return this.updateAccountBalance(accountId, account.balance + deltas[accountId]);
    })

    return this.http.patch<TransferResponse>(`${API_URL}/transfers/${id}`, dataTransfer).pipe(
      switchMap(() => forkJoin(balanceUpdates))
    );
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${API_URL}/transfers/${id}`);
  }

  getAccounts(): Observable<AccountResponse[]> {
    return this.http.get<AccountResponse[]>(`${API_URL}/accounts`);
  }
}