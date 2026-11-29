import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bookmark, Trash2 } from 'lucide-react';
import api from '../services/api';
import { ProjectSkeleton as LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { useToast } from '../context/ToastContext';
import {
  PageShell,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
  EmptyState,
} from '../components/common/MotionPrimitives';
import { IconBadge, IconBookmarkTech } from '../components/common/TechIcons';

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
    <SpotlightCard className="rounded-2xl h-full group relative">
      <Link to={`/projects/${project.id}`} className="block flex-1 flex flex-col">
        <div className="aspect-video bg-obsidian-950 overflow-hidden relative">
          <img
            src={project.featured_image || project.imageURL || DEFAULT_IMAGE}
            alt={project.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            onError={(e) => { e.target.src = DEFAULT_IMAGE; }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/70 via-transparent to-transparent opacity-50 group-hover:opacity-75 transition-opacity" />
        </div>
        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-zinc-900 dark:text-white truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
              {project.title}
            </h3>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1.5 line-clamp-2 leading-relaxed">
              {project.description}
            </p>
          </div>
          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-zinc-200/70 dark:border-white/[0.06]">
            <img
              src={project.owner?.profile_image || project.owner?.imageURL || DEFAULT_AVATAR}
              alt={project.owner?.name}
              className="w-6 h-6 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-white/15"
              onError={(e) => { e.target.src = DEFAULT_AVATAR; }}
            />
            <span className="text-zinc-500 dark:text-zinc-400 text-xs font-medium truncate">
              {project.owner?.name || project.owner?.username}
            </span>
          </div>
        </div>
      </Link>
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={handleRemove}
        disabled={removing}
        title="Remove bookmark"
        className="absolute top-3 right-3 z-20 p-2 bg-obsidian-950/80 backdrop-blur-md rounded-xl border border-white/10 hover:border-rose-500/50 hover:text-rose-400 text-amber-400 transition-all"
      >
        {removing ? (
          <div className="w-4 h-4 border-2 border-zinc-400 border-t-transparent rounded-full animate-spin" />
        ) : (
          <Bookmark className="w-4 h-4 fill-current" />
        )}
      </motion.button>
    </SpotlightCard>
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
      setProjects((prev) => (append ? [...prev, ...list] : list));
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
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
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
      <div className="min-h-[75vh] py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="h-8 shimmer-block rounded-lg w-48 mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => <LoadingSkeleton key={i} />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <PageShell className="min-h-[75vh] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="pb-6 border-b border-slate-200/80 dark:border-white/[0.08] flex items-center gap-4">
          <IconBadge tone="amber" size="lg">
            <IconBookmarkTech className="w-6 h-6" />
          </IconBadge>
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-amber-600 dark:text-amber-400">
              SYS.VAULT // SAVED
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
              Bookmarks
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
              {projects.length > 0
                ? `${projects.length} saved project${projects.length !== 1 ? 's' : ''} in your reading list.`
                : 'Projects you save for later reference.'}
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl p-4 text-sm">
            {error}
          </div>
        )}

        {!error && projects.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No bookmarks yet"
            description="Bookmark projects from the directory to build your personal inspiration library."
            action={
              <Link
                to="/projects"
                className="inline-flex items-center px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl transition-colors font-semibold text-xs"
              >
                Browse Projects
              </Link>
            }
          />
        ) : (
          <>
            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <StaggerItem key={project.id}>
                  <BookmarkCard project={project} onRemove={handleRemove} />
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
                  {loadingMore ? 'Loading…' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </PageShell>
  );
}
