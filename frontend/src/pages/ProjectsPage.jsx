import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  ThumbsUp,
  ThumbsDown,
  ExternalLink,
  Github,
  Tag as TagIcon,
  Filter,
  Star,
  PlusCircle,
  Layers,
  Heart,
  MessageSquare,
  ArrowUpDown
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ProjectSkeleton } from '../components/common/LoadingSkeleton';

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Developer Projects
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            {loading
              ? 'Loading open-source tools and apps…'
              : `${filteredProjects.length} project${filteredProjects.length !== 1 ? 's' : ''} built by developers worldwide.`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          <div className="relative">
            <ArrowUpDown className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            <select
              value={selectedOrdering}
              onChange={handleOrderingChange}
              aria-label="Sort projects"
              className="w-full sm:w-40 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-200 pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-800 focus:outline-none focus:border-brand-500 transition-all"
            >
              <option value="">Featured First</option>
              <option value="-vote_total">Top Rated</option>
              <option value="-likes">Most Liked</option>
              <option value="-created">Newest</option>
            </select>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 sm:w-80">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Search title, tech or owner..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-200 placeholder-slate-500 pl-10 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-800 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold rounded-xl shadow-sm transition-all"
            >
              Search
            </button>
          </form>

          {isAuthenticated && (
            <Link
              to="/projects/create"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-brand-600 text-white text-sm font-semibold transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              <span>New Project</span>
            </Link>
          )}
        </div>
      </div>

      {/* Category & Tag Filters */}
      <div className="space-y-3">
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="text-slate-500 flex items-center gap-1 font-semibold pr-1 whitespace-nowrap">
              <Layers className="w-3.5 h-3.5" /> Category:
            </span>
            <button
              onClick={() => handleCategoryChange('')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                selectedCategory === ''
                  ? 'bg-brand-600 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.slug)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat.slug
                    ? 'bg-brand-600 text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {allTags.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            <span className="text-slate-500 flex items-center gap-1 font-semibold pr-1 whitespace-nowrap">
              <Filter className="w-3.5 h-3.5" /> Tech:
            </span>
            <button
              onClick={() => handleTagChange('')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                selectedTag === ''
                  ? 'bg-slate-800 text-white dark:bg-slate-700'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
              }`}
            >
              All
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => handleTagChange(tag)}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap font-mono ${
                  selectedTag.toLowerCase() === tag.toLowerCase()
                    ? 'bg-slate-800 text-white dark:bg-slate-700'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {(searchParams.get('search') || selectedCategory || selectedTag || selectedOrdering) && (
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setSearchParams({})}
              className="px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border border-rose-500/20 font-medium transition-colors"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Project Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <ProjectSkeleton />
          <ProjectSkeleton />
          <ProjectSkeleton />
        </div>
      ) : filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project) => (
            <div
              key={project.id}
              className="bg-white dark:bg-slate-900/60 hover:dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500/40 rounded-2xl overflow-hidden transition-all duration-200 flex flex-col justify-between group shadow-sm"
            >
              <div>
                <Link to={`/projects/${project.id}`} className="block relative aspect-video bg-slate-950 overflow-hidden">
                  <img
                    src={project.featured_image || '/static/images/default.jpg'}
                    alt={project.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      e.target.src = '/static/images/default.jpg';
                    }}
                  />
                  {project.is_featured && (
                    <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-lg bg-amber-500/95 text-slate-950 text-[10px] font-bold flex items-center gap-1 shadow-sm">
                      <Star className="w-3 h-3 fill-slate-950" /> Featured
                    </div>
                  )}
                  {project.vote_ratio > 0 && (
                    <div className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-slate-950/80 backdrop-blur border border-slate-800 text-xs font-medium text-emerald-400 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-emerald-400" />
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
                        className="w-6 h-6 rounded-full object-cover bg-slate-800"
                        onError={(e) => {
                          e.target.src = '/static/images/profiles/user-default.png';
                        }}
                      />
                      <span className="text-xs text-slate-600 dark:text-slate-400 font-medium truncate">
                        {project.owner?.name || project.owner?.username || 'Developer'}
                      </span>
                    </Link>
                    {project.category && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-500 font-semibold whitespace-nowrap">
                        {project.category.name}
                      </span>
                    )}
                  </div>

                  <Link to={`/projects/${project.id}`}>
                    <h3 className="font-semibold text-lg text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors line-clamp-1">
                      {project.title}
                    </h3>
                  </Link>

                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {project.description || 'No description provided for this project.'}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {project.tags?.slice(0, 4).map((tag) => (
                      <span
                        key={tag.id || tag.name}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 font-mono border border-slate-200 dark:border-slate-700/50"
                      >
                        {tag.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Actions & Voting */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950/40 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleVote(project.id, 'up')}
                    disabled={votingId === project.id}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-emerald-500/10 hover:text-emerald-500 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
                    title="Upvote"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Up</span>
                  </button>
                  <button
                    onClick={() => handleVote(project.id, 'down')}
                    disabled={votingId === project.id}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-rose-500/10 hover:text-rose-500 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
                    title="Downvote"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                    <span>Down</span>
                  </button>
                  <span className="text-slate-500 ml-1">
                    {project.vote_total || 0} votes
                  </span>
                </div>

                <div className="flex items-center gap-2 text-slate-500">
                  <span className="flex items-center gap-1 text-[11px] text-slate-500 mr-1" title="Likes">
                    <Heart className="w-3.5 h-3.5 text-rose-400" /> {project.likes_count || 0}
                  </span>
                  <span className="flex items-center gap-1 text-[11px] text-slate-500 mr-1" title="Comments">
                    <MessageSquare className="w-3.5 h-3.5" /> {project.comments_count || 0}
                  </span>
                  {project.source_link && (
                    <a
                      href={project.source_link}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                      title="Source Code"
                    >
                      <Github className="w-4 h-4" />
                    </a>
                  )}
                  {project.demo_link && (
                    <a
                      href={project.demo_link}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                      title="Live Demo"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/30 space-y-3">
          <TagIcon className="w-10 h-10 text-slate-500 mx-auto" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-200">No projects found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Try adjusting your search criteria, category, or technology tags.
          </p>
        </div>
      )}
    </div>
  );
}
