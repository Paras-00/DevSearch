import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Star,
  Heart,
  TrendingUp,
  ArrowUpRight,
  GitBranch,
  Radio,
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
import {
  IconBadge,
  IconProjects,
  IconDevelopers,
  IconCollab,
  IconTelemetry,
  IconMessages,
  IconGithubTech,
  IconTerminalTech,
  IconSearchTech,
  IconSparkTech,
} from '../components/common/TechIcons';

export default function HomePage() {
  const navigate = useNavigate();
  const [featuredProjects, setFeaturedProjects] = useState([]);
  const [featuredDevs, setFeaturedDevs] = useState([]);
  const [stats, setStats] = useState(null);
  const [topTags, setTopTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [heroSearch, setHeroSearch] = useState('');
  const [studioTab, setStudioTab] = useState('metrics'); // 'metrics' | 'json'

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

  const handleHeroSearch = (e) => {
    e.preventDefault();
    if (heroSearch.trim()) {
      navigate(`/search?q=${encodeURIComponent(heroSearch.trim())}`);
    } else {
      navigate('/search');
    }
  };

  return (
    <PageShell className="space-y-24 pb-16">
      {/* ── Tech Studio Asymmetric Hero ────────────────────────────── */}
      <section className="relative pt-10 md:pt-16 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full surface-card text-[11px] font-mono text-slate-700 dark:text-slate-300">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500" />
                </span>
                <span className="tracking-wider">DEVSEARCH // v2.0 ENGINE ONLINE</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.06]">
                Ship software that{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-600 via-blue-600 to-violet-600 dark:from-cyan-300 dark:via-sky-400 dark:to-violet-400">
                  speaks for itself.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Publish open-source builds with architecture docs, sync live GitHub repositories,
                and assemble high-craft engineering teams in real time.
              </p>

              {/* Inline Terminal Quick Search */}
              <form onSubmit={handleHeroSearch} className="max-w-xl">
                <div className="relative flex items-center surface-card rounded-2xl p-1.5 focus-within:border-cyan-500/60 transition-colors">
                  <span className="pl-3 pr-2 text-cyan-600 dark:text-cyan-400 font-mono text-xs font-bold select-none">
                    $&gt;
                  </span>
                  <input
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="search projects, @developers, #typescript..."
                    className="flex-1 bg-transparent text-xs sm:text-sm font-mono text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none py-2 pr-2"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-cyan-500/15 hover:bg-cyan-600 dark:hover:bg-cyan-500/25 text-white dark:text-cyan-300 border border-slate-800 dark:border-cyan-400/30 text-xs font-mono font-semibold transition-all"
                  >
                    <IconSearchTech className="w-3.5 h-3.5" />
                    <span>Query</span>
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/projects"
                  className="px-6 py-3 rounded-xl btn-aurora font-semibold text-sm inline-flex items-center gap-2 transition-all active:scale-[0.98] group"
                >
                  <IconProjects className="w-4 h-4" />
                  <span>Explore Projects</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </Link>

                <Link
                  to="/collaborations"
                  className="px-5 py-3 rounded-xl surface-card hover:border-cyan-500/40 text-slate-800 dark:text-slate-200 font-semibold text-sm inline-flex items-center gap-2 transition-all active:scale-[0.98]"
                >
                  <IconCollab className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Collaboration Hub</span>
                </Link>
              </div>

              {topTags.length > 0 && (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-cyan-500" />
                    Stack:
                  </span>
                  {topTags.slice(0, 7).map((tag) => (
                    <Link
                      key={tag.name}
                      to={`/projects?tag=${encodeURIComponent(tag.name)}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg surface-card text-[11px] font-mono text-slate-700 dark:text-slate-300 hover:border-cyan-500/50 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
                    >
                      <span className="text-cyan-500">#</span>
                      {tag.name}
                    </Link>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Right Interactive Live Code & Telemetry Studio */}
            <motion.div
              initial={{ opacity: 0, y: 22, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1, ease: EASE_OUT_EXPO }}
              className="lg:col-span-5"
            >
              <div className="relative rounded-2xl surface-elevated beam-top p-5 sm:p-6 overflow-hidden">
                <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -left-24 w-56 h-56 rounded-full bg-violet-500/15 blur-3xl pointer-events-none" />

                {/* Studio Window Header + Interactive Switcher */}
                <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200/80 dark:border-white/[0.08]">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/85" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/85" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/85" />
                    <span className="ml-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      studio.telemetry
                    </span>
                  </div>

                  <div className="flex items-center gap-1 p-0.5 rounded-lg surface-recessed text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => setStudioTab('metrics')}
                      className={`px-2 py-1 rounded-md transition-colors ${
                        studioTab === 'metrics'
                          ? 'bg-cyan-600 text-white font-semibold'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Metrics
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudioTab('json')}
                      className={`px-2 py-1 rounded-md transition-colors ${
                        studioTab === 'json'
                          ? 'bg-cyan-600 text-white font-semibold'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      API.json
                    </button>
                  </div>
                </div>

                {studioTab === 'metrics' ? (
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      {
                        value: stats?.total_projects,
                        label: 'Projects Shipped',
                        icon: IconProjects,
                        tone: 'cyan',
                      },
                      {
                        value: stats?.total_developers,
                        label: 'Active Engineers',
                        icon: IconDevelopers,
                        tone: 'violet',
                      },
                      {
                        value: stats?.open_collaborations,
                        label: 'Open Roles',
                        icon: IconCollab,
                        tone: 'amber',
                      },
                      {
                        value: stats?.total_likes,
                        label: 'Star Likes',
                        icon: IconSparkTech,
                        tone: 'rose',
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <div key={item.label} className="p-4 rounded-xl surface-recessed space-y-2.5">
                          <div className="flex items-center justify-between">
                            <IconBadge tone={item.tone} size="sm">
                              <Icon className="w-4 h-4" />
                            </IconBadge>
                            <span className="text-[10px] font-mono text-slate-400">LIVE</span>
                          </div>
                          <div>
                            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                              <AnimatedCounter value={item.value} />
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#070910] border border-cyan-500/20 font-mono text-[11px] leading-relaxed text-slate-300 overflow-x-auto">
                    <div className="text-slate-500">{'// GET /api/v1/stats/'}</div>
                    <div>{'{'}</div>
                    <div className="pl-4">
                      <span className="text-cyan-400">&quot;status&quot;</span>: <span className="text-emerald-400">&quot;healthy&quot;</span>,
                    </div>
                    <div className="pl-4">
                      <span className="text-cyan-400">&quot;projects&quot;</span>: <span className="text-amber-300">{stats?.total_projects ?? 0}</span>,
                    </div>
                    <div className="pl-4">
                      <span className="text-cyan-400">&quot;developers&quot;</span>: <span className="text-amber-300">{stats?.total_developers ?? 0}</span>,
                    </div>
                    <div className="pl-4">
                      <span className="text-cyan-400">&quot;open_collabs&quot;</span>: <span className="text-amber-300">{stats?.open_collaborations ?? 0}</span>,
                    </div>
                    <div className="pl-4">
                      <span className="text-cyan-400">&quot;websocket&quot;</span>: <span className="text-emerald-400">&quot;wss://active&quot;</span>
                    </div>
                    <div>{'}'}</div>
                  </div>
                )}

                {/* Terminal Command Footer */}
                <div className="mt-4 p-3 rounded-xl bg-[#070910] border border-slate-800 dark:border-cyan-500/15 flex items-center justify-between gap-2 text-[11px] font-mono">
                  <div className="flex items-center gap-2 text-slate-200 truncate">
                    <IconTerminalTech className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <span className="text-slate-500">$</span>
                    <span className="truncate">devsearch --stream --feed</span>
                  </div>
                  <Link
                    to="/feed"
                    className="text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5 flex-shrink-0 font-semibold"
                  >
                    Open Feed <ArrowUpRight className="w-3 h-3" />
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
          <div className="flex items-center gap-3.5">
            <IconBadge tone="cyan" size="md">
              <IconProjects className="w-5 h-5" />
            </IconBadge>
            <div>
              <span className="text-[11px] font-mono font-semibold text-cyan-600 dark:text-cyan-400 uppercase tracking-widest">
                SYS.01 // SHOWCASE
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Top-Rated Developer Projects
              </h2>
            </div>
          </div>
          <Link
            to="/projects"
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-cyan-600 dark:hover:text-cyan-400 flex items-center gap-1.5 group flex-shrink-0 px-3.5 py-2 rounded-xl surface-card"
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
                  <div className="relative aspect-video bg-slate-950 overflow-hidden">
                    <Link to={`/projects/${project.id}`} className="block w-full h-full">
                      <img
                        src={project.featured_image || '/static/images/default.jpg'}
                        alt={project.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                        onError={(e) => { e.target.src = '/static/images/default.jpg'; }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                    </Link>

                    {project.is_featured && (
                      <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-bold flex items-center gap-1 shadow-sm">
                        <Star className="w-3 h-3 fill-slate-950" /> Featured
                      </div>
                    )}
                    {project.vote_ratio > 0 && (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-md border border-cyan-400/25 text-[11px] font-mono font-semibold text-cyan-300 flex items-center gap-1">
                        <Star className="w-3 h-3 fill-cyan-300" />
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
                            className="w-5 h-5 rounded-full object-cover ring-1 ring-slate-200 dark:ring-white/15"
                            onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                          />
                          <span className="text-xs text-slate-600 dark:text-slate-300 truncate font-medium">
                            {project.owner?.name || project.owner?.username || 'Developer'}
                          </span>
                        </Link>
                        {project.category && (
                          <span className="ml-auto text-[10px] px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 font-mono font-semibold whitespace-nowrap">
                            {project.category.name}
                          </span>
                        )}
                      </div>

                      <Link to={`/projects/${project.id}`} className="block">
                        <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors line-clamp-1">
                          {project.title}
                        </h3>
                      </Link>

                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {project.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="pt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 dark:border-white/[0.06] mt-4">
                      {project.tags?.slice(0, 3).map((tag) => (
                        <span
                          key={tag.id || tag.name}
                          className="text-[10px] px-2 py-0.5 rounded-md surface-recessed text-slate-700 dark:text-slate-300 font-mono"
                        >
                          {tag.name}
                        </span>
                      ))}
                      <span className="ml-auto text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Heart className="w-3 h-3 text-rose-500" /> {project.likes_count || 0}
                      </span>
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            ))}
          </StaggerGrid>
        ) : (
          <div className="text-center py-14 rounded-2xl surface-card">
            <p className="text-slate-500 dark:text-slate-400 text-sm">No projects published yet.</p>
          </div>
        )}
      </section>

      {/* ── Techy Bento Capabilities Grid ──────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div className="flex items-center gap-3.5">
            <IconBadge tone="violet" size="md">
              <IconTerminalTech className="w-5 h-5" />
            </IconBadge>
            <div>
              <span className="text-[11px] font-mono font-semibold text-violet-600 dark:text-violet-400 uppercase tracking-widest">
                SYS.02 // ARCHITECTURE
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Engineered for Modern Builders
              </h2>
            </div>
          </div>
          <p className="text-slate-600 dark:text-slate-400 text-sm max-w-md">
            Portfolio specs, WebSocket channels, GitHub repo telemetry, and team recruitment unified in one developer workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
          {/* Card 1: Portfolio + Code Block Preview */}
          <SpotlightCard className="md:col-span-3 rounded-2xl p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 mb-4">
              <IconBadge tone="cyan" size="md">
                <IconProjects className="w-5 h-5" />
              </IconBadge>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-md surface-recessed text-slate-500 dark:text-slate-400">
                MOD.01 // SHOWCASE
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2">
              Rich Portfolio &amp; Architecture Docs
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
              Document system architecture, attach multi-screenshot galleries, and link live deployments alongside source repos.
            </p>
            <div className="mt-auto p-3.5 rounded-xl bg-[#070910] border border-cyan-500/20 font-mono text-[11px] text-slate-300 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-slate-600 select-none">01</span>
                <span><span className="text-violet-400">const</span> <span className="text-cyan-300">release</span> = <span className="text-amber-300">&quot;v2.0.0&quot;</span>;</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-600 select-none">02</span>
                <span><span className="text-violet-400">await</span> <span className="text-emerald-400">devsearch.publish</span>(release);</span>
              </div>
            </div>
          </SpotlightCard>

          {/* Card 2: Collaboration Hub + Branch Micro-UI */}
          <SpotlightCard className="md:col-span-3 rounded-2xl p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4 mb-4">
              <IconBadge tone="violet" size="md">
                <IconCollab className="w-5 h-5" />
              </IconBadge>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-md surface-recessed text-slate-500 dark:text-slate-400">
                MOD.02 // TEAMS
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2">
              Structured Collaboration Hub
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
              Open targeted contributor roles, review incoming developer pitches, and ship faster with verified teammates.
            </p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl surface-recessed">
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-700 dark:text-slate-300">
                <GitBranch className="w-3.5 h-3.5 text-violet-500" />
                <span>feat/collab-match</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Full-Stack', 'AI / ML', 'DevOps'].map((r) => (
                  <span key={r} className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/20">
                    {r}
                  </span>
                ))}
              </div>
            </div>
          </SpotlightCard>

          {/* Card 3: Real-Time WebSockets */}
          <SpotlightCard className="md:col-span-2 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <IconBadge tone="emerald" size="md">
                <IconMessages className="w-5 h-5" />
              </IconBadge>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                <Radio className="w-3 h-3 animate-pulse" /> WSS
              </span>
            </div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1.5">
              WebSocket Channels
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Low-latency direct messaging and real-time notification frames powered by Django Channels.
            </p>
            <div className="mt-auto px-3 py-2 rounded-lg surface-recessed text-[10px] font-mono text-slate-600 dark:text-slate-300 flex items-center justify-between">
              <span>ws://notifications</span>
              <span className="text-emerald-600 dark:text-emerald-400">12ms</span>
            </div>
          </SpotlightCard>

          {/* Card 4: GitHub Sync + Mini Contribution Matrix */}
          <SpotlightCard className="md:col-span-2 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <IconBadge tone="amber" size="md">
                <IconGithubTech className="w-5 h-5" />
              </IconBadge>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">REST SYNC</span>
            </div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1.5">
              GitHub Repository Sync
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Auto-surface public repositories, stars, forks, and primary stack telemetry.
            </p>
            <div className="mt-auto grid grid-cols-10 gap-1 p-2.5 rounded-lg surface-recessed">
              {[2, 4, 1, 3, 4, 2, 0, 3, 4, 2, 1, 3, 4, 2, 3, 1, 4, 3, 2, 4].map((lvl, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 rounded-[3px] ${
                    lvl === 4
                      ? 'bg-emerald-500'
                      : lvl === 3
                      ? 'bg-emerald-500/65'
                      : lvl === 2
                      ? 'bg-cyan-500/45'
                      : lvl === 1
                      ? 'bg-slate-300 dark:bg-white/10'
                      : 'bg-slate-200 dark:bg-white/[0.04]'
                  }`}
                />
              ))}
            </div>
          </SpotlightCard>

          {/* Card 5: Engagement Telemetry + Sparkline Bars */}
          <SpotlightCard className="md:col-span-2 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <IconBadge tone="rose" size="md">
                <IconTelemetry className="w-5 h-5" />
              </IconBadge>
              <span className="text-[10px] font-mono text-rose-600 dark:text-rose-400">+28.4%</span>
            </div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1.5">
              Engagement Telemetry
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Track upvotes, likes, bookmarks, and profile completion from your analytics cockpit.
            </p>
            <div className="mt-auto flex items-end gap-1.5 h-9 px-3 py-2 rounded-lg surface-recessed">
              {[35, 55, 42, 74, 60, 88, 70, 96, 82, 100].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-sm bg-gradient-to-t from-cyan-500 to-violet-500 opacity-85"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* ── Active Developers Grid ─────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-8 gap-4">
          <div className="flex items-center gap-3.5">
            <IconBadge tone="emerald" size="md">
              <IconDevelopers className="w-5 h-5" />
            </IconBadge>
            <div>
              <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                SYS.03 // NETWORK
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Active Developers
              </h2>
            </div>
          </div>
          <Link
            to="/developers"
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-cyan-600 dark:hover:text-cyan-400 flex items-center gap-1.5 group flex-shrink-0 px-3.5 py-2 rounded-xl surface-card"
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
                          className="w-14 h-14 rounded-2xl object-cover ring-1 ring-slate-200 dark:ring-white/15"
                          onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                        />
                        {dev.open_to_collaborate && (
                          <span
                            title="Open to Collaborate"
                            className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0d1018]"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors truncate">
                            {dev.name || dev.username}
                          </h3>
                          {dev.open_to_collaborate && (
                            <span className="flex-shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                              Open
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">@{dev.username}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed">
                          {dev.short_intro && dev.short_intro !== 'This is a default bio. User has not added a bio yet.'
                            ? dev.short_intro
                            : dev.bio || 'Software developer building on DevSearch.'}
                        </p>
                        {dev.skills?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3">
                            {dev.skills.slice(0, 3).map((sk) => (
                              <span
                                key={sk.id || sk.name}
                                className="text-[10px] px-2 py-0.5 rounded-md surface-recessed text-slate-700 dark:text-slate-300 font-mono"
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
            <p className="text-slate-500 dark:text-slate-400 text-sm">No developers found yet.</p>
          </div>
        )}
      </section>

      {/* ── Architectural Studio CTA Banner ────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl banner-studio beam-top p-10 md:p-16 text-center">
          <div className="absolute inset-0 bg-dot-matrix opacity-45 pointer-events-none" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[540px] h-[220px] bg-cyan-500/20 blur-[110px] pointer-events-none" />
          <div className="absolute bottom-0 right-12 w-72 h-40 bg-violet-500/20 blur-[95px] pointer-events-none" />

          <div className="relative z-10 max-w-xl mx-auto space-y-5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.08] border border-cyan-400/25 text-[11px] font-mono text-cyan-300">
              DEPLOY YOUR PROFILE
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Ready to Build in Public?
            </h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Join {stats?.total_developers ? `${stats.total_developers}+` : 'fellow'} engineers.
              Showcase your architecture, recruit collaborators, and ship faster together.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to="/register"
                className="w-full sm:w-auto px-7 py-3 rounded-xl btn-aurora font-bold text-sm transition-all active:scale-[0.98]"
              >
                Create Free Account
              </Link>
              <Link
                to="/projects"
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-white font-semibold text-sm border border-white/15 transition-all inline-flex items-center justify-center gap-1.5"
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
