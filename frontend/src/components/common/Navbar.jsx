import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import {
  Search,
  Bell,
  Users,
  FolderGit2,
  Sparkles,
  MessageSquare,
  LogOut,
  User,
  Settings,
  Menu,
  X,
  Plus,
  BarChart3,
  Sun,
  Moon,
  Bookmark,
  Rss,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { BrandMark, EASE_OUT_EXPO } from './MotionPrimitives';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  const fetchUnreadCounts = useCallback(async () => {
    if (!localStorage.getItem('access_token')) return;
    try {
      const [msgRes, notifRes] = await Promise.allSettled([
        api.get('/v1/messages/unread-count/'),
        api.get('/v1/notifications/unread-count/'),
      ]);
      if (msgRes.status === 'fulfilled') {
        setUnreadMessages(msgRes.value.data.unread_count || 0);
      }
      if (notifRes.status === 'fulfilled') {
        setUnreadNotifications(notifRes.value.data.unread_count || 0);
      }
    } catch {
      // Ignore background badge fetch errors
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadMessages(0);
      setUnreadNotifications(0);
      return;
    }

    fetchUnreadCounts();
    const interval = setInterval(fetchUnreadCounts, 30000);
    const handleRefresh = () => fetchUnreadCounts();
    window.addEventListener('notifications:refresh', handleRefresh);

    return () => {
      clearInterval(interval);
      window.removeEventListener('notifications:refresh', handleRefresh);
    };
  }, [isAuthenticated, location.pathname, fetchUnreadCounts]);

  useEffect(() => {
    if (!isAuthenticated) return;

    let ws = null;
    try {
      const token = localStorage.getItem('access_token');
      if (token) {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        ws = new WebSocket(`${proto}//${window.location.host}/ws/notifications/?token=${encodeURIComponent(token)}`);
        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload.type === 'new_message') {
              fetchUnreadCounts();
              window.dispatchEvent(new CustomEvent('ws:new_message', { detail: payload.data }));
            } else if (payload.type === 'notification') {
              fetchUnreadCounts();
              window.dispatchEvent(new CustomEvent('ws:notification', { detail: payload.data }));
            }
          } catch {
            // ignore malformed frame
          }
        };
      }
    } catch {
      // ignore ws connection errors
    }

    return () => {
      if (ws && ws.readyState < 2) {
        ws.close();
      }
    };
  }, [isAuthenticated, fetchUnreadCounts]);

  // Close dropdown on click outside + '/' shortcut to focus search
  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setUserDropdownOpen(false);
      }
    };
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      setMobileMenuOpen(false);
      searchInputRef.current?.blur();
    }
  };

  const navLinks = [
    { name: 'Projects', path: '/projects', icon: FolderGit2 },
    { name: 'Developers', path: '/developers', icon: Users },
    { name: 'Feed', path: '/feed', icon: Rss },
    { name: 'Collab Hub', path: '/collaborations', icon: Sparkles, dot: true },
  ];

  const isActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 dark:bg-obsidian-950/75 border-b border-zinc-200/80 dark:border-white/[0.06] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">

          {/* Logo & Navigation */}
          <div className="flex items-center gap-7">
            <Link to="/" className="flex items-center gap-2.5 group">
              <motion.div whileHover={{ rotate: -4, scale: 1.04 }} transition={{ type: 'spring', stiffness: 400, damping: 20 }}>
                <BrandMark className="w-9 h-9" />
              </motion.div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-lg tracking-tight text-zinc-900 dark:text-white">
                  DevSearch
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 font-mono font-semibold">
                  2.0
                </span>
              </div>
            </Link>

            {/* Desktop Nav with shared layoutId indicator */}
            <nav className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-zinc-100/70 dark:bg-white/[0.03] border border-zinc-200/70 dark:border-white/[0.05]">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`relative flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'text-zinc-950 dark:text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="navbar-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-white dark:bg-obsidian-800 border border-zinc-200/90 dark:border-white/10 shadow-sm"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      <Icon className={`w-3.5 h-3.5 ${active ? 'text-brand-500 dark:text-brand-400' : ''}`} />
                      <span>{link.name}</span>
                      {link.dot && (
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-brand-500" />
                        </span>
                      )}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Search Command Input */}
          <div className="hidden lg:flex items-center flex-1 max-w-xs mx-2">
            <form onSubmit={handleSearch} className="relative w-full">
              <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${searchFocused ? 'text-brand-500' : 'text-zinc-400'}`} />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search projects, devs, tags..."
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-zinc-100/80 dark:bg-obsidian-900/90 text-xs text-zinc-900 dark:text-zinc-200 placeholder-zinc-400 dark:placeholder-zinc-500 pl-8 pr-8 py-2 rounded-xl border border-zinc-200/80 dark:border-white/[0.08] focus:outline-none focus:border-brand-500/60 focus:ring-2 focus:ring-brand-500/15 transition-all"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 bg-white dark:bg-obsidian-800 border border-zinc-200 dark:border-white/10 rounded">
                /
              </kbd>
            </form>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={toggleTheme}
              className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] border border-transparent hover:border-zinc-200 dark:hover:border-white/10 transition-colors"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={isDark ? 'sun' : 'moon'}
                  initial={{ rotate: -45, opacity: 0, scale: 0.7 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 45, opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.18 }}
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </motion.div>
              </AnimatePresence>
            </motion.button>

            {isAuthenticated ? (
              <>
                <Link
                  to="/projects/create"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white shadow-sm shadow-brand-500/20 transition-all active:scale-[0.97]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Project</span>
                </Link>

                <Link
                  to="/messages"
                  className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors relative"
                  title="Messages"
                >
                  <MessageSquare className="w-[18px] h-[18px]" />
                  {unreadMessages > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-brand-500 text-obsidian-950 text-[10px] font-bold flex items-center justify-center shadow-sm">
                      {unreadMessages > 9 ? '9+' : unreadMessages}
                    </span>
                  )}
                </Link>

                <Link
                  to="/notifications"
                  className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors relative"
                  title="Notifications"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </span>
                  )}
                </Link>

                {/* User Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-1.5 p-1 pr-2 rounded-xl border border-zinc-200 dark:border-white/10 hover:border-brand-500/40 bg-white/60 dark:bg-white/[0.03] transition-all focus:outline-none"
                  >
                    <img
                      src={user?.profile_image || '/static/images/profiles/user-default.png'}
                      alt={user?.name || user?.username}
                      className="w-7 h-7 rounded-lg object-cover bg-zinc-200 dark:bg-obsidian-800"
                      onError={(e) => {
                        e.target.src = '/static/images/profiles/user-default.png';
                      }}
                    />
                    <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${userDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {userDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                        className="absolute right-0 mt-2 w-60 rounded-2xl surface-elevated py-1.5 z-50 text-xs"
                      >
                        <div className="px-4 py-3 border-b border-zinc-100 dark:border-white/[0.06]">
                          <p className="font-semibold text-sm text-zinc-900 dark:text-white truncate">
                            {user?.name || user?.username}
                          </p>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate font-mono mt-0.5">
                            @{user?.username}
                          </p>
                        </div>

                        <div className="p-1.5 space-y-0.5">
                          <Link
                            to={`/profile/${user?.id || user?.username}`}
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white transition-colors"
                          >
                            <User className="w-4 h-4 text-zinc-400" />
                            <span>My Profile</span>
                          </Link>

                          <Link
                            to="/bookmarks"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white transition-colors"
                          >
                            <Bookmark className="w-4 h-4 text-zinc-400" />
                            <span>Bookmarks</span>
                          </Link>

                          <Link
                            to="/analytics"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white transition-colors"
                          >
                            <BarChart3 className="w-4 h-4 text-zinc-400" />
                            <span>Developer Analytics</span>
                          </Link>

                          <Link
                            to="/account/settings"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white transition-colors"
                          >
                            <Settings className="w-4 h-4 text-zinc-400" />
                            <span>Settings</span>
                          </Link>
                        </div>

                        <div className="border-t border-zinc-100 dark:border-white/[0.06] my-1 mx-2" />

                        <div className="p-1.5">
                          <button
                            onClick={() => {
                              setUserDropdownOpen(false);
                              logout();
                              navigate('/login');
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 transition-colors text-left font-medium"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Sign Out</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] rounded-xl transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-xs font-semibold bg-brand-600 hover:bg-brand-500 text-white rounded-xl shadow-sm shadow-brand-500/20 transition-all active:scale-[0.97]"
                >
                  Join Platform
                </Link>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="md:hidden overflow-hidden border-t border-zinc-200 dark:border-white/[0.06]"
            >
              <div className="py-3 space-y-2">
                <form onSubmit={handleSearch} className="relative mb-2">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Search projects or devs..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-zinc-100 dark:bg-obsidian-900 text-sm text-zinc-900 dark:text-zinc-200 placeholder-zinc-500 pl-9 pr-3 py-2 rounded-xl border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-brand-500"
                  />
                </form>
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.name}
                      to={link.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                        isActive(link.path)
                          ? 'text-zinc-900 dark:text-white bg-zinc-100 dark:bg-white/[0.07]'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${isActive(link.path) ? 'text-brand-500' : ''}`} />
                      <span>{link.name}</span>
                    </Link>
                  );
                })}
                {isAuthenticated && (
                  <Link
                    to="/projects/create"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-brand-600 dark:text-brand-400 bg-brand-500/10"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Project</span>
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
