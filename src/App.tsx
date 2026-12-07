import React from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';

import { SiteProvider } from './context/SiteContext';
import { AuthProvider } from './context/AuthContext';
import { ShortlistProvider } from './context/ShortlistContext';

import SmoothScroll from './components/SmoothScroll';
import ScrollToTop from './components/ScrollToTop';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import WhatsAppButton from './components/WhatsAppButton';
import SavedDrawer from './components/SavedDrawer';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import OurStoryPage from './pages/OurStoryPage';
import CataloguePage from './pages/CataloguePage';
import RoomPage from './pages/RoomPage';
import RoomFinderPage from './pages/RoomFinderPage';
import ProductDetailPage from './pages/ProductDetailPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import ReviewsPage from './pages/ReviewsPage';
import ContactPage from './pages/ContactPage';
import CustomEnquiryPage from './pages/CustomEnquiryPage';

import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminHomepagePage from './pages/admin/AdminHomepagePage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminInventoryPage from './pages/admin/AdminInventoryPage';
import AdminPricingPage from './pages/admin/AdminPricingPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminProductFormPage from './pages/admin/AdminProductFormPage';
import AdminRoomsPage from './pages/admin/AdminRoomsPage';
import AdminProjectsPage from './pages/admin/AdminProjectsPage';
import AdminProjectFormPage from './pages/admin/AdminProjectFormPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminMediaPage from './pages/admin/AdminMediaPage';
import AdminEnquiriesPage from './pages/admin/AdminEnquiriesPage';
import AdminSocialPage from './pages/admin/AdminSocialPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

function PublicLayout() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <div className="app-shell">
      <Navbar />
      <SmoothScroll>
        <main className={`app-main ${isHome ? 'app-main--flush' : ''}`}>
          <Outlet />
        </main>
        <Footer />
      </SmoothScroll>
      <WhatsAppButton />
      <SavedDrawer />
    </div>
  );
}

export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/our-story" element={<OurStoryPage />} />
          <Route path="/heritage" element={<Navigate to="/our-story" replace />} />
          <Route path="/furniture" element={<CataloguePage />} />
          <Route path="/collection" element={<Navigate to="/furniture" replace />} />
          <Route path="/furniture/:slug" element={<ProductDetailPage />} />
          <Route path="/rooms/:roomSlug" element={<RoomPage />} />
          <Route path="/room-finder" element={<RoomFinderPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/works" element={<Navigate to="/projects" replace />} />
          <Route path="/projects/:slug" element={<ProjectDetailPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/custom-enquiry" element={<CustomEnquiryPage />} />
        </Route>

        <Route path="/admin" element={<AdminLoginPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/homepage" element={<AdminHomepagePage />} />
          <Route path="/admin/categories" element={<AdminCategoriesPage />} />
          <Route path="/admin/inventory" element={<AdminInventoryPage />} />
          <Route path="/admin/pricing" element={<AdminPricingPage />} />
          <Route path="/admin/products" element={<AdminProductsPage />} />
          <Route path="/admin/products/new" element={<AdminProductFormPage />} />
          <Route path="/admin/products/:id" element={<AdminProductFormPage />} />
          <Route path="/admin/rooms" element={<AdminRoomsPage />} />
          <Route path="/admin/projects" element={<AdminProjectsPage />} />
          <Route path="/admin/projects/new" element={<AdminProjectFormPage />} />
          <Route path="/admin/projects/:id" element={<AdminProjectFormPage />} />
          <Route path="/admin/reviews" element={<AdminReviewsPage />} />
          <Route path="/admin/media" element={<AdminMediaPage />} />
          <Route path="/admin/enquiries" element={<AdminEnquiriesPage />} />
          <Route path="/admin/social" element={<AdminSocialPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <SiteProvider>
      <AuthProvider>
        <ShortlistProvider>{children}</ShortlistProvider>
      </AuthProvider>
    </SiteProvider>
  );
}

export default function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProviders>
  );
}
