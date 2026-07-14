export interface TransferRequest {
    origin: string;
    destination: string;
    amount: number;
    currency: string;
    description: string;
}