import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '../services/api';
import { ProjectSkeleton as LoadingSkeleton } from '../components/common/LoadingSkeleton';

const DEFAULT_AVATAR = '/static/images/profiles/user-default.png';
const DEFAULT_COVER = '/static/images/default.jpg';

function ProjectCard({ project }) {
  return (
    <Link
      to={`/projects/${project.id}`}
      className="group block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden hover:border-brand-500 transition-all duration-200 hover:shadow-lg hover:shadow-brand-500/10"
    >
      <div className="aspect-video bg-slate-950 overflow-hidden">
        <img
          src={project.featured_image || project.imageURL || DEFAULT_COVER}
          alt={project.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => { e.target.src = DEFAULT_COVER; }}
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
        {project.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {project.tags.slice(0, 3).map(tag => (
              <span key={tag.id} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs rounded-full font-mono">
                {tag.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}

function DeveloperCard({ developer }) {
  return (
    <Link
      to={`/profile/${developer.id}`}
      className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-brand-500 transition-all duration-200"
    >
      <img
        src={developer.profile_image || developer.imageURL || DEFAULT_AVATAR}
        alt={developer.name}
        className="w-12 h-12 rounded-full object-cover flex-shrink-0"
        onError={(e) => { e.target.src = DEFAULT_AVATAR; }}
      />
      <div className="min-w-0">
        <p className="font-semibold text-slate-900 dark:text-white truncate">{developer.name || developer.username}</p>
        <p className="text-slate-500 dark:text-slate-400 text-sm truncate font-mono">@{developer.username}</p>
        {developer.short_intro && (
          <p className="text-slate-500 text-xs truncate mt-0.5">{developer.short_intro}</p>
        )}
      </div>
      {developer.open_to_collaborate && (
        <span className="ml-auto flex-shrink-0 px-2 py-0.5 bg-emerald-500/10 text-emerald-500 text-xs rounded-full border border-emerald-500/20">
          Open
        </span>
      )}
    </Link>
  );
}

function TagChip({ tag }) {
  return (
    <Link
      to={`/projects?tag=${encodeURIComponent(tag.name)}`}
      className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full hover:border-brand-500 hover:text-brand-500 transition-all duration-200 text-slate-700 dark:text-slate-300 text-sm font-mono"
    >
      <span>#</span>
      <span>{tag.name}</span>
      {tag.project_count != null && (
        <span className="text-slate-400 text-xs">({tag.project_count})</span>
      )}
    </Link>
  );
}

const TABS = ['projects', 'developers', 'tags'];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [inputValue, setInputValue] = useState(searchParams.get('q') || '');
  const [results, setResults] = useState({ projects: [], developers: [], tags: [] });
  const [activeTab, setActiveTab] = useState('projects');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const doSearch = useCallback(async (q) => {
    if (!q || q.trim().length < 2) {
      setResults({ projects: [], developers: [], tags: [] });
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/v1/search/?q=${encodeURIComponent(q.trim())}`);
      setResults({
        projects: data.projects || [],
        developers: data.developers || [],
        tags: data.tags || [],
      });
    } catch {
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    setQuery(q);
    setInputValue(q);
    doSearch(q);
  }, [searchParams, doSearch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams({ q: inputValue.trim() });
  };

  const tabCounts = {
    projects: results.projects.length,
    developers: results.developers.length,
    tags: results.tags.length,
  };

  return (
    <div className="min-h-[75vh] py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <form onSubmit={handleSubmit} className="mb-8">
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Search projects, developers, or tags..."
              className="w-full pl-12 pr-24 py-3.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-brand-500 text-base shadow-sm"
              autoFocus
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg transition-colors font-medium text-sm"
            >
              Search
            </button>
          </div>
        </form>

        {query && !loading && (
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
            Results for <span className="text-slate-900 dark:text-white font-medium">"{query}"</span>
            {' '}— {tabCounts.projects} projects, {tabCounts.developers} developers, {tabCounts.tags} tags
          </p>
        )}

        {query && (
          <div className="flex gap-1 mb-6 border-b border-slate-200 dark:border-slate-800 pb-0">
            {TABS.map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium capitalize border-b-2 -mb-px transition-colors ${
                  activeTab === tab
                    ? 'border-brand-500 text-brand-500'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab}
                {tabCounts[tab] > 0 && (
                  <span className="ml-1.5 text-xs bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded-full">
                    {tabCounts[tab]}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => <LoadingSkeleton key={i} />)}
          </div>
        )}

        {error && <p className="text-rose-500 text-center py-8">{error}</p>}

        {!loading && !error && query && query.length >= 2 &&
          tabCounts.projects === 0 && tabCounts.developers === 0 && tabCounts.tags === 0 && (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🔍</div>
            <p className="text-slate-700 dark:text-slate-300 text-lg font-medium">No results found</p>
            <p className="text-slate-500 mt-2 text-sm">Try a different search term (at least 2 characters)</p>
          </div>
        )}

        {!loading && !error && query && (
          <>
            {activeTab === 'projects' && (
              results.projects.length === 0
                ? <p className="text-slate-500 text-center py-12">No matching projects found</p>
                : <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {results.projects.map(p => <ProjectCard key={p.id} project={p} />)}
                  </div>
            )}

            {activeTab === 'developers' && (
              results.developers.length === 0
                ? <p className="text-slate-500 text-center py-12">No matching developers found</p>
                : <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {results.developers.map(d => <DeveloperCard key={d.id} developer={d} />)}
                  </div>
            )}

            {activeTab === 'tags' && (
              results.tags.length === 0
                ? <p className="text-slate-500 text-center py-12">No matching tags found</p>
                : <div className="flex flex-wrap gap-2">
                    {results.tags.map(t => <TagChip key={t.id} tag={t} />)}
                  </div>
            )}
          </>
        )}

        {!query && !loading && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🌐</div>
            <p className="text-slate-800 dark:text-slate-300 text-xl font-semibold">Search DevSearch</p>
            <p className="text-slate-500 mt-2 text-sm">Find projects, developers, and technologies</p>
          </div>
        )}
      </div>
    </div>
  );
}
