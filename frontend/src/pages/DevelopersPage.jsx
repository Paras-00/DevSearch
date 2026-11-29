import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  MapPin,
  Github,
  Linkedin,
  Globe,
  Users,
  CheckCircle2,
  ShieldCheck,
  Code2,
  ArrowUpDown,
} from 'lucide-react';
import api from '../services/api';
import { DeveloperSkeleton } from '../components/common/LoadingSkeleton';

const DEFAULT_INTRO = 'This is a default bio. User has not added a bio yet.';

export default function DevelopersPage() {
  const [developers, setDevelopers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState('');

  const fetchDevelopers = async (searchQuery = '', openOnly = false, ordering = '') => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (openOnly) params.set('open_to_collaborate', 'true');
      if (ordering) params.set('ordering', ordering);
      const qs = params.toString();
      const res = await api.get(`/v1/users/profiles/${qs ? `?${qs}` : ''}`);
      const list = Array.isArray(res.data) ? res.data : res.data.results || [];
      setDevelopers(list);
    } catch (err) {
      console.error('Failed to load developers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevelopers();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchDevelopers(search, filterOpen, sortBy);
  };

  const handleToggleOpen = () => {
    const next = !filterOpen;
    setFilterOpen(next);
    fetchDevelopers(search, next, sortBy);
  };

  const handleSortChange = (e) => {
    const nextSort = e.target.value;
    setSortBy(nextSort);
    fetchDevelopers(search, filterOpen, nextSort);
  };

  const cleanIntro = (dev) => {
    if (dev.short_intro && dev.short_intro.trim() && dev.short_intro !== DEFAULT_INTRO) {
      return dev.short_intro;
    }
    if (dev.bio && dev.bio.trim()) return dev.bio;
    return 'Software developer building on DevSearch.';
  };

  const cleanLocation = (loc) => {
    if (!loc || !loc.trim() || loc.trim() === 'Earth') return null;
    return loc.trim();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">

      {/* Header & Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Developer Directory
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            {loading
              ? 'Loading developers…'
              : `${developers.length} developer${developers.length !== 1 ? 's' : ''} — connect with engineers, open-source contributors, and builders worldwide.`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
          <div className="relative">
            <ArrowUpDown className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
            <select
              value={sortBy}
              onChange={handleSortChange}
              aria-label="Sort developers"
              className="w-full sm:w-44 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-200 pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-brand-500 transition-all"
            >
              <option value="">Featured Builders</option>
              <option value="-followers">Most Followers</option>
              <option value="-projects">Most Projects</option>
              <option value="-created">Recently Joined</option>
            </select>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2 flex-1 sm:w-72">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="Name, skill, location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-200 placeholder-slate-500 pl-10 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold rounded-xl shadow-sm transition-all"
            >
              Search
            </button>
          </form>

          <button
            onClick={handleToggleOpen}
            className={`flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border transition-all whitespace-nowrap ${
              filterOpen
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-emerald-500/30 hover:text-emerald-500'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            Open to Collaborate
          </button>
        </div>
      </div>

      {/* Grid of Developers */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <DeveloperSkeleton key={i} />)}
        </div>
      ) : developers.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {developers.map((dev) => {
            const loc = cleanLocation(dev.location);
            return (
              <div
                key={dev.id}
                className="bg-white dark:bg-slate-900/60 hover:dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500/40 rounded-2xl overflow-hidden transition-all duration-200 flex flex-col justify-between group shadow-sm"
              >
                {/* Cover + Unclipped Overlapping Avatar */}
                <div>
                  <div className="relative h-24">
                    <Link
                      to={`/profile/${dev.id}`}
                      className="block absolute inset-0 overflow-hidden bg-gradient-to-br from-slate-800 via-indigo-950 to-slate-900"
                    >
                      {dev.cover_image ? (
                        <img
                          src={dev.cover_image}
                          alt="cover"
                          className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      ) : (
                        <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px] opacity-25" />
                      )}
                    </Link>

                    {dev.open_to_collaborate && (
                      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/95 text-white text-[10px] font-bold shadow-sm">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Open to work
                      </div>
                    )}

                    {/* Avatar placed outside overflow-hidden cover layer */}
                    <Link
                      to={`/profile/${dev.id}`}
                      className="absolute -bottom-7 left-5 z-10 block rounded-2xl ring-4 ring-white dark:ring-slate-900 shadow-lg bg-slate-800"
                    >
                      <img
                        src={dev.profile_image || '/images/profiles/user-default.png'}
                        alt={dev.name || dev.username}
                        className="w-16 h-16 rounded-2xl object-cover"
                        onError={(e) => { e.target.src = '/images/profiles/user-default.png'; }}
                      />
                    </Link>
                  </div>

                  <div className="pt-10 px-5 pb-4">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Link to={`/profile/${dev.id}`} className="min-w-0">
                        <h3 className="font-semibold text-lg text-slate-900 dark:text-white group-hover:text-brand-500 dark:group-hover:text-brand-400 transition-colors truncate leading-tight">
                          {dev.name || dev.username}
                        </h3>
                      </Link>
                      {dev.is_email_verified && (
                        <ShieldCheck
                          className="w-4 h-4 text-emerald-500 flex-shrink-0"
                          title="Verified Developer"
                        />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
                      <p className="text-xs text-slate-500 font-mono">@{dev.username}</p>
                      {loc && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {loc}
                        </p>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed mt-3 min-h-[2.25rem]">
                      {cleanIntro(dev)}
                    </p>

                    {/* Skills */}
                    {dev.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {dev.skills.slice(0, 4).map((skill) => (
                          <span
                            key={skill.id || skill.name}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono border border-slate-200 dark:border-slate-700/40"
                          >
                            {skill.name}
                          </span>
                        ))}
                        {dev.skills.length > 4 && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                            +{dev.skills.length - 4}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Actions & Stats */}
                <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-950/30 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    {dev.social_github && (
                      <a
                        href={dev.social_github.startsWith('http') ? dev.social_github : `https://github.com/${dev.social_github}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                        title="GitHub"
                      >
                        <Github className="w-4 h-4" />
                      </a>
                    )}
                    {dev.social_linkedin && (
                      <a
                        href={dev.social_linkedin.startsWith('http') ? dev.social_linkedin : `https://linkedin.com/in/${dev.social_linkedin}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                        title="LinkedIn"
                      >
                        <Linkedin className="w-4 h-4" />
                      </a>
                    )}
                    {dev.social_website && (
                      <a
                        href={dev.social_website}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
                        title="Website"
                      >
                        <Globe className="w-4 h-4" />
                      </a>
                    )}
                    <span className="flex items-center gap-1 ml-1 text-slate-500 dark:text-slate-400 font-medium">
                      <Code2 className="w-3.5 h-3.5 text-brand-500" />
                      {dev.projects?.length || 0}
                    </span>
                    <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400 font-medium">
                      <Users className="w-3.5 h-3.5" />
                      {dev.followers_count || 0}
                    </span>
                  </div>

                  <Link
                    to={`/profile/${dev.id}`}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-brand-600 text-white font-semibold transition-all"
                  >
                    View Profile
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/30 space-y-3">
          <Users className="w-10 h-10 text-slate-500 mx-auto" />
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">No developers found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {filterOpen
              ? 'No developers are currently marked as open to collaborate.'
              : 'Try adjusting your search criteria.'}
          </p>
          {filterOpen && (
            <button
              onClick={handleToggleOpen}
              className="mt-2 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold transition-all"
            >
              Show All Developers
            </button>
          )}
        </div>
      )}
    </div>
  );
}
