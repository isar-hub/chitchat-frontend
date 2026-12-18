import { type ReactNode, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Onboarding from './pages/Onboarding';
import Chat from './pages/Chat';
import FriendChat from './pages/FriendChat';
import MatchHistoryChat from './pages/MatchHistoryChat';
import HomeDesktop from './pages/HomeDesktop';
import LegalPage from './pages/LegalPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/ui/ToastContainer';
import { useAuthStore } from './store/authStore';
import { useFriendStore } from './store/friendStore';
import { useMatchHistoryStore } from './store/matchHistoryStore';

// ── Loading splash shown while Firebase resolves the auth state ───────────────
function LoadingScreen() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <p className="text-text-secondary text-sm">Loading...</p>
      </div>
    </div>
  );
}

// ── RequireAuth: blocks unauthenticated access to protected routes ─────────────
// Shows loading while Firebase initialises, then redirects to "/" if not signed in.
function RequireAuth({ children }: { children: ReactNode }) {
  const { user, initialized } = useAuthStore();
  const { attachListeners, detachListeners } = useFriendStore();
  const { attachListeners: attachMatchHistory, detachListeners: detachMatchHistory } = useMatchHistoryStore();

  useEffect(() => {
    if (user?.uid) {
      attachListeners(user.uid);
      return () => detachListeners(user.uid);
    }
  }, [user?.uid, attachListeners, detachListeners]);

  useEffect(() => {
    if (user?.uid) {
      attachMatchHistory(user.uid);
      return () => detachMatchHistory(user.uid);
    }
  }, [user?.uid, attachMatchHistory, detachMatchHistory]);

  if (!initialized) return <LoadingScreen />;
  if (!user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

// ── RedirectIfAuthed: keeps authenticated users off the onboarding screen ─────
// An already signed-in user who loads "/" is sent straight to "/desktop".
function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const { user, initialized } = useAuthStore();
  if (!initialized) return <LoadingScreen />;
  if (user) return <Navigate to="/desktop" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <div className="min-h-screen bg-background text-text-primary w-full h-full">
          <ToastContainer />
          <Routes>
            {/* Public — authenticated users bypass this */}
            <Route
              path="/"
              element={
                <RedirectIfAuthed>
                  <Onboarding />
                </RedirectIfAuthed>
              }
            />

            {/* Public legal pages — readable signed in or not */}
            <Route path="/privacy" element={<LegalPage doc="privacy" />} />
            <Route path="/terms" element={<LegalPage doc="terms" />} />
            <Route path="/refund" element={<LegalPage doc="refund" />} />

            {/* Protected — requires sign-in */}
            <Route
              path="/desktop"
              element={
                <RequireAuth>
                  <HomeDesktop />
                </RequireAuth>
              }
            />
            <Route
              path="/chat"
              element={
                <RequireAuth>
                  <Chat />
                </RequireAuth>
              }
            />
            <Route
              path="/chat/friend/:friendId"
              element={
                <RequireAuth>
                  <FriendChat />
                </RequireAuth>
              }
            />
            <Route
              path="/chat/history/:historyId"
              element={
                <RequireAuth>
                  <MatchHistoryChat />
                </RequireAuth>
              }
            />

            {/* Catch-all — send unknown paths to onboarding */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
