export interface TransfersReport {
    totalAmount: number,
    averageAmount: number,
    transferPerOrigin: number[],
    allOriginsAccounts: string[]
}