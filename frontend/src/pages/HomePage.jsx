import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Users,
  FolderGit2,
  GitPullRequest,
  Zap,
  Star,
  MessageSquare,
  Heart,
  Shield,
  Code2,
  Globe,
  TrendingUp,
  Search,
} from 'lucide-react';
import api from '../services/api';
import { ProjectSkeleton, DeveloperSkeleton } from '../components/common/LoadingSkeleton';

function StatCard({ value, label, icon: Icon, color = 'brand' }) {
  const colors = {
    brand: 'text-brand-500',
    emerald: 'text-emerald-500',
    amber: 'text-amber-500',
    indigo: 'text-indigo-400',
  };
  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
      <div className={`w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0 ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className={`text-2xl font-bold font-mono ${colors[color]}`}>{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [featuredProjects, setFeaturedProjects] = useState([]);
  const [featuredDevs, setFeaturedDevs] = useState([]);
  const [stats, setStats] = useState(null);
  const [topTags, setTopTags] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [projRes, devRes, statsRes] = await Promise.allSettled([
          api.get('/v1/projects/?ordering=-vote_total'),
          api.get('/v1/users/profiles/'),
          api.get('/v1/stats/'),
        ]);

        if (projRes.status === 'fulfilled') {
          const list = Array.isArray(projRes.value.data)
            ? projRes.value.data
            : projRes.value.data.results || [];
          setFeaturedProjects(list.slice(0, 6));
        }

        if (devRes.status === 'fulfilled') {
          const list = Array.isArray(devRes.value.data)
            ? devRes.value.data
            : devRes.value.data.results || [];
          setFeaturedDevs(list.slice(0, 6));
        }

        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value.data);
          setTopTags(statsRes.value.data.top_tags || []);
        }
      } catch (err) {
        console.error('Error fetching home data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const fmtNum = (n) => {
    if (!n && n !== 0) return '…';
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k+`;
    return String(n);
  };

  return (
    <div className="space-y-20 pb-16">

      {/* ── Hero ────────────────────────────────────────── */}
      <section className="relative pt-14 md:pt-24 overflow-hidden">
        {/* Background glows */}
        <div className="absolute inset-0 pointer-events-none -z-10">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/4 w-[600px] h-[600px] bg-brand-600/10 rounded-full blur-3xl" />
          <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-indigo-500/8 rounded-full blur-3xl" />
          <div className="absolute top-1/2 right-1/4 w-64 h-64 bg-sky-500/8 rounded-full blur-3xl" />
        </div>

        <div className="max-w-5xl mx-auto text-center space-y-7 px-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-brand-600 dark:text-brand-400 font-semibold shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>DevSearch 2.0 — Next-Gen Developer Platform</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
            Where Developers{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-500 via-indigo-500 to-sky-400 dark:from-brand-400 dark:via-indigo-300 dark:to-sky-300">
              Build, Connect,
            </span>
            {' '}&amp; Ship Together.
          </h1>

          <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Showcase your open-source projects, sync GitHub contributions, join ambitious collaboration teams,
            and connect with top engineers worldwide.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to="/projects"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 transition-all group"
            >
              <span>Explore Projects</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            <Link
              to="/collaborations"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 font-semibold text-sm flex items-center justify-center gap-2 transition-all"
            >
              <GitPullRequest className="w-4 h-4 text-brand-500" />
              <span>Collaboration Hub</span>
            </Link>

            <Link
              to="/search"
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 font-semibold text-sm flex items-center justify-center gap-2 transition-all"
            >
              <Search className="w-4 h-4 text-slate-500" />
              <span>Search</span>
            </Link>
          </div>

          {/* Live Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto pt-6">
            <StatCard value={fmtNum(stats?.total_projects)} label="Projects Published" icon={FolderGit2} color="brand" />
            <StatCard value={fmtNum(stats?.total_developers)} label="Developers" icon={Users} color="emerald" />
            <StatCard value={fmtNum(stats?.open_collaborations)} label="Open Collabs" icon={GitPullRequest} color="amber" />
            <StatCard value={fmtNum(stats?.total_likes)} label="Project Likes" icon={Heart} color="indigo" />
          </div>
        </div>
      </section>

      {/* ── Popular Tech Tags ────────────────────────────── */}
      {topTags.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-5">
            <TrendingUp className="w-4 h-4 text-brand-500" />
            <h2 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Trending Technologies
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {topTags.map((tag) => (
              <Link
                key={tag.name}
                to={`/projects?tag=${encodeURIComponent(tag.name)}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 font-mono hover:border-brand-500 hover:text-brand-500 transition-all"
              >
                <span className="text-slate-400 dark:text-slate-500">#</span>{tag.name}
                <span className="ml-0.5 text-[10px] text-slate-400 dark:text-slate-600">
                  ({tag.usage})
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Featured Projects ───────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-500 dark:text-brand-400 uppercase tracking-wider mb-1">
              <FolderGit2 className="w-3.5 h-3.5" />
              Showcase
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Top-Rated Developer Projects
            </h2>
          </div>
          <Link
            to="/projects"
            className="text-sm font-semibold text-brand-500 dark:text-brand-400 hover:text-brand-600 flex items-center gap-1 group flex-shrink-0"
          >
            <span>View all</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => <ProjectSkeleton key={i} />)}
          </div>
        ) : featuredProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProjects.map((project) => (
              <div
                key={project.id}
                className="group bg-white dark:bg-slate-900/60 hover:dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500/40 rounded-2xl overflow-hidden transition-all duration-200 flex flex-col shadow-sm"
              >
                <div className="relative aspect-video bg-slate-950 overflow-hidden">
                  <Link to={`/projects/${project.id}`}>
                    <img
                      src={project.featured_image || '/static/images/default.jpg'}
                      alt={project.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => { e.target.src = '/static/images/default.jpg'; }}
                    />
                  </Link>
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
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Link to={project.owner?.id ? `/profile/${project.owner.id}` : '#'} className="flex items-center gap-2 hover:opacity-80">
                        <img
                          src={project.owner?.profile_image || '/static/images/profiles/user-default.png'}
                          alt={project.owner?.name || 'Owner'}
                          className="w-5 h-5 rounded-full object-cover"
                          onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                        />
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                          {project.owner?.name || project.owner?.username || 'Developer'}
                        </span>
                      </Link>
                      {project.category && (
                        <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-500 font-semibold whitespace-nowrap">
                          {project.category.name}
                        </span>
                      )}
                    </div>

                    <Link to={`/projects/${project.id}`} className="block">
                      <h3 className="font-semibold text-lg text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors line-clamp-1">
                        {project.title}
                      </h3>
                    </Link>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {project.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="pt-4 flex flex-wrap gap-1.5 border-t border-slate-100 dark:border-slate-800/80 mt-4">
                    {project.tags?.slice(0, 4).map((tag) => (
                      <span
                        key={tag.id || tag.name}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono"
                      >
                        {tag.name}
                      </span>
                    ))}
                    <span className="ml-auto text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
                      <Heart className="w-3 h-3" /> {project.likes_count || 0}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
            <p className="text-slate-500 dark:text-slate-400 text-sm">No projects published yet.</p>
          </div>
        )}
      </section>

      {/* ── Platform Features / How it Works ───────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-500 dark:text-brand-400 uppercase tracking-wider mb-2">
            <Zap className="w-3.5 h-3.5" />
            Platform Features
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Everything You Need to Stand Out
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-2 max-w-xl mx-auto">
            DevSearch 2.0 brings together portfolio showcase, real-time collaboration, and community
            engagement — all in one place.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: FolderGit2,
              color: 'bg-brand-500/10 text-brand-500',
              title: 'Portfolio Showcase',
              desc: 'Publish projects with screenshots, demo links, tech stack tags, and category classification. Auto-generate cover banners.',
            },
            {
              icon: GitPullRequest,
              color: 'bg-emerald-500/10 text-emerald-500',
              title: 'Collaboration Hub',
              desc: 'Post open roles — frontend, backend, AI/ML, DevOps, mobile, designer. Apply and manage applicants in one place.',
            },
            {
              icon: MessageSquare,
              color: 'bg-indigo-500/10 text-indigo-400',
              title: 'Real-Time Messaging',
              desc: 'WebSocket-powered direct messages and notification system. Instant delivery with read receipts and unread badges.',
            },
            {
              icon: Globe,
              color: 'bg-sky-500/10 text-sky-400',
              title: 'GitHub Integration',
              desc: 'Sync your GitHub profile to display contribution graphs, top repositories, and language statistics automatically.',
            },
            {
              icon: TrendingUp,
              color: 'bg-amber-500/10 text-amber-500',
              title: 'Developer Analytics',
              desc: 'Track views, likes, votes, comments, and bookmark trends across all your projects with breakdown dashboards.',
            },
            {
              icon: Shield,
              color: 'bg-rose-500/10 text-rose-500',
              title: 'Community Feed',
              desc: 'Follow developers, see their latest releases, and discover trending projects across the community.',
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className="p-6 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 hover:border-brand-500/30 transition-all group shadow-sm"
            >
              <div className={`w-10 h-10 rounded-xl ${feat.color} flex items-center justify-center mb-4`}>
                <feat.icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-2 group-hover:text-brand-500 transition-colors">
                {feat.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Featured Developers ─────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-brand-500 dark:text-brand-400 uppercase tracking-wider mb-1">
              <Users className="w-3.5 h-3.5" />
              Community
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Active Developers
            </h2>
          </div>
          <Link
            to="/developers"
            className="text-sm font-semibold text-brand-500 dark:text-brand-400 hover:text-brand-600 flex items-center gap-1 group flex-shrink-0"
          >
            <span>Browse all</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => <DeveloperSkeleton key={i} />)}
          </div>
        ) : featuredDevs.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredDevs.map((dev) => (
              <Link
                key={dev.id}
                to={`/profile/${dev.id}`}
                className="bg-white dark:bg-slate-900/60 hover:dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500/40 rounded-2xl p-5 transition-all group shadow-sm flex items-center gap-4"
              >
                <img
                  src={dev.profile_image || '/static/images/profiles/user-default.png'}
                  alt={dev.name}
                  className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 flex-shrink-0"
                  onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors truncate">
                      {dev.name || dev.username}
                    </h3>
                    {dev.open_to_collaborate && (
                      <span className="flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold">
                        Open
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-mono">@{dev.username}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {dev.short_intro && dev.short_intro !== 'This is a default bio. User has not added a bio yet.'
                      ? dev.short_intro
                      : dev.bio || 'Software developer building on DevSearch.'}
                  </p>
                  {dev.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {dev.skills.slice(0, 3).map((sk) => (
                        <span key={sk.id || sk.name} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono">
                          {sk.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
            <p className="text-slate-500 dark:text-slate-400 text-sm">No developers found yet.</p>
          </div>
        )}
      </section>

      {/* ── CTA Banner ──────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-500 to-indigo-600 p-10 md:p-14 text-center shadow-xl shadow-brand-500/20">
          <div className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute -top-10 -right-10 w-72 h-72 bg-white rounded-full blur-3xl" />
            <div className="absolute -bottom-10 -left-10 w-56 h-56 bg-white rounded-full blur-3xl" />
          </div>
          <Code2 className="w-10 h-10 text-white/60 mx-auto mb-4" />
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
            Ready to Build in Public?
          </h2>
          <p className="text-brand-100 text-sm sm:text-base max-w-lg mx-auto mb-7 leading-relaxed">
            Join {fmtNum(stats?.total_developers)} developers. Post your projects, find collaborators, and ship faster together.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/register"
              className="px-7 py-3 rounded-xl bg-white hover:bg-slate-100 text-brand-700 font-bold text-sm transition-all shadow-lg"
            >
              Create Free Account
            </Link>
            <Link
              to="/projects"
              className="px-7 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/20 transition-all"
            >
              Browse Projects →
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
