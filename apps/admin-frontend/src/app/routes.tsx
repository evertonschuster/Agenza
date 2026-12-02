import { createBrowserRouter, Navigate } from 'react-router';
import { LoginPage, AuthCallbackPage } from '@/features/auth';
import type { PageCrumbHandle } from '@/widgets/page-header';
import { AppRouteError } from './AppRouteError';
import { RouteHydrateFallback } from './RouteHydrateFallback';

function crumb(label: string, options: Omit<PageCrumbHandle, 'crumb'> = {}): PageCrumbHandle {
  return { crumb: label, ...options };
}

export const router = createBrowserRouter([
  {
    errorElement: <AppRouteError />,
    HydrateFallback: RouteHydrateFallback,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/callback', element: <AuthCallbackPage /> },
      {
        handle: crumb('Início', { hideInTrail: true }),
        lazy: () =>
          import('./shell/ProtectedAppShell').then((m) => ({ Component: m.ProtectedAppShell })),
        children: [
          {
            index: true,
            lazy: () => import('./pages/Home').then((m) => ({ Component: m.Home })),
          },
          {
            path: 'agenda',
            handle: crumb('Agenda'),
            lazy: () => import('./pages/Schedule').then((m) => ({ Component: m.Schedule })),
          },
          {
            path: 'pessoas',
            handle: crumb('Pessoas'),
            children: [
              {
                lazy: () =>
                  import('@/features/clients').then((m) => ({ Component: m.ClientListPage })),
                children: [
                  { index: true, element: null },
                  {
                    path: ':id/excluir',
                    lazy: () =>
                      import('@/features/clients').then((m) => ({
                        Component: m.ClientDeletePage,
                      })),
                  },
                ],
              },
              {
                path: 'nova',
                handle: crumb('Nova pessoa'),
                lazy: () =>
                  import('@/features/clients').then((m) => ({ Component: m.ClientFormPage })),
              },
              {
                path: ':id/editar',
                handle: crumb('Editar pessoa'),
                lazy: () =>
                  import('@/features/clients').then((m) => ({ Component: m.ClientFormPage })),
              },
              {
                path: ':id',
                handle: crumb('Detalhes da pessoa'),
                lazy: () =>
                  import('./pages/ClientDetails').then((m) => ({ Component: m.ClientDetails })),
              },
            ],
          },
          {
            path: 'conversas',
            handle: crumb('Conversas'),
            lazy: () =>
              import('./pages/Conversations').then((m) => ({ Component: m.Conversations })),
          },
          {
            path: 'servicos',
            handle: crumb('Serviços'),
            children: [
              {
                lazy: () =>
                  import('@/features/services').then((m) => ({ Component: m.ServiceListPage })),
                children: [
                  { index: true, element: null },
                  {
                    path: ':id/excluir',
                    lazy: () =>
                      import('@/features/services').then((m) => ({
                        Component: m.ServiceDeletePage,
                      })),
                  },
                ],
              },
              {
                path: 'novo',
                handle: crumb('Novo serviço'),
                lazy: () =>
                  import('@/features/services').then((m) => ({ Component: m.ServiceFormPage })),
              },
              {
                path: ':id/editar',
                handle: crumb('Editar serviço'),
                lazy: () =>
                  import('@/features/services').then((m) => ({ Component: m.ServiceFormPage })),
              },
            ],
          },
          {
            path: 'categorias',
            handle: crumb('Categorias'),
            lazy: () =>
              import('@/features/categories').then((m) => ({ Component: m.CategoryListPage })),
            children: [
              {
                path: 'nova',
                lazy: () =>
                  import('@/features/categories').then((m) => ({ Component: m.CategoryFormPage })),
              },
              {
                path: ':id/editar',
                lazy: () =>
                  import('@/features/categories').then((m) => ({ Component: m.CategoryFormPage })),
              },
              {
                path: ':id/excluir',
                lazy: () =>
                  import('@/features/categories').then((m) => ({
                    Component: m.CategoryDeletePage,
                  })),
              },
            ],
          },
          {
            path: 'etiquetas',
            handle: crumb('Etiquetas'),
            lazy: () => import('@/features/tags').then((m) => ({ Component: m.TagListPage })),
            children: [
              {
                path: 'nova',
                lazy: () => import('@/features/tags').then((m) => ({ Component: m.TagFormPage })),
              },
              {
                path: ':id/editar',
                lazy: () => import('@/features/tags').then((m) => ({ Component: m.TagFormPage })),
              },
              {
                path: ':id/excluir',
                lazy: () => import('@/features/tags').then((m) => ({ Component: m.TagDeletePage })),
              },
            ],
          },
          {
            path: 'ajustes',
            handle: crumb('Ajustes'),
            lazy: () => import('./pages/Settings').then((m) => ({ Component: m.Settings })),
          },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
]);
