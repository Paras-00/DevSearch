import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3,
  ThumbsUp,
  Heart,
  Bookmark,
  Users,
  FolderGit2,
  Sparkles,
  CheckCircle2,
  Circle,
  TrendingUp,
  ExternalLink,
  Clock,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  PageShell,
  SpotlightCard,
  AnimatedCounter,
  EASE_OUT_EXPO,
} from '../components/common/MotionPrimitives';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showChecklist, setShowChecklist] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/analytics/me/');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load analytics:', err);
      toast.error(err?.response?.data?.error?.message || 'Could not load developer analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="h-44 rounded-3xl shimmer-block" />
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 rounded-2xl shimmer-block" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-3">
        <BarChart3 className="w-12 h-12 text-zinc-400 mx-auto" />
        <h2 className="font-display text-lg font-bold text-zinc-800 dark:text-zinc-200">No Analytics Available</h2>
        <p className="text-xs text-zinc-500">Please ensure you are signed in to view your dashboard.</p>
      </div>
    );
  }

  const { profile, overview, projects_breakdown, activity_stream } = data;

  const kpis = [
    { label: 'Projects Published', value: overview.total_projects, icon: FolderGit2, color: 'text-cyanpulse-500 bg-cyanpulse-500/10' },
    { label: 'Upvotes Received', value: overview.total_votes, icon: ThumbsUp, color: 'text-brand-500 bg-brand-500/10' },
    { label: 'Avg Vote Ratio', value: overview.avg_vote_ratio, suffix: '%', icon: Sparkles, color: 'text-amber-500 bg-amber-500/10' },
    { label: 'Heart Likes', value: overview.total_likes, icon: Heart, color: 'text-rose-500 bg-rose-500/10' },
    { label: 'Bookmarks', value: overview.total_bookmarks, icon: Bookmark, color: 'text-emerald-500 bg-emerald-500/10' },
    {
      label: `Followers (${overview.following_count} following)`,
      value: overview.followers_count,
      icon: Users,
      color: 'text-zinc-700 dark:text-zinc-200 bg-zinc-500/10',
    },
  ];

  return (
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Executive Telemetry Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-obsidian-900 border border-zinc-800 dark:border-white/10 text-white p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="absolute inset-0 bg-dot-matrix opacity-40 pointer-events-none" />
        <div className="absolute -top-24 right-10 w-72 h-72 rounded-full bg-brand-500/15 blur-[100px] pointer-events-none" />

        <div className="relative z-10 flex items-center gap-4">
          <img
            src={user?.profile_image || '/static/images/profiles/user-default.png'}
            alt={profile.name || profile.username}
            className="w-16 h-16 rounded-2xl object-cover ring-2 ring-brand-500/40 shadow-lg"
            onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                {profile.name || profile.username}
              </h1>
              <span className="text-xs font-mono text-brand-400">@{profile.username}</span>
            </div>
            <p className="text-xs text-zinc-400 mt-1 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-brand-400" />
              <span>Developer Performance &amp; Engagement Telemetry</span>
            </p>
          </div>
        </div>

        <div className="relative z-10 bg-white/[0.04] backdrop-blur-md border border-white/10 rounded-2xl p-4 min-w-[280px] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300 font-medium">Profile Strength</span>
            <span className="font-mono font-bold text-brand-400">{profile.completion_percentage}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${profile.completion_percentage}%` }}
              transition={{ duration: 0.75, ease: EASE_OUT_EXPO }}
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-cyanpulse-400"
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <button
              onClick={() => setShowChecklist(!showChecklist)}
              className="text-[11px] text-brand-400 hover:text-brand-300 transition-colors font-medium"
            >
              {showChecklist ? 'Hide checklist' : 'View completion checklist'}
            </button>
            <Link
              to="/account/settings"
              className="text-[11px] text-zinc-400 hover:text-white transition-colors"
            >
              Edit Profile &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Expandable Profile Checklist */}
      <AnimatePresence>
        {showChecklist && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
            className="overflow-hidden"
          >
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <h3 className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-500">
                Profile Completion Steps
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {profile.completion_checklist?.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-zinc-50 dark:bg-obsidian-950/60 border border-zinc-200/70 dark:border-white/[0.06] text-xs"
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-brand-500 flex-shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                    )}
                    <span className={item.completed ? 'text-zinc-700 dark:text-zinc-300' : 'text-zinc-400'}>
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <SpotlightCard key={kpi.label} className="p-4 rounded-2xl space-y-1.5">
              <div className={`p-2 w-fit rounded-xl ${kpi.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="font-display text-2xl font-bold text-zinc-900 dark:text-white pt-1">
                <AnimatedCounter value={kpi.value} suffix={kpi.suffix || ''} />
              </p>
              <p className="text-[11px] text-zinc-500">{kpi.label}</p>
            </SpotlightCard>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <FolderGit2 className="w-5 h-5 text-brand-500" />
              <span>Portfolio Project Performance</span>
            </h2>
            <Link
              to="/projects/create"
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
            >
              + New Project
            </Link>
          </div>

          <div className="surface-card rounded-2xl overflow-hidden">
            {projects_breakdown.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400">
                You haven&apos;t uploaded any projects yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50/80 dark:bg-white/[0.02] border-b border-zinc-200/80 dark:border-white/[0.06] text-zinc-500 font-mono text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Project</th>
                      <th className="px-4 py-3.5">Upvotes</th>
                      <th className="px-4 py-3.5">Ratio</th>
                      <th className="px-4 py-3.5">Likes</th>
                      <th className="px-4 py-3.5">Bookmarks</th>
                      <th className="px-4 py-3.5">Comments</th>
                      <th className="px-4 py-3.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
                    {projects_breakdown.map((proj) => (
                      <tr key={proj.id} className="hover:bg-zinc-50/60 dark:hover:bg-white/[0.03] transition-colors">
                        <td className="px-5 py-3.5 font-semibold text-zinc-900 dark:text-white">
                          <Link to={`/projects/${proj.id}`} className="hover:text-brand-500 transition-colors flex items-center gap-1.5">
                            <span>{proj.title}</span>
                            {proj.is_featured && (
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-md bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                Featured
                              </span>
                            )}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-300 font-mono">
                          +{proj.vote_total}
                        </td>
                        <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-300 font-mono">
                          <div className="flex items-center gap-2">
                            <span>{proj.vote_ratio}%</span>
                            <div className="w-12 h-1.5 rounded-full bg-zinc-200 dark:bg-white/10 overflow-hidden hidden sm:block">
                              <div className="h-full bg-brand-500 rounded-full" style={{ width: `${proj.vote_ratio}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-300 font-mono">
                          {proj.likes_count}
                        </td>
                        <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-300 font-mono">
                          {proj.bookmarks_count}
                        </td>
                        <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-300 font-mono">
                          {proj.comments_count}
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            to={`/projects/${proj.id}`}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-brand-500 inline-block"
                            title="View Project"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <h2 className="font-display text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-cyanpulse-500" />
            <span>Recent Interactions</span>
          </h2>

          <div className="surface-card rounded-2xl p-5 space-y-4">
            {activity_stream.length === 0 ? (
              <p className="text-xs text-zinc-400 text-center py-6">
                No recent community interactions recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
                {activity_stream.map((act, idx) => (
                  <div key={idx} className="py-3 flex items-start gap-3 first:pt-0 last:pb-0">
                    <img
                      src={act.actor_image || '/static/images/profiles/user-default.png'}
                      alt={act.actor_name}
                      className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-1 ring-zinc-200 dark:ring-white/10"
                      onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-snug">
                        <Link to={`/profile/${act.actor_id}`} className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                          {act.actor_name}
                        </Link>{' '}
                        {act.message}
                      </p>
                      <p className="text-[10px] font-mono text-zinc-400 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        <span>
                          {new Date(act.timestamp).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
