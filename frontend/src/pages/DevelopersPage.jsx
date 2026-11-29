import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
import {
  PageShell,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
  EmptyState,
} from '../components/common/MotionPrimitives';
import { IconBadge, IconDevelopers, IconSearchTech } from '../components/common/TechIcons';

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
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header & Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-4">
          <IconBadge tone="emerald" size="lg">
            <IconDevelopers className="w-6 h-6" />
          </IconBadge>
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              SYS.NETWORK // ENGINEERS
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
              Developer Directory
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              {loading
                ? 'Loading builders…'
                : `${developers.length} developer${developers.length !== 1 ? 's' : ''} — connect with engineers and open-source contributors.`}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
          <div className="relative">
            <ArrowUpDown className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <select
              value={sortBy}
              onChange={handleSortChange}
              aria-label="Sort developers"
              className="w-full sm:w-44 bg-white dark:bg-obsidian-900 text-xs font-medium text-zinc-900 dark:text-zinc-200 pl-9 pr-3 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-brand-500 transition-all"
            >
              <option value="">Featured Builders</option>
              <option value="-followers">Most Followers</option>
              <option value="-projects">Most Projects</option>
              <option value="-created">Recently Joined</option>
            </select>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2 flex-1 sm:w-72">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                placeholder="Name, skill, location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleToggleOpen}
            className={`flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap ${
              filterOpen
                ? 'bg-brand-500/15 border-brand-500/40 text-brand-600 dark:text-brand-400'
                : 'surface-card text-zinc-600 dark:text-zinc-400 hover:border-brand-500/30 hover:text-brand-500'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            Open to Collaborate
          </motion.button>
        </div>
      </div>

      {/* Grid of Developers */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <DeveloperSkeleton key={i} />)}
        </div>
      ) : developers.length > 0 ? (
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {developers.map((dev) => {
            const loc = cleanLocation(dev.location);
            return (
              <StaggerItem key={dev.id}>
                <SpotlightCard className="rounded-2xl h-full justify-between group">
                  <div>
                    <div className="relative h-24">
                      <Link
                        to={`/profile/${dev.id}`}
                        className="block absolute inset-0 overflow-hidden bg-gradient-to-br from-obsidian-900 via-obsidian-800 to-obsidian-950"
                      >
                        {dev.cover_image ? (
                          <img
                            src={dev.cover_image}
                            alt="cover"
                            className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                        ) : (
                          <div className="absolute inset-0 bg-dot-matrix opacity-70" />
                        )}
                      </Link>

                      {dev.open_to_collaborate && (
                        <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-sm">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-200" />
                          Open to work
                        </div>
                      )}

                      <Link
                        to={`/profile/${dev.id}`}
                        className="absolute -bottom-7 left-5 z-10 block rounded-2xl ring-4 ring-white dark:ring-obsidian-900 shadow-lg bg-obsidian-800"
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
                          <h3 className="font-display font-bold text-lg text-zinc-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors truncate leading-tight">
                            {dev.name || dev.username}
                          </h3>
                        </Link>
                        {dev.is_email_verified && (
                          <ShieldCheck
                            className="w-4 h-4 text-brand-500 flex-shrink-0"
                            title="Verified Developer"
                          />
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
                        <p className="text-xs text-zinc-500 font-mono">@{dev.username}</p>
                        {loc && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {loc}
                          </p>
                        )}
                      </div>

                      <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed mt-3 min-h-[2.25rem]">
                        {cleanIntro(dev)}
                      </p>

                      {dev.skills?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {dev.skills.slice(0, 4).map((skill) => (
                            <span
                              key={skill.id || skill.name}
                              className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.04] text-zinc-700 dark:text-zinc-300 font-mono border border-zinc-200/70 dark:border-white/[0.06]"
                            >
                              {skill.name}
                            </span>
                          ))}
                          {dev.skills.length > 4 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.04] text-zinc-500 font-mono">
                              +{dev.skills.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Actions & Stats */}
                  <div className="px-5 py-3.5 surface-recessed border-x-0 border-b-0 flex items-center justify-between text-xs mt-auto">
                    <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                      {dev.social_github && (
                        <a
                          href={dev.social_github.startsWith('http') ? dev.social_github : `https://github.com/${dev.social_github}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/[0.07] transition-colors"
                          title="GitHub"
                        >
                          <Github className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {dev.social_linkedin && (
                        <a
                          href={dev.social_linkedin.startsWith('http') ? dev.social_linkedin : `https://linkedin.com/in/${dev.social_linkedin}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/[0.07] transition-colors"
                          title="LinkedIn"
                        >
                          <Linkedin className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {dev.social_website && (
                        <a
                          href={dev.social_website}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-200/60 dark:hover:bg-white/[0.07] transition-colors"
                          title="Website"
                        >
                          <Globe className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <span className="flex items-center gap-1 ml-1 font-mono text-[11px]">
                        <Code2 className="w-3.5 h-3.5 text-brand-500" />
                        {dev.projects?.length || 0}
                      </span>
                      <span className="flex items-center gap-1 font-mono text-[11px]">
                        <Users className="w-3.5 h-3.5" />
                        {dev.followers_count || 0}
                      </span>
                    </div>

                    <Link
                      to={`/profile/${dev.id}`}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-white/[0.09] hover:bg-brand-600 dark:hover:bg-brand-600 text-white font-semibold transition-all border border-slate-800 dark:border-white/10"
                    >
                      View Profile
                    </Link>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      ) : (
        <EmptyState
          icon={Users}
          title="No developers found"
          description={
            filterOpen
              ? 'No developers are currently marked as open to collaborate.'
              : 'Try adjusting your search query or filters.'
          }
          action={
            filterOpen && (
              <button
                onClick={handleToggleOpen}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-all"
              >
                Show All Developers
              </button>
            )
          }
        />
      )}
    </PageShell>
  );
}
