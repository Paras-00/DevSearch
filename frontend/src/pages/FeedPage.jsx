import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Rss, Heart, MessageSquare, Star, Users, Inbox, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ProjectSkeleton as LoadingSkeleton } from '../components/common/LoadingSkeleton';
import {
  PageShell,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
  EmptyState,
} from '../components/common/MotionPrimitives';
import { IconBadge, IconFeed } from '../components/common/TechIcons';

const DEFAULT_IMAGE = '/static/images/default.jpg';
const DEFAULT_AVATAR = '/static/images/profiles/user-default.png';

const TABS = [
  { key: 'following', label: 'Following', authOnly: true },
  { key: 'trending', label: 'Trending', authOnly: false },
  { key: 'new', label: 'New Releases', authOnly: false },
];

function extractNextPath(nextUrl) {
  if (!nextUrl) return null;
  try {
    const parsed = new URL(nextUrl);
    return (parsed.pathname + parsed.search).replace(/^\/api/, '');
  } catch {
    return nextUrl.replace(/^\/api/, '');
  }
}

function ProjectCard({ project }) {
  return (
    <Link to={`/projects/${project.id}`} className="block h-full group">
      <SpotlightCard className="rounded-2xl h-full">
        <div className="aspect-video bg-obsidian-950 overflow-hidden relative">
          <img
            src={project.featured_image || project.imageURL || DEFAULT_IMAGE}
            alt={project.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            onError={(e) => { e.target.src = DEFAULT_IMAGE; }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/75 via-transparent to-transparent opacity-50 group-hover:opacity-80 transition-opacity" />
          {project.is_featured && (
            <span className="absolute top-2.5 left-2.5 text-[10px] px-2.5 py-0.5 bg-amber-400/95 text-obsidian-950 font-bold rounded-lg flex items-center gap-1 shadow-sm">
              <Star className="w-3 h-3 fill-obsidian-950" /> Featured
            </span>
          )}
        </div>
        <div className="p-5 flex flex-col flex-1">
          <h3 className="font-display font-bold text-base text-zinc-900 dark:text-white leading-tight line-clamp-1 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
            {project.title}
          </h3>
          <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1.5 line-clamp-2 flex-1 leading-relaxed">
            {project.description || 'No description provided.'}
          </p>

          <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-200/70 dark:border-white/[0.06]">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={project.owner?.profile_image || project.owner?.imageURL || DEFAULT_AVATAR}
                alt={project.owner?.name}
                className="w-6 h-6 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-white/15"
                onError={(e) => { e.target.src = DEFAULT_AVATAR; }}
              />
              <span className="text-zinc-600 dark:text-zinc-400 text-xs truncate font-medium">
                {project.owner?.name || project.owner?.username}
              </span>
            </div>
            <div className="flex items-center gap-3 text-zinc-500 text-[11px] font-mono">
              <span className="flex items-center gap-1">
                <Heart className="w-3 h-3 text-rose-400" /> {project.likes_count || 0}
              </span>
              <span className="flex items-center gap-1">
                <MessageSquare className="w-3 h-3" /> {project.comments_count || 0}
              </span>
              {project.vote_ratio > 0 && (
                <span className="text-brand-500 font-semibold">{project.vote_ratio}%</span>
              )}
            </div>
          </div>
        </div>
      </SpotlightCard>
    </Link>
  );
}

export default function FeedPage() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState(isAuthenticated ? 'following' : 'trending');
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nextPage, setNextPage] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchFeed = useCallback(async (tab, url = null) => {
    const endpoint = url || `/v1/feed/?tab=${tab}`;
    try {
      const { data } = await api.get(endpoint);
      const list = Array.isArray(data) ? data : data.results || [];
      if (url) {
        setProjects((prev) => [...prev, ...list]);
      } else {
        setProjects(list);
      }
      setNextPage(data.next || null);
    } catch {
      setError('Failed to load feed.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated && activeTab === 'following') {
      setActiveTab('trending');
      return;
    }
    setLoading(true);
    setError('');
    setProjects([]);
    setNextPage(null);
    fetchFeed(activeTab);
  }, [activeTab, isAuthenticated, fetchFeed]);

  const loadMore = () => {
    const path = extractNextPath(nextPage);
    if (!path) return;
    setLoadingMore(true);
    fetchFeed(activeTab, path);
  };

  const visibleTabs = TABS.filter((t) => !t.authOnly || isAuthenticated);

  return (
    <PageShell className="min-h-[75vh] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex items-center gap-4">
            <IconBadge tone="cyan" size="lg">
              <IconFeed className="w-6 h-6" />
            </IconBadge>
            <div>
              <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-cyan-600 dark:text-cyan-400">
                SYS.STREAM // LIVE FEED
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                Community Feed
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
                {isAuthenticated
                  ? 'Releases from developers you follow and trending builds across the network.'
                  : 'Discover what the developer community is shipping today.'}
              </p>
            </div>
          </div>

          {!isAuthenticated && (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-brand-600 dark:text-brand-400 hover:underline text-xs font-semibold"
            >
              <span>Sign in for your Following feed</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Segmented Animated Tabs */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100/80 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/[0.06]">
          {visibleTabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`relative px-5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  active
                    ? 'text-zinc-950 dark:text-white'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="feed-active-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-obsidian-800 border border-zinc-200/80 dark:border-white/10 shadow-sm"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => <LoadingSkeleton key={i} />)}
          </div>
        )}

        {error && <p className="text-rose-500 text-center py-8 text-sm">{error}</p>}

        {!loading && !error && projects.length === 0 && (
          activeTab === 'following' ? (
            <EmptyState
              icon={Users}
              title="Your following feed is quiet"
              description="Follow developers across the network to see their latest project launches here."
              action={
                <Link
                  to="/developers"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl transition-colors font-semibold text-xs"
                >
                  Discover Developers
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon={Inbox}
              title="Nothing published here yet"
              description="Check back soon as builders ship new projects."
            />
          )
        )}

        {!loading && !error && projects.length > 0 && (
          <>
            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <StaggerItem key={project.id}>
                  <ProjectCard project={project} />
                </StaggerItem>
              ))}
            </StaggerGrid>

            {nextPage && (
              <div className="text-center pt-4">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="px-6 py-2.5 surface-card hover:border-brand-500/40 text-zinc-900 dark:text-white rounded-xl transition-all font-semibold text-xs disabled:opacity-50"
                >
                  {loadingMore ? 'Loading more…' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </PageShell>
  );
}
