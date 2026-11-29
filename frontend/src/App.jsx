import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import HomePage from './pages/HomePage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import ProjectFormPage from './pages/ProjectFormPage';
import DevelopersPage from './pages/DevelopersPage';
import DeveloperProfilePage from './pages/DeveloperProfilePage';
import AccountSettingsPage from './pages/AccountSettingsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import SearchPage from './pages/SearchPage';
import BookmarksPage from './pages/BookmarksPage';
import FeedPage from './pages/FeedPage';
import CollaborationHubPage from './pages/CollaborationHubPage';
import MessagesPage from './pages/MessagesPage';
import NotificationsPage from './pages/NotificationsPage';
import AnalyticsPage from './pages/AnalyticsPage';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-4 surface-elevated rounded-2xl p-8">
            <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-white">Something went wrong</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono break-words">
              {this.state.error?.message || 'Unexpected rendering error'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function NotFoundPage() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-5">
        <p className="text-6xl font-display font-extrabold text-brand-500 font-mono tracking-tighter">404</p>
        <h1 className="font-display text-2xl font-bold text-zinc-900 dark:text-white">Route not found</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          The page you are looking for does not exist or has been relocated.
        </p>
        <Link
          to="/"
          className="inline-flex items-center px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-all shadow-lg shadow-brand-500/20"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Router>
              <div className="relative min-h-screen flex flex-col bg-[#eef2f7] dark:bg-[#06070c] text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200">
                {/* Ambient cyber-studio aurora & grid background */}
                <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
                  <div className="absolute inset-0 bg-grid-architect opacity-80 dark:opacity-100" />
                  <div className="absolute -top-44 left-1/4 w-[680px] h-[360px] rounded-full bg-cyan-500/[0.11] dark:bg-cyan-500/[0.12] blur-[130px]" />
                  <div className="absolute -top-28 right-1/5 w-[540px] h-[320px] rounded-full bg-violet-500/[0.10] dark:bg-violet-600/[0.14] blur-[130px]" />
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[720px] h-[260px] rounded-full bg-emerald-500/[0.06] dark:bg-sky-500/[0.07] blur-[140px]" />
                </div>

                <Navbar />
                <main className="flex-1">
                  <ErrorBoundary>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/projects" element={<ProjectsPage />} />
                      <Route
                        path="/projects/create"
                        element={
                          <ProtectedRoute>
                            <ProjectFormPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/projects/:id/edit"
                        element={
                          <ProtectedRoute>
                            <ProjectFormPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route path="/projects/:id" element={<ProjectDetailPage />} />

                      <Route path="/developers" element={<DevelopersPage />} />
                      <Route path="/profile/:id" element={<DeveloperProfilePage />} />
                      <Route
                        path="/account/settings"
                        element={
                          <ProtectedRoute>
                            <AccountSettingsPage />
                          </ProtectedRoute>
                        }
                      />

                      {/* Social & Discovery Routes */}
                      <Route path="/search" element={<SearchPage />} />
                      <Route path="/feed" element={<FeedPage />} />
                      <Route
                        path="/bookmarks"
                        element={
                          <ProtectedRoute>
                            <BookmarksPage />
                          </ProtectedRoute>
                        }
                      />

                      {/* Collaboration, Messaging & Analytics Routes */}
                      <Route path="/collaborations" element={<CollaborationHubPage />} />
                      <Route
                        path="/messages"
                        element={
                          <ProtectedRoute>
                            <MessagesPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/notifications"
                        element={
                          <ProtectedRoute>
                            <NotificationsPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/analytics"
                        element={
                          <ProtectedRoute>
                            <AnalyticsPage />
                          </ProtectedRoute>
                        }
                      />

                      {/* Auth Routes */}
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                      <Route path="/reset-password/:uid/:token" element={<ResetPasswordPage />} />
                      <Route path="/verify-email" element={<VerifyEmailPage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </ErrorBoundary>
                </main>
                <Footer />
              </div>
            </Router>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
