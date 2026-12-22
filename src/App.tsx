import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProjectProvider } from './context/ProjectContext';
import { MotionProvider } from './context/MotionContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell, AppRoute } from './components/layout/AppShell';
import { LandingPage } from './pages/LandingPage';
import { HomePage } from './pages/HomePage';
import { MyProjectsPage } from './pages/MyProjectsPage';
import { WebsiteCreatorPage } from './pages/WebsiteCreatorPage';
import { SettingsPage } from './pages/SettingsPage';
import { AuthPages } from './pages/AuthPages';
import { LegalPages } from './pages/LegalPages';
import { PreviewFramePage } from './pages/PreviewFramePage';

const PATH_TO_ROUTE: Record<string, AppRoute> = {
  '/': 'landing',
  '/dashboard': 'home',
  '/projects': 'projects',
  '/creator': 'creator',
  '/studio': 'creator',
  '/settings': 'settings',
  '/profile': 'profile',
  '/login': 'login',
  '/signup': 'signup',
  '/forgot-password': 'forgot-password',
  '/reset-password': 'reset-password',
  '/verify-email': 'verify-email',
  '/privacy-policy': 'privacy-policy',
  '/terms': 'terms',
  '/cookie-policy': 'cookie-policy'
};

const ROUTE_TO_PATH: Record<AppRoute, string> = {
  landing: '/',
  home: '/dashboard',
  projects: '/projects',
  creator: '/creator',
  settings: '/settings',
  profile: '/profile',
  login: '/login',
  signup: '/signup',
  'forgot-password': '/forgot-password',
  'reset-password': '/reset-password',
  'verify-email': '/verify-email',
  'privacy-policy': '/privacy-policy',
  terms: '/terms',
  'cookie-policy': '/cookie-policy'
};

const PROTECTED_ROUTES = new Set<AppRoute>(['home', 'projects', 'creator', 'settings', 'profile']);

function resolveInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return 'landing';
  return PATH_TO_ROUTE[window.location.pathname] || 'landing';
}

function BuildexRouter() {
  const { user, loading: authLoading } = useAuth();
  const [route, setRoute] = useState<AppRoute>(resolveInitialRoute);
  const [pendingRoute, setPendingRoute] = useState<AppRoute | null>(null);
  const [creatorMode, setCreatorMode] = useState<'describe' | 'import' | 'analyze'>('describe');
  const [creatorFreshKey, setCreatorFreshKey] = useState(0);
  const [creatorFresh, setCreatorFresh] = useState(true);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

  useEffect(() => {
    const onPop = () => setRoute(resolveInitialRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (
    nextRoute: AppRoute,
    opts?: { creatorMode?: 'describe' | 'import' | 'analyze'; editProjectId?: string | null; signedOut?: boolean }
  ) => {
    if (opts?.signedOut) {
      setPendingRoute(null);
      setEditingProjectId(null);
      setCreatorFresh(true);
      setRoute('landing');
      if (window.location.pathname !== '/') {
        window.history.replaceState({}, '', '/');
      }
      return;
    }

    if (opts?.editProjectId) {
      // Explicit "Continue Editing" / "Edit Website" flow ONLY
      setEditingProjectId(opts.editProjectId);
      setCreatorFresh(false);
      setCreatorFreshKey((k) => k + 1);
    } else if (opts?.creatorMode || nextRoute === 'creator') {
      // Opening Website Creator for a new website MUST always start clean
      // regardless of which project is currently selected in the Workspace dropdown!
      setCreatorMode(opts?.creatorMode || 'describe');
      setEditingProjectId(null);
      setCreatorFresh(true);
      setCreatorFreshKey((k) => k + 1);
    }

    // Enforce frontend route protection alongside backend requireAuthenticatedUser
    if (!user && !authLoading && PROTECTED_ROUTES.has(nextRoute)) {
      setPendingRoute(nextRoute);
      setRoute('login');
      if (window.location.pathname !== '/login') {
        window.history.pushState({}, '', '/login');
      }
      return;
    }

    const effectiveRoute: AppRoute = nextRoute === 'landing' && user ? 'home' : nextRoute;
    setRoute(effectiveRoute);
    const targetPath = ROUTE_TO_PATH[effectiveRoute] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  // Redirect unauthenticated users away from protected routes once auth check completes
  useEffect(() => {
    if (authLoading) return;
    if (!user && PROTECTED_ROUTES.has(route)) {
      setPendingRoute(route);
      setRoute('login');
      if (window.location.pathname !== '/login') {
        window.history.replaceState({}, '', '/login');
      }
    } else if (user && route === 'landing') {
      setRoute('home');
      if (window.location.pathname === '/') {
        window.history.replaceState({}, '', '/dashboard');
      }
    }
  }, [authLoading, user, route]);

  const handleAuthSuccess = () => {
    const dest = pendingRoute && PROTECTED_ROUTES.has(pendingRoute) ? pendingRoute : 'home';
    setPendingRoute(null);
    setRoute(dest);
    const targetPath = ROUTE_TO_PATH[dest] || '/dashboard';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  // Wait cleanly while checking session on protected routes
  if (authLoading && PROTECTED_ROUTES.has(route)) {
    return (
      <div className="min-h-screen buildex-ambient-bg flex items-center justify-center p-6">
        <div className="text-xs font-semibold text-[#657087] animate-pulse">
          Loading BUILDEX workspace...
        </div>
      </div>
    );
  }

  // Public Auth Pages
  if (
    route === 'login' ||
    route === 'signup' ||
    route === 'forgot-password' ||
    route === 'reset-password' ||
    route === 'verify-email'
  ) {
    return <AuthPages mode={route} onNavigate={navigate} onAuthSuccess={handleAuthSuccess} />;
  }

  // Public Landing Page
  if (route === 'landing' && !user) {
    return <LandingPage onNavigate={navigate} />;
  }

  // Public Legal Pages (without forcing sidebar when unauthenticated)
  if ((route === 'privacy-policy' || route === 'terms' || route === 'cookie-policy') && !user) {
    return (
      <div className="min-h-screen buildex-ambient-bg">
        <LegalPages page={route} onNavigate={(next) => navigate(next === 'home' ? 'landing' : next)} />
      </div>
    );
  }

  // Authenticated Dashboard & Studio Shell
  return (
    <AppShell activeRoute={route} onNavigate={navigate}>
      {route === 'home' && <HomePage onNavigate={navigate} />}
      {route === 'projects' && <MyProjectsPage onNavigate={navigate} />}
      {route === 'creator' && (
        <WebsiteCreatorPage
          key={creatorFreshKey}
          initialMode={creatorMode}
          freshStart={creatorFresh}
          editingProjectId={editingProjectId}
          onNavigate={navigate}
        />
      )}
      {route === 'settings' && <SettingsPage section="settings" onNavigate={navigate} />}
      {route === 'profile' && <SettingsPage section="profile" onNavigate={navigate} />}
      {(route === 'privacy-policy' || route === 'terms' || route === 'cookie-policy') && (
        <LegalPages page={route} onNavigate={navigate} />
      )}
    </AppShell>
  );
}

export function App() {
  if (typeof window !== 'undefined' && window.location.pathname === '/preview-frame') {
    return <PreviewFramePage />;
  }

  return (
    <AuthProvider>
      <ProjectProvider>
        <MotionProvider>
          <ToastProvider>
            <BuildexRouter />
          </ToastProvider>
        </MotionProvider>
      </ProjectProvider>
    </AuthProvider>
  );
}

export default App;
