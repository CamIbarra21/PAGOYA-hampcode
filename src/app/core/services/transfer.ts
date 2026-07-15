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

  /*
  1. Comparaciones numéricas y de fechas
  field_gte → mayor o igual que.
  field_lte → menor o igual que.
  field_ne → distinto de.
  field_gt → mayor que.
  field_lt → menor que.
  *GET /transfers?amount_gte=500
  *GET /transfers?date_lte=2026-07-15
  
  2. Búsqueda por texto
  q → búsqueda global en todos los campos.
  field_like → búsqueda parcial (substring).
  *GET /transfers?q=Rent
  *GET /transfers?description_like=payment
  
  3. Igualdad exacta
  field=value → filtra por coincidencia exacta.
  *GET /accounts?bank=BCP
  *GET /transfers?currency=PEN
  
  4. Ordenamiento
  _sort → campo por el que ordenar.
  _order → asc o desc.
  *GET /transfers?_sort=amount&_order=desc
  
  Ejemplo:
  getAll(filters?: { 
    dateFrom?: string, 
    dateTo?: string, 
    minAmount?: number, 
    description?: string 
  }): Observable<TransferResponse[]> {
    let params = new HttpParams();
    if (filters?.dateFrom) params = params.set('date_gte', filters.dateFrom);
    if (filters?.dateTo) params = params.set('date_lte', filters.dateTo + 'T23:59:59');
    if (filters?.minAmount) params = params.set('amount_gte', filters.minAmount.toString());
    if (filters?.description) params = params.set('description_like', filters.description);
  
    return this.http.get<TransferResponse[]>(`${API_URL}/transfers`, { params });
  }
  */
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
