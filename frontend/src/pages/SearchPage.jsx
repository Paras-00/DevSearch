import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search as SearchIcon, Compass, FolderGit2, Users, Hash } from 'lucide-react';
import api from '../services/api';
import { ProjectSkeleton as LoadingSkeleton } from '../components/common/LoadingSkeleton';
import {
  PageShell,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
  EmptyState,
} from '../components/common/MotionPrimitives';
import { IconBadge, IconSearchTech, IconProjects, IconDevelopers } from '../components/common/TechIcons';

const DEFAULT_AVATAR = '/static/images/profiles/user-default.png';
const DEFAULT_COVER = '/static/images/default.jpg';

function ProjectCard({ project }) {
  return (
    <Link to={`/projects/${project.id}`} className="block h-full group">
      <SpotlightCard className="rounded-2xl h-full">
        <div className="aspect-video bg-obsidian-950 overflow-hidden">
          <img
            src={project.featured_image || project.imageURL || DEFAULT_COVER}
            alt={project.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            onError={(e) => { e.target.src = DEFAULT_COVER; }}
          />
        </div>
        <div className="p-4 flex flex-col flex-1">
          <h3 className="font-display font-bold text-base text-zinc-900 dark:text-white truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
            {project.title}
          </h3>
          <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1 line-clamp-2 leading-relaxed">
            {project.description}
          </p>
          <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-zinc-200/70 dark:border-white/[0.06]">
            <img
              src={project.owner?.profile_image || project.owner?.imageURL || DEFAULT_AVATAR}
              alt={project.owner?.name}
              className="w-5 h-5 rounded-full object-cover"
              onError={(e) => { e.target.src = DEFAULT_AVATAR; }}
            />
            <span className="text-zinc-500 dark:text-zinc-400 text-xs truncate">
              {project.owner?.name || project.owner?.username}
            </span>
          </div>
          {project.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2.5">
              {project.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag.id}
                  className="px-2 py-0.5 bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200/70 dark:border-white/[0.06] text-zinc-600 dark:text-zinc-400 text-[10px] rounded-md font-mono"
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </SpotlightCard>
    </Link>
  );
}

function DeveloperCard({ developer }) {
  return (
    <Link to={`/profile/${developer.id}`} className="block group">
      <SpotlightCard className="rounded-2xl p-4">
        <div className="flex items-center gap-3.5">
          <img
            src={developer.profile_image || developer.imageURL || DEFAULT_AVATAR}
            alt={developer.name}
            className="w-12 h-12 rounded-xl object-cover flex-shrink-0 ring-1 ring-zinc-200 dark:ring-white/10"
            onError={(e) => { e.target.src = DEFAULT_AVATAR; }}
          />
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-sm text-zinc-900 dark:text-white truncate group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
              {developer.name || developer.username}
            </p>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs truncate font-mono">
              @{developer.username}
            </p>
            {developer.short_intro && (
              <p className="text-zinc-500 text-xs truncate mt-0.5">{developer.short_intro}</p>
            )}
          </div>
          {developer.open_to_collaborate && (
            <span className="ml-auto flex-shrink-0 px-2 py-0.5 bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[10px] font-mono font-semibold rounded-md border border-brand-500/20">
              Open
            </span>
          )}
        </div>
      </SpotlightCard>
    </Link>
  );
}

function TagChip({ tag }) {
  return (
    <Link
      to={`/projects?tag=${encodeURIComponent(tag.name)}`}
      className="flex items-center gap-2 px-4 py-2 surface-card rounded-xl hover:border-brand-500/50 hover:text-brand-600 dark:hover:text-brand-400 transition-all text-zinc-700 dark:text-zinc-300 text-xs font-mono"
    >
      <span className="text-brand-500">#</span>
      <span>{tag.name}</span>
      {tag.project_count != null && (
        <span className="text-zinc-400 text-[11px]">({tag.project_count})</span>
      )}
    </Link>
  );
}

const TABS = [
  { key: 'projects', label: 'Projects', icon: IconProjects },
  { key: 'developers', label: 'Developers', icon: IconDevelopers },
  { key: 'tags', label: 'Tags', icon: Hash },
];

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
    <PageShell className="min-h-[75vh] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <IconBadge tone="cyan" size="lg">
            <IconSearchTech className="w-6 h-6" />
          </IconBadge>
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-cyan-600 dark:text-cyan-400">
              SYS.INDEX // GLOBAL QUERY
            </span>
            <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
              Search DevSearch
            </h1>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="relative">
            <SearchIcon className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Search projects, developers, or technology stacks..."
              className="w-full pl-12 pr-28 py-4 bg-white dark:bg-obsidian-900 border border-zinc-200 dark:border-white/10 rounded-2xl text-zinc-900 dark:text-white placeholder-zinc-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 text-sm shadow-sm transition-all"
              autoFocus
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded-xl transition-all font-semibold text-xs shadow-sm active:scale-[0.97]"
            >
              Search
            </button>
          </div>
        </form>

        {query && !loading && (
          <p className="text-zinc-500 dark:text-zinc-400 text-xs font-mono">
            Results for <span className="text-zinc-900 dark:text-white font-semibold">"{query}"</span>
            {' '}— {tabCounts.projects} projects, {tabCounts.developers} developers, {tabCounts.tags} tags
          </p>
        )}

        {query && (
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100/80 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/[0.06]">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                    active
                      ? 'text-zinc-950 dark:text-white'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="search-active-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-obsidian-800 border border-zinc-200/80 dark:border-white/10 shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-brand-500' : ''}`} />
                    <span>{tab.label}</span>
                    {tabCounts[tab.key] > 0 && (
                      <span className="ml-0.5 text-[10px] font-mono bg-zinc-200/80 dark:bg-white/10 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.2 rounded-md">
                        {tabCounts[tab.key]}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[...Array(4)].map((_, i) => <LoadingSkeleton key={i} />)}
          </div>
        )}

        {error && <p className="text-rose-500 text-center py-8 text-sm">{error}</p>}

        {!loading &&
          !error &&
          query &&
          query.length >= 2 &&
          tabCounts.projects === 0 &&
          tabCounts.developers === 0 &&
          tabCounts.tags === 0 && (
            <EmptyState
              icon={SearchIcon}
              title="No matching records"
              description="Try another keyword or enter at least 2 characters."
            />
          )}

        {!loading && !error && query && (
          <>
            {activeTab === 'projects' &&
              (results.projects.length === 0 ? (
                <p className="text-zinc-500 text-center py-12 text-sm">No matching projects found.</p>
              ) : (
                <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {results.projects.map((p) => (
                    <StaggerItem key={p.id}>
                      <ProjectCard project={p} />
                    </StaggerItem>
                  ))}
                </StaggerGrid>
              ))}

            {activeTab === 'developers' &&
              (results.developers.length === 0 ? (
                <p className="text-zinc-500 text-center py-12 text-sm">No matching developers found.</p>
              ) : (
                <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {results.developers.map((d) => (
                    <StaggerItem key={d.id}>
                      <DeveloperCard developer={d} />
                    </StaggerItem>
                  ))}
                </StaggerGrid>
              ))}

            {activeTab === 'tags' &&
              (results.tags.length === 0 ? (
                <p className="text-zinc-500 text-center py-12 text-sm">No matching tags found.</p>
              ) : (
                <div className="flex flex-wrap gap-2.5">
                  {results.tags.map((t) => (
                    <TagChip key={t.id} tag={t} />
                  ))}
                </div>
              ))}
          </>
        )}

        {!query && !loading && (
          <EmptyState
            icon={Compass}
            title="Discover the DevSearch index"
            description="Search across published projects, developer profiles, and technology stack tags."
          />
        )}
      </div>
    </PageShell>
  );
}
