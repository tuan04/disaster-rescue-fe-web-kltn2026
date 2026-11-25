import { useEffect } from 'react';
import { useNotificationSocket } from '@/hooks/useNotificationSocket';
import { useDispatch, useSelector } from 'react-redux';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import LandingLayout from '@/layouts/LandingLayout';
import MapLayout from '@/layouts/MapLayout';
import AdminLayout from '@/layouts/AdminLayout';

import Home from '@/pages/public/Home';
import About from '@/pages/public/About';
import MapPage from '@/pages/public/MapPage';
import Dashboard from '@/pages/admin/Dashboard';
import Users from '@/pages/admin/Users';
import Reports from '@/pages/admin/Reports';
import StrategicPoints from '@/pages/admin/StrategicPoints';
import ZoneManagement from '@/pages/admin/ZoneManagement';
import SocialFeeds from '@/pages/admin/SocialFeeds';
import RescueTeams from '@/pages/admin/RescueTeams';
import Campaigns from '@/pages/admin/Campaigns';
import Items from '@/pages/admin/Items';
import Warehouses from '@/pages/admin/Warehouses';
import { login, finishAuthInitialization } from '@/store/authSlice';
import type { AppDispatch, RootState } from '@/store/store';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { refreshToken } from './services/auth';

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
    element: <LandingLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'about', element: <About /> },
    ],
  },
  {
    path: '/map',
    element: <MapLayout />,
    children: [{ index: true, element: <MapPage /> }],
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN', 'COORDINATOR']}>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'users', element: <Users /> },
      { path: 'reports', element: <Reports /> },
      { path: 'sos-requests', element: <Reports /> },
      { path: 'strategic-points', element: <StrategicPoints /> },
      { path: 'warehouses', element: <Warehouses /> },
      { path: 'items', element: <Items /> },
      { path: 'rescue-teams', element: <RescueTeams /> },
      { path: 'campaigns', element: <Campaigns /> },
      { path: 'zones', element: <ZoneManagement /> },
      { path: 'social-feeds', element: <SocialFeeds /> },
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
