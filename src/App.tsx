import React, { useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ProjectProvider } from './context/ProjectContext';
import { MotionProvider } from './context/MotionContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell, AppRoute } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { MyProjectsPage } from './pages/MyProjectsPage';
import { WebsiteCreatorPage } from './pages/WebsiteCreatorPage';
import { DevelopmentStudioPage } from './pages/DevelopmentStudioPage';
import { SettingsPage } from './pages/SettingsPage';
import { AuthPages } from './pages/AuthPages';
import { LegalPages } from './pages/LegalPages';
import { PreviewFramePage } from './pages/PreviewFramePage';

const PATH_TO_ROUTE: Record<string, AppRoute> = {
  '/': 'home',
  '/projects': 'projects',
  '/creator': 'creator',
  '/studio': 'studio',
  '/settings': 'settings',
  '/login': 'login',
  '/signup': 'signup',
  '/forgot-password': 'forgot-password',
  '/reset-password': 'reset-password',
  '/privacy-policy': 'privacy-policy',
  '/terms': 'terms',
  '/cookie-policy': 'cookie-policy'
};

const ROUTE_TO_PATH: Record<AppRoute, string> = {
  home: '/',
  projects: '/projects',
  creator: '/creator',
  studio: '/studio',
  settings: '/settings',
  login: '/login',
  signup: '/signup',
  'forgot-password': '/forgot-password',
  'reset-password': '/reset-password',
  'privacy-policy': '/privacy-policy',
  terms: '/terms',
  'cookie-policy': '/cookie-policy'
};

function resolveInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  return PATH_TO_ROUTE[window.location.pathname] || 'home';
}

function BuildexRouter() {
  const [route, setRoute] = useState<AppRoute>(resolveInitialRoute);
  const [creatorMode, setCreatorMode] = useState<'describe' | 'import' | 'analyze'>('describe');
  const [creatorFreshKey, setCreatorFreshKey] = useState(0);
  const [creatorFresh, setCreatorFresh] = useState(false);

  useEffect(() => {
    const onPop = () => setRoute(resolveInitialRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (nextRoute: AppRoute, opts?: { creatorMode?: 'describe' | 'import' | 'analyze' }) => {
    if (opts?.creatorMode) {
      setCreatorMode(opts.creatorMode);
      setCreatorFresh(true);
      setCreatorFreshKey(k => k + 1);
    } else if (nextRoute === 'creator') {
      setCreatorFresh(false);
    }
    setRoute(nextRoute);
    const targetPath = ROUTE_TO_PATH[nextRoute] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  if (route === 'login' || route === 'signup' || route === 'forgot-password' || route === 'reset-password') {
    return <AuthPages mode={route} onNavigate={navigate} />;
  }

  return (
    <AppShell activeRoute={route} onNavigate={navigate}>
      {route === 'home' && <HomePage onNavigate={navigate} />}
      {route === 'projects' && <MyProjectsPage onNavigate={navigate} />}
      {route === 'creator' && (
        <WebsiteCreatorPage
          key={creatorFreshKey}
          initialMode={creatorMode}
          freshStart={creatorFresh}
          onNavigate={navigate}
        />
      )}
      {route === 'studio' && <DevelopmentStudioPage onNavigate={navigate} />}
      {route === 'settings' && <SettingsPage onNavigate={navigate} />}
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
