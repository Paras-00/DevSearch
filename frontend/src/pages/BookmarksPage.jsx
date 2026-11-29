import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { ProjectSkeleton as LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { useToast } from '../context/ToastContext';

const DEFAULT_IMAGE = '/static/images/default.jpg';
const DEFAULT_AVATAR = '/static/images/profiles/user-default.png';

function extractNextPath(nextUrl) {
  if (!nextUrl) return null;
  try {
    const parsed = new URL(nextUrl);
    return (parsed.pathname + parsed.search).replace(/^\/api/, '');
  } catch {
    return nextUrl.replace(/^\/api/, '');
  }
}

function BookmarkCard({ project, onRemove }) {
  const [removing, setRemoving] = useState(false);

  const handleRemove = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setRemoving(true);
    try {
      await api.post(`/v1/projects/${project.id}/bookmark/`);
      onRemove(project.id);
    } catch {
      setRemoving(false);
    }
  };

  return (
    <div className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden hover:border-brand-500 transition-all duration-200 shadow-sm">
      <Link to={`/projects/${project.id}`} className="block">
        <div className="aspect-video bg-slate-950 overflow-hidden">
          <img
            src={project.featured_image || project.imageURL || DEFAULT_IMAGE}
            alt={project.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => { e.target.src = DEFAULT_IMAGE; }}
          />
        </div>
        <div className="p-4">
          <h3 className="font-semibold text-slate-900 dark:text-white truncate">{project.title}</h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1 line-clamp-2">{project.description}</p>
          <div className="flex items-center gap-2 mt-3">
            <img
              src={project.owner?.profile_image || project.owner?.imageURL || DEFAULT_AVATAR}
              alt={project.owner?.name}
              className="w-6 h-6 rounded-full object-cover"
              onError={(e) => { e.target.src = DEFAULT_AVATAR; }}
            />
            <span className="text-slate-500 dark:text-slate-400 text-xs">{project.owner?.name || project.owner?.username}</span>
          </div>
        </div>
      </Link>
      <button
        onClick={handleRemove}
        disabled={removing}
        title="Remove bookmark"
        className="absolute top-3 right-3 p-2 bg-slate-900/80 backdrop-blur-sm rounded-lg border border-slate-700 hover:border-rose-500 hover:text-rose-400 text-amber-400 transition-all duration-200"
      >
        {removing ? (
          <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
        ) : (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17 3H7a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2z" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default function BookmarksPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [nextPage, setNextPage] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const toast = useToast();

  const fetchBookmarks = useCallback(async (url = '/v1/users/me/bookmarks/', append = false) => {
    try {
      const { data } = await api.get(url);
      const list = Array.isArray(data) ? data : data.results || [];
      setProjects(prev => append ? [...prev, ...list] : list);
      setNextPage(data.next || null);
    } catch {
      setError('Failed to load bookmarks.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    fetchBookmarks();
  }, [fetchBookmarks]);

  const handleRemove = (projectId) => {
    setProjects(prev => prev.filter(p => p.id !== projectId));
    toast.info('Bookmark removed');
  };

  const loadMore = () => {
    const path = extractNextPath(nextPage);
    if (!path) return;
    setLoadingMore(true);
    fetchBookmarks(path, true);
  };

  if (loading) {
    return (
      <div className="min-h-[75vh] py-10 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-48 mb-8 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <LoadingSkeleton key={i} />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Bookmarks</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Projects you've saved for later</p>
        </div>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl p-4 mb-6 text-sm">
            {error}
          </div>
        )}

        {!error && projects.length === 0 ? (
          <div className="text-center py-24 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
            <div className="text-5xl mb-4">🔖</div>
            <p className="text-slate-800 dark:text-slate-200 text-xl font-semibold">No bookmarks yet</p>
            <p className="text-slate-500 mt-2 text-sm">Save projects you want to revisit later</p>
            <Link
              to="/projects"
              className="inline-block mt-6 px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl transition-colors font-semibold text-sm"
            >
              Browse Projects
            </Link>
          </div>
        ) : (
          <>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
              {projects.length} bookmarked project{projects.length !== 1 ? 's' : ''}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map(project => (
                <BookmarkCard key={project.id} project={project} onRemove={handleRemove} />
              ))}
            </div>

            {nextPage && (
              <div className="text-center mt-8">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="px-6 py-2.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-xl transition-colors font-medium text-sm border border-slate-300 dark:border-slate-700 disabled:opacity-50"
                >
                  {loadingMore ? 'Loading…' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
