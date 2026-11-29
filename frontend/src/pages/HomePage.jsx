import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Users,
  FolderGit2,
  GitPullRequest,
  Star,
  MessageSquare,
  Heart,
  Code2,
  Globe,
  TrendingUp,
  Search,
  Terminal,
  Activity,
  ArrowUpRight,
} from 'lucide-react';
import api from '../services/api';
import { ProjectSkeleton, DeveloperSkeleton } from '../components/common/LoadingSkeleton';
import {
  PageShell,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
  AnimatedCounter,
  EASE_OUT_EXPO,
} from '../components/common/MotionPrimitives';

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

  return (
    <PageShell className="space-y-24 pb-16">
      {/* ── Asymmetric Studio Hero ─────────────────────────────────── */}
      <section className="relative pt-12 md:pt-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy & CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/80 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500" />
                </span>
                <span>DEVSEARCH 2.0 // BUILDER NETWORK</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-tight text-zinc-900 dark:text-white leading-[1.06]">
                Ship software that{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-500 via-emerald-400 to-cyanpulse-400">
                  speaks for itself.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed">
                Publish open-source builds with architecture docs, sync live GitHub activity,
                and assemble high-craft engineering teams in real time.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/projects"
                  className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm shadow-lg shadow-brand-500/20 inline-flex items-center gap-2 transition-all active:scale-[0.98] group"
                >
                  <span>Explore Projects</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link
                  to="/collaborations"
                  className="px-5 py-3 rounded-xl surface-card hover:border-brand-500/40 text-zinc-800 dark:text-zinc-200 font-semibold text-sm inline-flex items-center gap-2 transition-all active:scale-[0.98]"
                >
                  <GitPullRequest className="w-4 h-4 text-brand-500" />
                  <span>Collaboration Hub</span>
                </Link>

                <Link
                  to="/search"
                  className="px-4 py-3 rounded-xl surface-card hover:border-zinc-300 dark:hover:border-white/20 text-zinc-600 dark:text-zinc-300 font-semibold text-sm inline-flex items-center gap-2 transition-all"
                  title="Search Platform"
                >
                  <Search className="w-4 h-4" />
                  <span className="hidden sm:inline">Search</span>
                </Link>
              </div>

              {/* Trending Tech Strip */}
              {topTags.length > 0 && (
                <div className="pt-3 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mr-1 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-brand-500" />
                    Trending:
                  </span>
                  {topTags.slice(0, 7).map((tag) => (
                    <Link
                      key={tag.name}
                      to={`/projects?tag=${encodeURIComponent(tag.name)}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/[0.07] text-[11px] font-mono text-zinc-700 dark:text-zinc-300 hover:border-brand-500/50 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                    >
                      <span className="text-brand-500/80">#</span>
                      {tag.name}
                    </Link>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Right Interactive Live Telemetry Studio Card */}
            <motion.div
              initial={{ opacity: 0, y: 22, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1, ease: EASE_OUT_EXPO }}
              className="lg:col-span-5"
            >
              <div className="relative rounded-2xl surface-elevated p-5 sm:p-6 overflow-hidden">
                <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-brand-500/15 blur-3xl pointer-events-none" />

                {/* Terminal Chrome Bar */}
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-zinc-200/80 dark:border-white/[0.07]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                    <span className="ml-2 text-[11px] font-mono text-zinc-400">network.telemetry</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-brand-600 dark:text-brand-400 px-2 py-0.5 rounded-md bg-brand-500/10 border border-brand-500/20">
                    <Activity className="w-3 h-3" /> LIVE
                  </span>
                </div>

                {/* Live Stats 2x2 Grid */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      value: stats?.total_projects,
                      label: 'Projects Published',
                      icon: FolderGit2,
                      accent: 'text-brand-500 dark:text-brand-400',
                      bg: 'bg-brand-500/10',
                    },
                    {
                      value: stats?.total_developers,
                      label: 'Active Builders',
                      icon: Users,
                      accent: 'text-cyanpulse-500 dark:text-cyanpulse-400',
                      bg: 'bg-cyanpulse-500/10',
                    },
                    {
                      value: stats?.open_collaborations,
                      label: 'Open Roles',
                      icon: GitPullRequest,
                      accent: 'text-amber-500 dark:text-amber-400',
                      bg: 'bg-amber-500/10',
                    },
                    {
                      value: stats?.total_likes,
                      label: 'Appreciations',
                      icon: Heart,
                      accent: 'text-rose-500 dark:text-rose-400',
                      bg: 'bg-rose-500/10',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-4 rounded-xl bg-zinc-50/90 dark:bg-obsidian-950/70 border border-zinc-200/70 dark:border-white/[0.06] space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className={`w-8 h-8 rounded-lg ${item.bg} ${item.accent} flex items-center justify-center`}>
                          <item.icon className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-mono text-zinc-400">SYNC</span>
                      </div>
                      <div>
                        <p className="font-display text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">
                          <AnimatedCounter value={item.value} />
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{item.label}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick Command Snippet */}
                <div className="mt-4 p-3 rounded-xl bg-zinc-900 dark:bg-obsidian-950 border border-zinc-800 dark:border-white/[0.06] flex items-center justify-between gap-2 text-[11px] font-mono">
                  <div className="flex items-center gap-2 text-zinc-300 truncate">
                    <Terminal className="w-3.5 h-3.5 text-brand-400 flex-shrink-0" />
                    <span className="text-zinc-500">$</span>
                    <span className="truncate">devsearch --discover --open-source</span>
                  </div>
                  <Link
                    to="/feed"
                    className="text-brand-400 hover:text-brand-300 flex items-center gap-0.5 flex-shrink-0"
                  >
                    Feed <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Featured Projects Showcase ─────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-widest mb-1.5">
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>Featured Builds</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
              Top-Rated Developer Projects
            </h2>
          </div>
          <Link
            to="/projects"
            className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-brand-600 dark:hover:text-brand-400 flex items-center gap-1.5 group flex-shrink-0 px-3.5 py-2 rounded-xl surface-card"
          >
            <span>All projects</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => <ProjectSkeleton key={i} />)}
          </div>
        ) : featuredProjects.length > 0 ? (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProjects.map((project) => (
              <StaggerItem key={project.id}>
                <SpotlightCard className="rounded-2xl h-full group">
                  <div className="relative aspect-video bg-obsidian-950 overflow-hidden">
                    <Link to={`/projects/${project.id}`} className="block w-full h-full">
                      <img
                        src={project.featured_image || '/static/images/default.jpg'}
                        alt={project.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                        onError={(e) => { e.target.src = '/static/images/default.jpg'; }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-obsidian-950/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                    </Link>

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
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Link
                          to={project.owner?.id ? `/profile/${project.owner.id}` : '#'}
                          className="flex items-center gap-2 hover:opacity-80 min-w-0"
                        >
                          <img
                            src={project.owner?.profile_image || '/static/images/profiles/user-default.png'}
                            alt={project.owner?.name || 'Owner'}
                            className="w-5 h-5 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-white/15"
                            onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                          />
                          <span className="text-xs text-zinc-600 dark:text-zinc-400 truncate font-medium">
                            {project.owner?.name || project.owner?.username || 'Developer'}
                          </span>
                        </Link>
                        {project.category && (
                          <span className="ml-auto text-[10px] px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 font-mono font-semibold whitespace-nowrap">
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
                        {project.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="pt-4 flex flex-wrap items-center gap-1.5 border-t border-zinc-200/70 dark:border-white/[0.06] mt-4">
                      {project.tags?.slice(0, 3).map((tag) => (
                        <span
                          key={tag.id || tag.name}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200/70 dark:border-white/[0.06] text-zinc-700 dark:text-zinc-300 font-mono"
                        >
                          {tag.name}
                        </span>
                      ))}
                      <span className="ml-auto text-[11px] font-mono text-zinc-400 flex items-center gap-1">
                        <Heart className="w-3 h-3 text-rose-400" /> {project.likes_count || 0}
                      </span>
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </StaggerGrid>
        ) : (
          <div className="text-center py-14 rounded-2xl surface-card">
            <p className="text-zinc-500 dark:text-zinc-400 text-sm">No projects published yet.</p>
          </div>
        )}
      </section>

      {/* ── Bento Capabilities Section ─────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-widest mb-1.5">
              <Code2 className="w-3.5 h-3.5" />
              <span>Architecture</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
              Built for Modern Engineering Teams
            </h2>
          </div>
          <p className="text-zinc-500 dark:text-zinc-400 text-sm max-w-md">
            Every workflow—from showcasing code to recruiting collaborators and tracking engagement—lives inside one cohesive workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
          {/* Bento Card 1: Portfolio Showcase (3 cols) */}
          <SpotlightCard className="md:col-span-3 rounded-2xl p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="w-10 h-10 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-500 flex items-center justify-center">
                <FolderGit2 className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.05] text-zinc-500">
                01 / SHOWCASE
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white mb-2">
              Rich Portfolio &amp; Architecture Docs
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed mb-5">
              Publish projects with multi-screenshot galleries, live deployments, repository links, and technical markdown notes.
            </p>
            <div className="mt-auto p-3.5 rounded-xl bg-zinc-50 dark:bg-obsidian-950/80 border border-zinc-200/70 dark:border-white/[0.06] flex items-center justify-between text-[11px] font-mono">
              <span className="text-zinc-600 dark:text-zinc-300">README.md • Architecture</span>
              <span className="text-brand-500">98% upvote ratio</span>
            </div>
          </SpotlightCard>

          {/* Bento Card 2: Collaboration Hub (3 cols) */}
          <SpotlightCard className="md:col-span-3 rounded-2xl p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="w-10 h-10 rounded-xl bg-cyanpulse-500/10 border border-cyanpulse-500/20 text-cyanpulse-500 flex items-center justify-center">
                <GitPullRequest className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.05] text-zinc-500">
                02 / TEAMS
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white mb-2">
              Structured Collaboration Hub
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed mb-5">
              Post targeted contributor roles, review incoming developer pitches, and manage team applications seamlessly.
            </p>
            <div className="mt-auto flex flex-wrap gap-1.5">
              {['Full-Stack', 'AI / ML', 'Frontend', 'DevOps', 'UI/UX'].map((r) => (
                <span key={r} className="text-[10px] font-mono px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200/70 dark:border-white/[0.06] text-zinc-700 dark:text-zinc-300">
                  {r}
                </span>
              ))}
            </div>
          </SpotlightCard>

          {/* Bento Card 3: Real-Time Messaging (2 cols) */}
          <SpotlightCard className="md:col-span-2 rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center mb-4">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white mb-1.5">
              WebSocket Messaging
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Instant direct messages and live notification alerts powered by Django Channels.
            </p>
          </SpotlightCard>

          {/* Bento Card 4: GitHub Sync (2 cols) */}
          <SpotlightCard className="md:col-span-2 rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mb-4">
              <Globe className="w-5 h-5" />
            </div>
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white mb-1.5">
              GitHub Sync
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Connect your GitHub handle to surface top repositories, stars, forks, and language metrics automatically.
            </p>
          </SpotlightCard>

          {/* Bento Card 5: Analytics (2 cols) */}
          <SpotlightCard className="md:col-span-2 rounded-2xl p-6">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 flex items-center justify-center mb-4">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white mb-1.5">
              Engagement Telemetry
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Monitor votes, likes, bookmarks, and profile strength from your dedicated analytics cockpit.
            </p>
          </SpotlightCard>
        </div>
      </section>

      {/* ── Active Developers Grid ─────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-widest mb-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>Community</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white tracking-tight">
              Active Developers
            </h2>
          </div>
          <Link
            to="/developers"
            className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-brand-600 dark:hover:text-brand-400 flex items-center gap-1.5 group flex-shrink-0 px-3.5 py-2 rounded-xl surface-card"
          >
            <span>Browse directory</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[...Array(6)].map((_, i) => <DeveloperSkeleton key={i} />)}
          </div>
        ) : featuredDevs.length > 0 ? (
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredDevs.map((dev) => (
              <StaggerItem key={dev.id}>
                <Link to={`/profile/${dev.id}`} className="block h-full">
                  <SpotlightCard className="rounded-2xl p-5 h-full group">
                    <div className="flex items-start gap-4">
                      <div className="relative flex-shrink-0">
                        <img
                          src={dev.profile_image || '/static/images/profiles/user-default.png'}
                          alt={dev.name}
                          className="w-14 h-14 rounded-2xl object-cover ring-1 ring-zinc-200 dark:ring-white/10"
                          onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                        />
                        {dev.open_to_collaborate && (
                          <span
                            title="Open to Collaborate"
                            className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-brand-500 ring-2 ring-white dark:ring-obsidian-900"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display font-bold text-base text-zinc-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors truncate">
                            {dev.name || dev.username}
                          </h3>
                          {dev.open_to_collaborate && (
                            <span className="flex-shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                              Open
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 font-mono">@{dev.username}</p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 line-clamp-2 leading-relaxed">
                          {dev.short_intro && dev.short_intro !== 'This is a default bio. User has not added a bio yet.'
                            ? dev.short_intro
                            : dev.bio || 'Software developer building on DevSearch.'}
                        </p>
                        {dev.skills?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {dev.skills.slice(0, 3).map((sk) => (
                              <span
                                key={sk.id || sk.name}
                                className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200/60 dark:border-white/[0.06] text-zinc-600 dark:text-zinc-400 font-mono"
                              >
                                {sk.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </SpotlightCard>
                </Link>
              </StaggerItem>
            ))}
          </StaggerGrid>
        ) : (
          <div className="text-center py-12 rounded-2xl surface-card">
            <p className="text-zinc-500 dark:text-zinc-400 text-sm">No developers found yet.</p>
          </div>
        )}
      </section>

      {/* ── Architectural CTA Banner ───────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-obsidian-900 dark:bg-obsidian-900 border border-zinc-800 dark:border-white/10 p-10 md:p-16 text-center shadow-2xl">
          <div className="absolute inset-0 bg-dot-matrix opacity-40 pointer-events-none" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[540px] h-[220px] bg-brand-500/20 blur-[100px] pointer-events-none" />

          <div className="relative z-10 max-w-xl mx-auto space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] font-mono text-brand-400">
              START BUILDING
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Ready to Build in Public?
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
              Join {stats?.total_developers ? `${stats.total_developers}+` : 'fellow'} developers.
              Showcase your engineering craft, find collaborators, and ship faster together.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to="/register"
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-brand-500 hover:bg-brand-400 text-obsidian-950 font-bold text-sm transition-all shadow-lg shadow-brand-500/25 active:scale-[0.98]"
              >
                Create Free Account
              </Link>
              <Link
                to="/projects"
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-white font-semibold text-sm border border-white/10 transition-all inline-flex items-center justify-center gap-1.5"
              >
                <span>Browse Projects</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
