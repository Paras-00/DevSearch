import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  ThumbsUp,
  ThumbsDown,
  ExternalLink,
  Github,
  Tag as TagIcon,
  Filter,
  Star,
  Plus,
  Layers,
  Heart,
  MessageSquare,
  ArrowUpDown,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ProjectSkeleton } from '../components/common/LoadingSkeleton';
import {
  PageShell,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
  EmptyState,
} from '../components/common/MotionPrimitives';
import { IconBadge, IconProjects, IconSearchTech } from '../components/common/TechIcons';

export default function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedTag, setSelectedTag] = useState(searchParams.get('tag') || '');
  const [selectedOrdering, setSelectedOrdering] = useState(searchParams.get('ordering') || '');
  const [votingId, setVotingId] = useState(null);
  const { isAuthenticated } = useAuth();
  const toast = useToast();

  useEffect(() => {
    api.get('/v1/categories/')
      .then((res) => setCategories(res.data || []))
      .catch(() => setCategories([]));
  }, []);

  const fetchProjects = async (search = '', category = '', tag = '', ordering = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (category) params.set('category', category);
      if (tag) params.set('tag', tag);
      if (ordering) params.set('ordering', ordering);
      const queryStr = params.toString();
      const res = await api.get(`/v1/projects/${queryStr ? `?${queryStr}` : ''}`);
      const list = Array.isArray(res.data) ? res.data : res.data.results || [];
      setProjects(list);
    } catch (err) {
      console.error('Failed to load projects:', err);
      toast.error('Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const q = searchParams.get('search') || '';
    const cat = searchParams.get('category') || '';
    const tag = searchParams.get('tag') || '';
    const ord = searchParams.get('ordering') || '';
    setSearchQuery(q);
    setSelectedCategory(cat);
    setSelectedTag(tag);
    setSelectedOrdering(ord);
    fetchProjects(q, cat, tag, ord);
  }, [searchParams]);

  const updateParams = (overrides = {}) => {
    const next = {};
    const q = overrides.search !== undefined ? overrides.search : searchQuery.trim();
    const cat = overrides.category !== undefined ? overrides.category : selectedCategory;
    const tag = overrides.tag !== undefined ? overrides.tag : selectedTag;
    const ord = overrides.ordering !== undefined ? overrides.ordering : selectedOrdering;
    if (q) next.search = q;
    if (cat) next.category = cat;
    if (tag) next.tag = tag;
    if (ord) next.ordering = ord;
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParams({ search: searchQuery.trim() });
  };

  const handleCategoryChange = (slug) => {
    updateParams({ category: slug && slug !== selectedCategory ? slug : '' });
  };

  const handleTagChange = (tag) => {
    updateParams({
      tag: tag && tag.toLowerCase() !== selectedTag.toLowerCase() ? tag : '',
    });
  };

  const handleOrderingChange = (e) => {
    updateParams({ ordering: e.target.value });
  };

  const handleVote = async (projectId, value) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to vote on projects.');
      return;
    }
    setVotingId(projectId);
    try {
      const res = await api.post(`/projects/${projectId}/vote/`, { value: value === 'up' ? 'up' : 'down' });
      setProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, ...res.data } : p))
      );
      toast.success('Vote recorded!');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Voting failed.');
    } finally {
      setVotingId(null);
    }
  };

  const allTags = Array.from(
    new Set(projects.flatMap((p) => p.tags?.map((t) => t.name) || []))
  );

  const filteredProjects = selectedTag
    ? projects.filter((p) => p.tags?.some((t) => t.name.toLowerCase() === selectedTag.toLowerCase()))
    : projects;

  const hasFilters = Boolean(searchParams.get('search') || selectedCategory || selectedTag || selectedOrdering);

  return (
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-4">
          <IconBadge tone="cyan" size="lg">
            <IconProjects className="w-6 h-6" />
          </IconBadge>
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-cyan-600 dark:text-cyan-400">
              SYS.DIRECTORY // BUILDS
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
              Developer Projects
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              {loading
                ? 'Indexing open-source tools and apps…'
                : `${filteredProjects.length} project${filteredProjects.length !== 1 ? 's' : ''} shipped by builders worldwide.`}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
          <div className="relative">
            <ArrowUpDown className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <select
              value={selectedOrdering}
              onChange={handleOrderingChange}
              aria-label="Sort projects"
              className="w-full sm:w-44 bg-white dark:bg-obsidian-900 text-xs font-medium text-zinc-900 dark:text-zinc-200 pl-9 pr-3 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-brand-500 transition-all"
            >
              <option value="">Featured First</option>
              <option value="-vote_total">Top Rated</option>
              <option value="-likes">Most Liked</option>
              <option value="-created">Newest</option>
            </select>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 sm:w-80">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                placeholder="Search title, tech or owner..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white dark:bg-obsidian-900 text-xs text-zinc-900 dark:text-zinc-200 placeholder-zinc-400 pl-10 pr-3 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 transition-all"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 btn-aurora text-xs font-semibold rounded-xl transition-all active:scale-[0.97] inline-flex items-center gap-1.5"
            >
              <IconSearchTech className="w-3.5 h-3.5" />
              <span>Search</span>
            </button>
          </form>

          {isAuthenticated && (
            <Link
              to="/projects/create"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white/[0.09] text-white hover:bg-brand-600 dark:hover:bg-brand-600 border border-slate-800 dark:border-white/10 text-xs font-semibold transition-all active:scale-[0.97]"
            >
              <Plus className="w-4 h-4" />
              <span>New Project</span>
            </Link>
          )}
        </div>
      </div>

      {/* Category & Tag Filters */}
      <div className="space-y-3">
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="text-zinc-500 flex items-center gap-1.5 font-mono text-[11px] pr-1 whitespace-nowrap">
              <Layers className="w-3.5 h-3.5 text-brand-500" /> Category:
            </span>
            {[{ id: '', slug: '', name: 'All Categories' }, ...categories].map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id || 'all'}
                  onClick={() => handleCategoryChange(cat.slug)}
                  className={`relative px-3.5 py-1.5 rounded-xl font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'text-white'
                      : 'surface-card text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="projects-category-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-brand-600 shadow-sm shadow-brand-500/20"
                    />
                  )}
                  <span className="relative z-10">{cat.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {allTags.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="text-zinc-500 flex items-center gap-1.5 font-mono text-[11px] pr-1 whitespace-nowrap">
              <Filter className="w-3.5 h-3.5 text-cyanpulse-500" /> Stack:
            </span>
            <button
              onClick={() => handleTagChange('')}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] transition-colors ${
                selectedTag === ''
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-obsidian-950 font-semibold'
                  : 'surface-card text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              All
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => handleTagChange(tag)}
                className={`px-2.5 py-1 rounded-lg font-mono text-[11px] transition-colors whitespace-nowrap ${
                  selectedTag.toLowerCase() === tag.toLowerCase()
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-obsidian-950 font-semibold'
                    : 'surface-card text-zinc-600 dark:text-zinc-400 hover:border-brand-500/40'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {hasFilters && (
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setSearchParams({})}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500/15 border border-rose-500/20 font-medium transition-colors"
            >
              <X className="w-3 h-3" />
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Project Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <ProjectSkeleton key={i} />)}
        </div>
      ) : filteredProjects.length > 0 ? (
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <StaggerItem key={project.id}>
              <SpotlightCard className="rounded-2xl h-full group justify-between">
                <div>
                  <Link to={`/projects/${project.id}`} className="block relative aspect-video bg-obsidian-950 overflow-hidden">
                    <img
                      src={project.featured_image || '/static/images/default.jpg'}
                      alt={project.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                      onError={(e) => {
                        e.target.src = '/static/images/default.jpg';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/75 via-transparent to-transparent opacity-50 group-hover:opacity-80 transition-opacity" />
                    {project.is_featured && (
                      <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-amber-400/95 text-obsidian-950 text-[10px] font-bold flex items-center gap-1 shadow-sm">
                        <Star className="w-3 h-3 fill-obsidian-950" /> Featured
                      </div>
                    )}
                    {project.vote_ratio > 0 && (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-obsidian-950/85 backdrop-blur-md border border-white/10 text-[11px] font-mono font-semibold text-brand-400 flex items-center gap-1">
                        <Star className="w-3 h-3 fill-brand-400" />
                        <span>{project.vote_ratio}%</span>
                      </div>
                    )}
                  </Link>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={project.owner?.id ? `/profile/${project.owner.id}` : '#'}
                        className="flex items-center gap-2 hover:opacity-80 min-w-0"
                      >
                        <img
                          src={project.owner?.profile_image || '/static/images/profiles/user-default.png'}
                          alt={project.owner?.name || 'Owner'}
                          className="w-6 h-6 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-white/15"
                          onError={(e) => {
                            e.target.src = '/static/images/profiles/user-default.png';
                          }}
                        />
                        <span className="text-xs text-zinc-600 dark:text-zinc-400 font-medium truncate">
                          {project.owner?.name || project.owner?.username || 'Developer'}
                        </span>
                      </Link>
                      {project.category && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 font-mono font-semibold whitespace-nowrap">
                          {project.category.name}
                        </span>
                      )}
                    </div>

                    <Link to={`/projects/${project.id}`} className="block">
                      <h3 className="font-display font-bold text-lg text-zinc-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors line-clamp-1">
                        {project.title}
                      </h3>
                    </Link>

                    <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                      {project.description || 'No description provided for this project.'}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {project.tags?.slice(0, 4).map((tag) => (
                        <span
                          key={tag.id || tag.name}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.04] text-zinc-700 dark:text-zinc-300 font-mono border border-zinc-200/70 dark:border-white/[0.06]"
                        >
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Actions & Voting */}
                <div className="px-4 py-3 surface-recessed border-x-0 border-b-0 flex items-center justify-between text-xs mt-auto">
                  <div className="flex items-center gap-1.5">
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      onClick={() => handleVote(project.id, 'up')}
                      disabled={votingId === project.id}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-white/[0.04] hover:bg-brand-500/10 hover:text-brand-500 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-white/[0.08] transition-colors font-medium"
                      title="Upvote"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>Up</span>
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      onClick={() => handleVote(project.id, 'down')}
                      disabled={votingId === project.id}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-white/[0.04] hover:bg-rose-500/10 hover:text-rose-500 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-white/[0.08] transition-colors font-medium"
                      title="Downvote"
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                      <span>Down</span>
                    </motion.button>
                    <span className="text-[11px] font-mono text-zinc-500 ml-1">
                      {project.vote_total || 0}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-zinc-500">
                    <span className="flex items-center gap-1 text-[11px] font-mono" title="Likes">
                      <Heart className="w-3.5 h-3.5 text-rose-400" /> {project.likes_count || 0}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] font-mono" title="Comments">
                      <MessageSquare className="w-3.5 h-3.5" /> {project.comments_count || 0}
                    </span>
                    {project.source_link && (
                      <a
                        href={project.source_link}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/[0.07] transition-colors"
                        title="Source Code"
                      >
                        <Github className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {project.demo_link && (
                      <a
                        href={project.demo_link}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/70 dark:hover:bg-white/[0.07] transition-colors"
                        title="Live Demo"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </SpotlightCard>
            </StaggerItem>
          ))}
        </StaggerGrid>
      ) : (
        <EmptyState
          icon={TagIcon}
          title="No matching projects found"
          description="Try adjusting your search keywords, category filter, or stack tags."
          action={
            hasFilters && (
              <button
                onClick={() => setSearchParams({})}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-all"
              >
                Reset Filters
              </button>
            )
          }
        />
      )}
    </PageShell>
  );
}
