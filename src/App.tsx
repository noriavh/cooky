import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Navigate, Outlet, RouterProvider, ScrollRestoration, createBrowserRouter } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import { LastPlace } from '@/domain/LastPlace';
import Auth from '@/pages/Auth';
import NotFound from '@/pages/NotFound';
import OAuthConsent from '@/pages/OAuthConsent';
import Products from '@/pages/Products';
import RecipeDetail from '@/pages/RecipeDetail';
import Recipes from '@/pages/Recipes';
import ResetPassword from '@/pages/ResetPassword';
import Shopping from '@/pages/Shopping';
import Week from '@/pages/Week';

const Aisles = lazy(() => import('@/pages/Aisles'));
const FoodJournal = lazy(() => import('@/pages/FoodJournal'));
const JournalHistory = lazy(() => import('@/pages/JournalHistory'));
const JournalProductDetail = lazy(() => import('@/pages/JournalProductDetail'));
const JournalProducts = lazy(() => import('@/pages/JournalProducts'));
const Profile = lazy(() => import('@/pages/Profile'));
const RecipeForm = lazy(() => import('@/pages/RecipeForm'));
const RecipePhoto = lazy(() => import('@/pages/RecipePhoto'));

const queryClient = new QueryClient();

const Root = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
      <Toaster />
      <ScrollRestoration getKey={(location) => location.pathname} />
    </AuthProvider>
  </QueryClientProvider>
);

const Resumption = () => <Navigate to={new LastPlace(localStorage, new Date()).Path()} replace />;

const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: '/auth', element: <Auth /> },
      { path: '/reset-password', element: <ResetPassword /> },
      { path: '/oauth/consent', element: <OAuthConsent /> },
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Resumption /> },
          { path: 'recipes', element: <Recipes /> },
          { path: 'recipes/new', element: <RecipeForm /> },
          { path: 'recipes/:id', element: <RecipeDetail /> },
          { path: 'recipes/:id/edit', element: <RecipeForm /> },
          { path: 'recipes/:id/photo', element: <RecipePhoto /> },
          { path: 'week', element: <Week /> },
          { path: 'shopping', element: <Shopping /> },
          { path: 'products', element: <Products /> },
          { path: 'journal', element: <FoodJournal /> },
          { path: 'journal/history', element: <JournalHistory /> },
          { path: 'journal/history/:productId', element: <JournalProductDetail /> },
          { path: 'journal/products', element: <JournalProducts /> },
          { path: 'journal/products/:productId', element: <JournalProductDetail /> },
          { path: 'aisles', element: <Aisles /> },
          { path: 'profile', element: <Profile /> },
          { path: 'meal-planning', element: <Navigate to="/week" replace /> },
          { path: 'shopping/products', element: <Navigate to="/products" replace /> },
          { path: 'aisle-orders', element: <Navigate to="/aisles" replace /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

const App = () => <RouterProvider router={router} />;

export default App;
