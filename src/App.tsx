import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { useNotificationSocket } from '@/hooks/useNotificationSocket';
import { useDispatch, useSelector } from 'react-redux';
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useMatches } from 'react-router-dom';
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

function TitleLayout() {
  const matches = useMatches();

  useEffect(() => {
    const matchedTitle = [...matches]
      .reverse()
      .map((match) => (match.handle as { title?: string } | undefined)?.title)
      .find((title): title is string => Boolean(title));

    document.title = matchedTitle ? `${matchedTitle} | Vùng an toàn` : 'Vùng an toàn';
  }, [matches]);

  return <Outlet />;
}

const router = createBrowserRouter([
  {
    element: <TitleLayout />,
    children: [
      {
        path: '/',
        element: <MapLayout />,
        children: [
          { index: true, handle: { title: 'Bản đồ cứu hộ' }, element: withSuspense(<MapPage />) },
          { path: 'map', handle: { title: 'Bản đồ cứu hộ' }, element: withSuspense(<MapPage />) },
        ],
      },
      {
        path: '/login',
        handle: { title: 'Đăng nhập' },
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
          { index: true, handle: { title: 'Tổng quan' }, element: withSuspense(<Dashboard />) },
          {
            path: 'users',
            handle: { title: 'Quản lý người dùng' },
            element: (
              <ProtectedRoute allowedRoles={['ADMIN']}>
                {withSuspense(<Users />)}
              </ProtectedRoute>
            ),
          },
          { path: 'reports', handle: { title: 'Yêu cầu cứu hộ SOS' }, element: withSuspense(<Reports />) },
          { path: 'sos-requests', handle: { title: 'Yêu cầu cứu hộ SOS' }, element: withSuspense(<Reports />) },
          { path: 'strategic-points', handle: { title: 'Điểm chiến lược' }, element: withSuspense(<StrategicPoints />) },
          { path: 'warehouses', handle: { title: 'Quản lý kho cứu trợ' }, element: withSuspense(<Warehouses />) },
          {
            path: 'items',
            handle: { title: 'Danh mục vật tư' },
            element: (
              <ProtectedRoute allowedRoles={['ADMIN']}>
                {withSuspense(<Items />)}
              </ProtectedRoute>
            ),
          },
          { path: 'rescue-teams', handle: { title: 'Quản lý đội cứu hộ' }, element: withSuspense(<RescueTeams />) },
          {
            path: 'campaigns',
            handle: { title: 'Quản lý chiến dịch' },
            element: (
              <ProtectedRoute allowedRoles={['ADMIN']}>
                {withSuspense(<Campaigns />)}
              </ProtectedRoute>
            ),
          },
          {
            path: 'zones',
            handle: { title: 'Quản lý khu vực' },
            element: (
              <ProtectedRoute allowedRoles={['ADMIN']}>
                {withSuspense(<ZoneManagement />)}
              </ProtectedRoute>
            ),
          },
          {
            path: 'social-feeds',
            handle: { title: 'Tin mạng xã hội' },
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
    ],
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
