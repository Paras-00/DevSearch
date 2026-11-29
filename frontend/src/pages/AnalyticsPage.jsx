import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  BarChart3, 
  ThumbsUp, 
  Heart, 
  Bookmark, 
  MessageSquare, 
  Users, 
  FolderGit2, 
  Sparkles, 
  CheckCircle2, 
  Circle, 
  TrendingUp, 
  ExternalLink,
  Clock,
  ArrowRight
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-pulse">
        <div className="h-44 rounded-3xl bg-slate-100 dark:bg-slate-900" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-900" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-3">
        <BarChart3 className="w-12 h-12 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">No Analytics Available</h2>
        <p className="text-xs text-slate-500">Please ensure you are signed in to view your dashboard.</p>
      </div>
    );
  }

  const { profile, overview, projects_breakdown, activity_stream } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in-50 duration-200">
      
      {/* Top Banner: Profile Completion & Headline */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={user?.profile_image || '/static/images/profiles/user-default.png'}
            alt={profile.name || profile.username}
            className="w-16 h-16 rounded-2xl object-cover border-2 border-brand-500/50 shadow-md"
            onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                {profile.name || profile.username}
              </h1>
              <span className="text-xs font-mono text-brand-400">@{profile.username}</span>
            </div>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-brand-400" />
              <span>Developer Performance & Engagement Intelligence</span>
            </p>
          </div>
        </div>

        {/* Profile Completion Bar */}
        <div className="bg-slate-800/80 border border-slate-700/60 rounded-2xl p-4 min-w-[280px] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">Profile Strength</span>
            <span className="font-bold text-brand-400">{profile.completion_percentage}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-700 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-indigo-400 transition-all duration-500"
              style={{ width: `${profile.completion_percentage}%` }}
            />
          </div>
          <div className="flex items-center justify-between pt-1">
            <button
              onClick={() => setShowChecklist(!showChecklist)}
              className="text-[11px] text-brand-400 hover:text-brand-300 transition-colors"
            >
              {showChecklist ? 'Hide checklist' : 'View completion checklist'}
            </button>
            <Link
              to="/account/settings"
              className="text-[11px] text-slate-400 hover:text-white transition-colors"
            >
              Edit Profile &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Expandable Profile Checklist */}
      {showChecklist && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 animate-in fade-in-50">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Profile Completion Steps
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {profile.completion_checklist?.map((item) => (
              <div
                key={item.key}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs"
              >
                {item.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-400 flex-shrink-0" />
                )}
                <span className={item.completed ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400'}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 shadow-sm">
          <div className="p-2 w-fit rounded-xl bg-blue-500/10 text-blue-500">
            <FolderGit2 className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white pt-1">{overview.total_projects}</p>
          <p className="text-xs text-slate-500">Projects Published</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 shadow-sm">
          <div className="p-2 w-fit rounded-xl bg-emerald-500/10 text-emerald-500">
            <ThumbsUp className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white pt-1">{overview.total_votes}</p>
          <p className="text-xs text-slate-500">Upvotes Received</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 shadow-sm">
          <div className="p-2 w-fit rounded-xl bg-purple-500/10 text-purple-500">
            <Sparkles className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white pt-1">{overview.avg_vote_ratio}%</p>
          <p className="text-xs text-slate-500">Avg Vote Ratio</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 shadow-sm">
          <div className="p-2 w-fit rounded-xl bg-rose-500/10 text-rose-500">
            <Heart className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white pt-1">{overview.total_likes}</p>
          <p className="text-xs text-slate-500">Heart Likes</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 shadow-sm">
          <div className="p-2 w-fit rounded-xl bg-amber-500/10 text-amber-500">
            <Bookmark className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white pt-1">{overview.total_bookmarks}</p>
          <p className="text-xs text-slate-500">Project Bookmarks</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1 shadow-sm">
          <div className="p-2 w-fit rounded-xl bg-indigo-500/10 text-indigo-500">
            <Users className="w-4 h-4" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white pt-1">{overview.followers_count}</p>
          <p className="text-xs text-slate-500">Followers ({overview.following_count} following)</p>
        </div>

      </div>

      {/* Main Grid: Per-Project Performance & Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Project Breakdown (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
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

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
            {projects_breakdown.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                You haven't uploaded any projects yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-semibold">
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
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {projects_breakdown.map((proj) => (
                      <tr key={proj.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                          <Link to={`/projects/${proj.id}`} className="hover:text-brand-500 transition-colors flex items-center gap-1.5">
                            <span>{proj.title}</span>
                            {proj.is_featured && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                Featured
                              </span>
                            )}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 font-mono">
                          +{proj.vote_total}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 font-mono">
                          {proj.vote_ratio}%
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 font-mono">
                          {proj.likes_count}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 font-mono">
                          {proj.bookmarks_count}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 font-mono">
                          {proj.comments_count}
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            to={`/projects/${proj.id}`}
                            className="p-1 rounded text-slate-400 hover:text-brand-500"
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

        {/* Live Community Activity Stream (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-500" />
            <span>Recent Interactions</span>
          </h2>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            {activity_stream.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                No recent community interactions recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {activity_stream.map((act, idx) => (
                  <div key={idx} className="py-3 flex items-start gap-3 first:pt-0 last:pb-0">
                    <img
                      src={act.actor_image || '/static/images/profiles/user-default.png'}
                      alt={act.actor_name}
                      className="w-8 h-8 rounded-full object-cover bg-slate-800 flex-shrink-0"
                      onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-xs text-slate-800 dark:text-slate-200 leading-snug">
                        <Link to={`/profile/${act.actor_id}`} className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                          {act.actor_name}
                        </Link>{' '}
                        {act.message}
                      </p>
                      <p className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{new Date(act.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
