import { Routes } from "@angular/router";

export const TRANSFERS_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () => import('./transfers/list/list').then(m => m.List)
    },
    {
        path: 'new',
        loadComponent: () => import('./transfers/form/form').then(m => m.Form)
    },
    {
        path: ':id',
        loadComponent: () => import('./transfers/detail/detail').then(m => m.Detail)
    },
    {
        path: ':id/edit',
        loadComponent: () => import('./transfers/form/form').then(m => m.Form)
    }
]