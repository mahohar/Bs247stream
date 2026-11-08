import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import { Navigate } from 'react-router-dom';
import ProtectedRoute from '@/components/ProtectedRoute';
import Home from '@/pages/Home';
import Stream from '@/pages/Stream';
import Files from '@/pages/Files';
import StreamWatch from '@/pages/StreamWatch';
import Plex from '@/pages/Plex';
import PlexWatch from '@/pages/PlexWatch';
import PlexBrowse from '@/pages/PlexBrowse';
import PlexAnime from '@/pages/PlexAnime';
import PlexAnimeDetail from '@/pages/PlexAnimeDetail';
import PlexDownloads from '@/pages/PlexDownloads';
import Plex4K from '@/pages/Plex4K';
import PlexRelease from '@/pages/PlexRelease';
import PlexDrama from '@/pages/PlexDrama';
import PlexDramaDetail from '@/pages/PlexDramaDetail';
import PlexLive from '@/pages/PlexLive';
import PlexMidnight from '@/pages/PlexMidnight';
import PlexHentai from '@/pages/PlexHentai';
import PlexHentaiDetail from '@/pages/PlexHentaiDetail';
import PlexLibrary from '@/pages/PlexLibrary';
import Blog from '@/pages/Blog';
import BlogPost from '@/pages/BlogPost';
import UnlockPage from '@/pages/UnlockPage';
import TgWatch from '@/pages/TgWatch';
import TeraBox from '@/pages/TeraBox';
import TeraBoxData from '@/pages/TeraBoxData';
import Admin from '@/pages/Admin';
import Help from '@/pages/Help';
import ReferralDashboard from '@/pages/ReferralDashboard';
import ReferralActivity from '@/pages/ReferralActivity';
import Analytics from '@/pages/Analytics';
import AdSettings from '@/pages/AdSettings';
import VisitorPing from '@/components/VisitorPing';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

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
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:slug" element={<BlogPost />} />
      <Route path="/stream" element={<Stream />} />
      <Route path="/files" element={<Files />} />
      <Route path="/stream/:type/:id" element={<StreamWatch />} />
      <Route path="/plex" element={<Plex />} />
      <Route path="/plex/movies" element={<PlexBrowse kind="movie" />} />
      <Route path="/plex/series" element={<PlexBrowse kind="series" />} />
      <Route path="/plex/anime" element={<PlexAnime />} />
      <Route path="/plex/anime/:id" element={<PlexAnimeDetail />} />
      <Route path="/plex/4k" element={<Plex4K />} />
      <Route path="/plex/release" element={<PlexRelease />} />
      <Route path="/plex/drama" element={<PlexDrama />} />
      <Route path="/plex/drama/:id" element={<PlexDramaDetail />} />
      <Route path="/plex/live" element={<PlexLive />} />
      <Route path="/plex/midnight" element={<PlexMidnight />} />
      <Route path="/plex/hentaicity" element={<PlexHentai />} />
      <Route path="/plex/hc/:folder/:vid" element={<PlexHentaiDetail />} />
      <Route path="/plex/downloads" element={<PlexDownloads />} />
      <Route path="/plex/library" element={<PlexLibrary />} />
      <Route path="/plex/:id" element={<PlexWatch />} />
      <Route path="/unlock" element={<UnlockPage />} />
      <Route path="/watch" element={<TgWatch />} />
      <Route path="/terabox" element={<TeraBox />} />
      <Route path="/terabox-data" element={<TeraBoxData />} />
      <Route path="/help" element={<Help />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/admin" element={<Admin />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/ad-settings" element={<AdSettings />} />
        <Route path="/referral-dashboard" element={<ReferralDashboard />} />
        <Route path="/referral-activity" element={<ReferralActivity />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <VisitorPing />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App