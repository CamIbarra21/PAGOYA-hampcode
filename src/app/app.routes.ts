import { Routes } from '@angular/router';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'transfers', pathMatch: 'full'
    },
    {
        path: 'transfers',
        loadChildren: () =>
            import('./features/transfers.routes').then(m => m.TRANSFERS_ROUTES)
    },
    {
        path: '**',
        redirectTo: 'transfers'
    }
];
