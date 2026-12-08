import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { useNotificationSocket } from '@/hooks/useNotificationSocket';
import { useDispatch, useSelector } from 'react-redux';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import MapLayout from '@/layouts/MapLayout';
import AdminLayout from '@/layouts/AdminLayout';

import { login, finishAuthInitialization } from '@/store/authSlice';
import type { AppDispatch, RootState } from '@/store/store';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { refreshToken } from './services/auth';

const MapPage = lazy(() => import('@/pages/public/MapPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const Dashboard = lazy(() => import('@/pages/admin/Dashboard'));
const Users = lazy(() => import('@/pages/admin/Users'));
const Reports = lazy(() => import('@/pages/admin/Reports'));
const StrategicPoints = lazy(() => import('@/pages/admin/StrategicPoints'));
const ZoneManagement = lazy(() => import('@/pages/admin/ZoneManagement'));
const SocialFeeds = lazy(() => import('@/pages/admin/SocialFeeds'));
const RescueTeams = lazy(() => import('@/pages/admin/RescueTeams'));
const Campaigns = lazy(() => import('@/pages/admin/Campaigns'));
const Items = lazy(() => import('@/pages/admin/Items'));
const Warehouses = lazy(() => import('@/pages/admin/Warehouses'));

function withSuspense(element: ReactNode) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[240px] w-full items-center justify-center text-sm text-slate-500">
          Đang tải trang...
        </div>
      }
    >
      {element}
    </Suspense>
  );
}

function AuthBootstrap() {
  const dispatch = useDispatch<AppDispatch>();
  const { isInitialized } = useSelector(
    (state: RootState) => state.auth,
  );

  useEffect(() => {
    if (isInitialized) {
      return;
    }

    let isMounted = true;

    const hydrateSession = async () => {
      try {
        const response = await refreshToken();

        if (!isMounted) return;

        if (!response?.accessToken) return;

        dispatch(
          login({
            accessToken: response.accessToken,
            user: response.userInfoResponse ?? null,
          }),
        );
      } catch {
        // Chỉ chuyển hướng sau khi đã kiểm tra xong phiên đăng nhập.
      } finally {
        if (isMounted) dispatch(finishAuthInitialization());
      }
    };

    void hydrateSession();

    return () => {
      isMounted = false;
    };
  }, [isInitialized, dispatch]);

  return null;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <MapLayout />,
    children: [
      { index: true, element: withSuspense(<MapPage />) },
      { path: 'map', element: withSuspense(<MapPage />) },
    ],
  },
  {
    path: '/login',
    element: withSuspense(<LoginPage />),
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'COORDINATOR']}>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: withSuspense(<Dashboard />) },
      {
        path: 'users',
        element: (
          <ProtectedRoute allowedRoles={['ADMIN']}>
            {withSuspense(<Users />)}
          </ProtectedRoute>
        ),
      },
      { path: 'reports', element: withSuspense(<Reports />) },
      { path: 'sos-requests', element: withSuspense(<Reports />) },
      { path: 'strategic-points', element: withSuspense(<StrategicPoints />) },
      { path: 'warehouses', element: withSuspense(<Warehouses />) },
      {
        path: 'items',
        element: (
          <ProtectedRoute allowedRoles={['ADMIN']}>
            {withSuspense(<Items />)}
          </ProtectedRoute>
        ),
      },
      { path: 'rescue-teams', element: withSuspense(<RescueTeams />) },
      {
        path: 'campaigns',
        element: (
          <ProtectedRoute allowedRoles={['ADMIN']}>
            {withSuspense(<Campaigns />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'zones',
        element: (
          <ProtectedRoute allowedRoles={['ADMIN']}>
            {withSuspense(<ZoneManagement />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'social-feeds',
        element: (
          <ProtectedRoute allowedRoles={['ADMIN']}>
            {withSuspense(<SocialFeeds />)}
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);

export default function App() {
  useNotificationSocket();
  return (
    <>
      <AuthBootstrap />
      <RouterProvider router={router} />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: { borderRadius: '10px', background: '#334155', color: '#fff' },
        }}
      />
    </>
  );
}
