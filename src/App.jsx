import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { AnimatePresence, motion } from 'framer-motion';
import { BrowserRouter as Router, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { ThemeProvider } from '@/lib/theme';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { Navigate } from 'react-router-dom';
import ProtectedRoute from '@/components/ProtectedRoute';
import Home from '@/pages/Home';
import Stream from '@/pages/Stream';
import Tv from '@/pages/Tv';
import Files from '@/pages/Files';
import StreamWatch from '@/pages/StreamWatch';
import Plex from '@/pages/Plex';
import PlexWatch from '@/pages/PlexWatch';
import PlexBrowse from '@/pages/PlexBrowse';
import PlexTitle from '@/pages/PlexTitle';
import PlexDownloads from '@/pages/PlexDownloads';
import PlexLibrary from '@/pages/PlexLibrary';
import PlexOtts from '@/pages/PlexOtts';
import PlexOtt from '@/pages/PlexOtt';
import Castle from '@/pages/Castle';
import CastleBrowse from '@/pages/CastleBrowse';
import CastleWatch from '@/pages/CastleWatch';
import Cinema from '@/pages/Cinema';
import CinemaWatch from '@/pages/CinemaWatch';
import Cine from '@/pages/Cine';
import Blog from '@/pages/Blog';
import BlogPost from '@/pages/BlogPost';
import UnlockPage from '@/pages/UnlockPage';
import TgWatch from '@/pages/TgWatch';
import TeraBox from '@/pages/TeraBox';
import Admin from '@/pages/Admin';
import Help from '@/pages/Help';
import Account from '@/pages/Account';
import Earn from '@/pages/Earn';
import Analytics from '@/pages/Analytics';
import AdSettings from '@/pages/AdSettings';
import AppChrome from '@/components/layout/AppChrome';
import PageBack from '@/components/layout/PageBack';
import GlobalAds from '@/components/ads/GlobalAds';
import VisitorPing from '@/components/VisitorPing';
import GoogleTracking from '@/components/GoogleTracking';

import AdBlockGuard from '@/components/AdBlockGuard';
import DevToolsGuard from '@/components/DevToolsGuard';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Mfa from '@/pages/Mfa';
import AdminSetup from '@/pages/AdminSetup';
import AdminConsole from '@/pages/AdminConsole';
import RebuildPrompt from '@/pages/RebuildPrompt';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  const location = useLocation();
  const navigationType = useNavigationType();
  // Back jaate waqt slide ulta hota hai
  const slideBack = navigationType === 'POP';

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, x: slideBack ? -28 : 28 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: slideBack ? 28 : -28 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      >
    <Routes location={location}>
      <Route path="/" element={<Home />} />
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:slug" element={<BlogPost />} />
      <Route path="/stream" element={<Stream />} />
      <Route path="/tv" element={<Tv />} />
      <Route path="/files" element={<Files />} />
      <Route path="/stream/:type/:id" element={<StreamWatch />} />
      <Route path="/plex" element={<Plex />} />
      <Route path="/plex/movies" element={<PlexBrowse kind="movie" />} />
      <Route path="/plex/series" element={<PlexBrowse kind="tv" />} />
      <Route path="/plex/anime" element={<PlexBrowse kind="anime" />} />
      <Route path="/plex/library" element={<PlexLibrary />} />
      <Route path="/plex/otts" element={<PlexOtts />} />
      <Route path="/plex/ott/:id" element={<PlexOtt />} />
      <Route path="/plex/watch/:type/:id" element={<PlexWatch />} />
      <Route path="/plex/download/:type/:id" element={<PlexDownloads />} />
      <Route path="/plex/:type/:id" element={<PlexTitle />} />
      <Route path="/castle" element={<Castle />} />
      <Route path="/castle/movies" element={<CastleBrowse kind="movie" />} />
      <Route path="/castle/series" element={<CastleBrowse kind="tv" />} />
      <Route path="/castle/anime" element={<CastleBrowse kind="anime" />} />
      <Route path="/castle/watch/:type/:id" element={<CastleWatch />} />
      <Route path="/cine" element={<Cine />} />
      <Route path="/cinema" element={<Cinema />} />
      <Route path="/cinema/watch/:type/:id" element={<CinemaWatch />} />
      <Route path="/unlock" element={<UnlockPage />} />
      <Route path="/watch" element={<TgWatch />} />
      <Route path="/terabox" element={<TeraBox />} />
      <Route path="/earn" element={<Earn />} />
      <Route path="/account" element={<Account />} />
      <Route path="/help" element={<Help />} />
      <Route path="/rebuild-prompt" element={<RebuildPrompt />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/admin" element={<Admin />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/ad-settings" element={<AdSettings />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/setup" element={<AdminSetup />} />
      <Route path="/admin-console" element={<AdminConsole />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/mfa" element={<Mfa />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
      </motion.div>
    </AnimatePresence>
  );
};


function App() {

  return (
    <ThemeProvider>
      <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <VisitorPing />
          <GoogleTracking />
          <AdBlockGuard />
          <DevToolsGuard />
          <AppChrome />
          <div className="pb-[76px] pt-[var(--safe-top)] sm:pb-0 sm:pt-[calc(4rem+env(safe-area-inset-top))]">
            <GlobalAds placement="global_top" />
            <PageBack />
            <AuthenticatedApp />
            <GlobalAds placement="global_bottom" />
          </div>
        </Router>
        <Toaster />
      </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App