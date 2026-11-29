import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ProjectSkeleton as LoadingSkeleton } from '../components/common/LoadingSkeleton';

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
    <Link
      to={`/projects/${project.id}`}
      className="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden hover:border-brand-500 transition-all duration-200 hover:shadow-lg hover:shadow-brand-500/10"
    >
      <div className="aspect-video bg-slate-950 overflow-hidden relative">
        <img
          src={project.featured_image || project.imageURL || DEFAULT_IMAGE}
          alt={project.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => { e.target.src = DEFAULT_IMAGE; }}
        />
        {project.is_featured && (
          <span className="absolute top-2.5 left-2.5 text-[10px] px-2 py-0.5 bg-amber-500/90 text-slate-950 font-bold rounded-full">
            Featured
          </span>
        )}
      </div>
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-semibold text-slate-900 dark:text-white leading-tight line-clamp-1 group-hover:text-brand-500 transition-colors">
          {project.title}
        </h3>
        <p className="text-slate-500 dark:text-slate-400 text-xs mt-1.5 line-clamp-2 flex-1">
          {project.description || 'No description provided.'}
        </p>

        <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={project.owner?.profile_image || project.owner?.imageURL || DEFAULT_AVATAR}
              alt={project.owner?.name}
              className="w-6 h-6 rounded-full object-cover"
              onError={(e) => { e.target.src = DEFAULT_AVATAR; }}
            />
            <span className="text-slate-600 dark:text-slate-400 text-xs truncate">
              {project.owner?.name || project.owner?.username}
            </span>
          </div>
          <div className="flex items-center gap-3 text-slate-500 text-xs">
            <span className="flex items-center gap-1">♥ {project.likes_count || 0}</span>
            <span className="flex items-center gap-1">💬 {project.comments_count || 0}</span>
            {project.vote_ratio > 0 && (
              <span className="text-emerald-500 font-semibold">{project.vote_ratio}%</span>
            )}
          </div>
        </div>
      </div>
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
        setProjects(prev => [...prev, ...list]);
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

  const visibleTabs = TABS.filter(t => !t.authOnly || isAuthenticated);

  return (
    <div className="min-h-[75vh] py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Community Feed</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
            {isAuthenticated
              ? 'Projects from developers you follow and community highlights'
              : 'Discover what the developer community is building'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 mb-6 border-b border-slate-200 dark:border-slate-800">
          {visibleTabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                activeTab === tab.key
                  ? 'border-brand-500 text-brand-500'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
          {!isAuthenticated && (
            <div className="ml-auto flex items-center py-2">
              <Link to="/login" className="text-brand-500 hover:underline text-xs font-semibold">
                Sign in to see your Following feed →
              </Link>
            </div>
          )}
        </div>

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => <LoadingSkeleton key={i} />)}
          </div>
        )}

        {error && <p className="text-rose-500 text-center py-8">{error}</p>}

        {!loading && !error && projects.length === 0 && (
          <div className="text-center py-24 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
            {activeTab === 'following' ? (
              <>
                <div className="text-5xl mb-4">👥</div>
                <p className="text-slate-800 dark:text-slate-200 text-xl font-semibold">Your following feed is empty</p>
                <p className="text-slate-500 mt-2 text-sm">Follow developers to see their latest projects here</p>
                <Link
                  to="/developers"
                  className="inline-block mt-6 px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl transition-colors font-semibold text-sm"
                >
                  Discover Developers
                </Link>
              </>
            ) : (
              <>
                <div className="text-5xl mb-4">📭</div>
                <p className="text-slate-800 dark:text-slate-200 text-xl font-semibold">Nothing here yet</p>
                <p className="text-slate-500 mt-2 text-sm">Check back soon</p>
              </>
            )}
          </div>
        )}

        {!loading && !error && projects.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map(project => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>

            {nextPage && (
              <div className="text-center mt-10">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="px-6 py-2.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-xl transition-colors font-medium text-sm border border-slate-300 dark:border-slate-700 disabled:opacity-50"
                >
                  {loadingMore ? 'Loading more…' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
