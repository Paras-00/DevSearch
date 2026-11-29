import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Search,
  Plus,
  Briefcase,
  CheckCircle2,
  FolderGit2,
  Send,
  X,
  Users,
  Check,
  Ban,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  PageShell,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
  ModalShell,
  ConfirmDialog,
  EmptyState,
} from '../components/common/MotionPrimitives';

const ROLE_OPTIONS = [
  { value: '', label: 'All Roles' },
  { value: 'fullstack', label: 'Full-Stack Developer' },
  { value: 'frontend', label: 'Frontend Engineer' },
  { value: 'backend', label: 'Backend Engineer' },
  { value: 'designer', label: 'UI/UX Designer' },
  { value: 'devops', label: 'DevOps / Cloud' },
  { value: 'mobile', label: 'Mobile Developer' },
  { value: 'ai_ml', label: 'AI / ML Engineer' },
  { value: 'other', label: 'Contributor' },
];

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.detail || fallback;

export default function CollaborationHubPage() {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('browse');
  const [opportunities, setOpportunities] = useState([]);
  const [myCollabs, setMyCollabs] = useState({ posted_opportunities: [], submitted_applications: [] });
  const [loading, setLoading] = useState(true);

  const [selectedRole, setSelectedRole] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('open');

  const [postModalOpen, setPostModalOpen] = useState(false);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [activeOpportunity, setActiveOpportunity] = useState(null);
  const [applicationsModalOpen, setApplicationsModalOpen] = useState(false);
  const [opportunityApplications, setOpportunityApplications] = useState([]);
  const [deleteOppId, setDeleteOppId] = useState(null);

  const [myProjects, setMyProjects] = useState([]);
  const [newOpp, setNewOpp] = useState({
    title: '',
    role: 'fullstack',
    project_id: '',
    skills_required: '',
    description: '',
  });
  const [applyMessage, setApplyMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchOpportunities();
    if (isAuthenticated) {
      fetchMyCollaborations();
      fetchMyProjects();
    }
  }, [selectedRole, statusFilter, isAuthenticated]);

  const fetchOpportunities = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedRole) params.append('role', selectedRole);
      if (statusFilter) params.append('status', statusFilter);
      if (searchQuery.trim()) params.append('search', searchQuery.trim());

      const res = await api.get(`/v1/collaborations/?${params.toString()}`);
      setOpportunities(res.data.results || res.data || []);
    } catch (err) {
      console.error('Failed to load collaborations:', err);
      toast.error(getErrorMessage(err, 'Failed to load collaboration opportunities.'));
    } finally {
      setLoading(false);
    }
  };

  const fetchMyCollaborations = async () => {
    try {
      const res = await api.get('/v1/users/me/collaborations/');
      setMyCollabs(res.data);
    } catch (err) {
      console.error('Failed to fetch my collaborations:', err);
    }
  };

  const fetchMyProjects = async () => {
    try {
      const res = await api.get('/v1/projects/?owner=me');
      setMyProjects(res.data.results || res.data || []);
    } catch {
      try {
        const res = await api.get('/v1/projects/');
        const list = Array.isArray(res.data) ? res.data : res.data.results || [];
        setMyProjects(list.filter((p) => p.owner?.id === user?.id));
      } catch {
        setMyProjects([]);
      }
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchOpportunities();
  };

  const handlePostOpportunity = async (e) => {
    e.preventDefault();
    if (!newOpp.title.trim() || !newOpp.description.trim()) {
      toast.error('Please fill in title and description');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: newOpp.title,
        role: newOpp.role,
        skills_required: newOpp.skills_required,
        description: newOpp.description,
        ...(newOpp.project_id ? { project_id: newOpp.project_id } : {}),
      };
      await api.post('/v1/collaborations/', payload);
      toast.success('Collaboration opportunity published!');
      setPostModalOpen(false);
      setNewOpp({ title: '', role: 'fullstack', project_id: '', skills_required: '', description: '' });
      fetchOpportunities();
      fetchMyCollaborations();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to create opportunity. Please check input.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (!applyMessage.trim()) {
      toast.error('Please write a brief pitch or introduction message');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/v1/collaborations/${activeOpportunity.id}/apply/`, { message: applyMessage });
      toast.success('Application submitted successfully!');
      setApplyModalOpen(false);
      setApplyMessage('');
      fetchOpportunities();
      fetchMyCollaborations();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit application'));
    } finally {
      setSubmitting(false);
    }
  };

  const openApplicationsViewer = async (opp) => {
    setActiveOpportunity(opp);
    try {
      const res = await api.get(`/v1/collaborations/${opp.id}/applications/`);
      setOpportunityApplications(res.data);
      setApplicationsModalOpen(true);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load applicants'));
    }
  };

  const handleApplicationDecision = async (appId, statusDecision) => {
    try {
      await api.patch(`/v1/collaborations/applications/${appId}/`, { status: statusDecision });
      toast.success(`Application marked as ${statusDecision}`);
      setOpportunityApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: statusDecision } : a))
      );
      fetchMyCollaborations();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update application status'));
    }
  };

  const handleUpdateOppStatus = async (oppId, newStatus) => {
    try {
      await api.patch(`/v1/collaborations/${oppId}/`, { status: newStatus });
      toast.success(`Opportunity marked as ${newStatus.replace('_', ' ')}`);
      fetchOpportunities();
      fetchMyCollaborations();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status'));
    }
  };

  const handleDeleteOpp = async () => {
    if (!deleteOppId) return;
    try {
      await api.delete(`/v1/collaborations/${deleteOppId}/`);
      toast.info('Opportunity deleted');
      fetchOpportunities();
      fetchMyCollaborations();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete opportunity'));
    }
  };

  const modalInputCls =
    'w-full bg-zinc-50 dark:bg-obsidian-950 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15';

  return (
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Architectural Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-obsidian-900 border border-zinc-800 dark:border-white/10 p-8 sm:p-12 text-white shadow-2xl">
        <div className="absolute inset-0 bg-dot-matrix opacity-45 pointer-events-none" />
        <div className="absolute -top-24 right-0 w-96 h-96 rounded-full bg-brand-500/20 blur-[110px] pointer-events-none" />
        <div className="absolute -bottom-24 left-12 w-72 h-72 rounded-full bg-cyanpulse-500/15 blur-[100px] pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] font-mono text-brand-400 tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Collaboration Hub</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Build Together. Ship Faster.
          </h1>
          <p className="text-zinc-300 text-sm sm:text-base leading-relaxed">
            Join ambitious open-source teams or recruit specialized engineers, designers, and AI builders for your next launch.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            {isAuthenticated ? (
              <button
                onClick={() => setPostModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-obsidian-950 font-bold text-xs shadow-lg shadow-brand-500/20 transition-all active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" />
                Post an Opportunity
              </button>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-400 text-obsidian-950 font-bold text-xs shadow-lg transition-all"
              >
                Sign in to Post or Apply
              </Link>
            )}
            {isAuthenticated && (
              <button
                onClick={() => setActiveTab(activeTab === 'browse' ? 'my_collabs' : 'browse')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white font-semibold text-xs transition-all"
              >
                {activeTab === 'browse' ? 'View My Collaborations' : 'Browse All Opportunities'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100/80 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/[0.06]">
        <button
          onClick={() => setActiveTab('browse')}
          className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            activeTab === 'browse'
              ? 'text-zinc-950 dark:text-white'
              : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
          }`}
        >
          {activeTab === 'browse' && (
            <motion.span
              layoutId="collab-active-tab"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 rounded-lg bg-white dark:bg-obsidian-800 border border-zinc-200/80 dark:border-white/10 shadow-sm"
            />
          )}
          <span className="relative z-10">All Opportunities ({opportunities.length})</span>
        </button>

        {isAuthenticated && (
          <button
            onClick={() => setActiveTab('my_collabs')}
            className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
              activeTab === 'my_collabs'
                ? 'text-zinc-950 dark:text-white'
                : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            {activeTab === 'my_collabs' && (
              <motion.span
                layoutId="collab-active-tab"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-white dark:bg-obsidian-800 border border-zinc-200/80 dark:border-white/10 shadow-sm"
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <span>My Collaborations</span>
              {myCollabs.posted_opportunities.length + myCollabs.submitted_applications.length > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono rounded-md bg-brand-500/15 text-brand-600 dark:text-brand-400">
                  {myCollabs.posted_opportunities.length + myCollabs.submitted_applications.length}
                </span>
              )}
            </span>
          </button>
        )}
      </div>

      {activeTab === 'browse' ? (
        <>
          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-md flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search skills, title, or keywords..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white dark:bg-obsidian-900 border border-zinc-200 dark:border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors"
              >
                Search
              </button>
            </form>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="bg-white dark:bg-obsidian-900 border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none focus:border-brand-500"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-white dark:bg-obsidian-900 border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none focus:border-brand-500"
              >
                <option value="open">Open Only</option>
                <option value="">All Statuses</option>
                <option value="in_progress">In Progress</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-64 rounded-2xl shimmer-block" />
              ))}
            </div>
          ) : opportunities.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No collaboration opportunities found"
              description="Try adjusting your role or keyword filters, or post a new role opening."
            />
          ) : (
            <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {opportunities.map((opp) => (
                <StaggerItem key={opp.id}>
                  <SpotlightCard className="rounded-2xl p-6 h-full justify-between">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                          {opp.role_display || opp.role}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md ${
                            opp.status === 'open'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : 'bg-zinc-200 dark:bg-white/[0.06] text-zinc-500'
                          }`}
                        >
                          {opp.status.toUpperCase()}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display font-bold text-base text-zinc-900 dark:text-white line-clamp-1">
                          {opp.title}
                        </h3>
                        {opp.project_title && (
                          <Link
                            to={`/projects/${opp.project}`}
                            className="text-xs text-brand-600 dark:text-brand-400 flex items-center gap-1 mt-1 hover:underline"
                          >
                            <FolderGit2 className="w-3.5 h-3.5" />
                            <span>{opp.project_title}</span>
                          </Link>
                        )}
                      </div>

                      <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                        {opp.description}
                      </p>

                      {opp.skills_required && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {opp.skills_required
                            .split(',')
                            .filter((s) => s.trim())
                            .map((skill, idx) => (
                              <span
                                key={idx}
                                className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200/70 dark:border-white/[0.06] text-zinc-600 dark:text-zinc-300 font-mono"
                              >
                                {skill.trim()}
                              </span>
                            ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-5 mt-5 border-t border-zinc-200/70 dark:border-white/[0.06] flex items-center justify-between">
                      <Link
                        to={`/profile/${opp.creator?.id || opp.creator?.username}`}
                        className="flex items-center gap-2 group"
                      >
                        <img
                          src={opp.creator?.profile_image || '/static/images/profiles/user-default.png'}
                          alt={opp.creator?.name || 'Creator'}
                          className="w-7 h-7 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-white/10"
                          onError={(e) => {
                            e.target.src = '/static/images/profiles/user-default.png';
                          }}
                        />
                        <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 group-hover:text-brand-500 transition-colors truncate max-w-[110px]">
                          {opp.creator?.name || opp.creator?.username}
                        </span>
                      </Link>

                      {opp.is_creator ? (
                        <button
                          onClick={() => openApplicationsViewer(opp)}
                          className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5 transition-all"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Applicants ({opp.applications_count})</span>
                        </button>
                      ) : opp.has_applied ? (
                        <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Applied</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            if (!isAuthenticated) {
                              toast.info('Please sign in to apply for collaboration roles');
                              return;
                            }
                            setActiveOpportunity(opp);
                            setApplyModalOpen(true);
                          }}
                          disabled={opp.status !== 'open'}
                          className="text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white shadow-sm flex items-center gap-1.5 transition-all active:scale-[0.97]"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Apply</span>
                        </button>
                      )}
                    </div>
                  </SpotlightCard>
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}
        </>
      ) : (
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-brand-500" />
              <span>Opportunities You&apos;ve Posted ({myCollabs.posted_opportunities.length})</span>
            </h2>

            {myCollabs.posted_opportunities.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                You haven&apos;t posted any collaboration openings yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myCollabs.posted_opportunities.map((opp) => (
                  <div key={opp.id} className="p-5 rounded-2xl surface-card space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400">
                        {opp.role_display}
                      </span>
                      <div className="flex items-center gap-2">
                        <select
                          value={opp.status}
                          onChange={(e) => handleUpdateOppStatus(opp.id, e.target.value)}
                          className="text-[11px] bg-zinc-100 dark:bg-obsidian-950 border border-zinc-200 dark:border-white/10 rounded-lg px-2 py-1 text-zinc-700 dark:text-zinc-200"
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="closed">Closed</option>
                        </select>
                        <button
                          onClick={() => setDeleteOppId(opp.id)}
                          className="p-1 text-zinc-400 hover:text-rose-500 transition-colors"
                          title="Delete opportunity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <h3 className="font-display font-bold text-zinc-900 dark:text-white">{opp.title}</h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">{opp.description}</p>
                    <div className="pt-2 flex items-center justify-between border-t border-zinc-200/70 dark:border-white/[0.06]">
                      <span className="text-xs text-zinc-400 font-mono">{opp.applications_count} applicants</span>
                      <button
                        onClick={() => openApplicationsViewer(opp)}
                        className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white transition-colors"
                      >
                        Review Applicants
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-200/80 dark:border-white/[0.07]">
            <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-cyanpulse-500" />
              <span>Applications You&apos;ve Submitted ({myCollabs.submitted_applications.length})</span>
            </h2>

            {myCollabs.submitted_applications.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                You haven&apos;t applied to any opportunities yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myCollabs.submitted_applications.map((app) => (
                  <div key={app.id} className="p-5 rounded-2xl surface-card space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-zinc-400">
                        {new Date(app.created).toLocaleDateString()}
                      </span>
                      <span
                        className={`text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-md ${
                          app.status === 'accepted'
                            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                            : app.status === 'rejected'
                            ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                            : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                        }`}
                      >
                        {app.status === 'accepted' ? 'Accepted' : app.status === 'rejected' ? 'Declined' : 'Pending Review'}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-display font-bold text-sm text-zinc-900 dark:text-white">
                        {app.opportunity_title || 'Collaboration Role'}
                      </h4>
                      {app.opportunity_role_display && (
                        <p className="text-[11px] text-brand-500 font-medium">{app.opportunity_role_display}</p>
                      )}
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 italic bg-zinc-50 dark:bg-obsidian-950/60 p-3 rounded-xl border border-zinc-200/70 dark:border-white/[0.05]">
                      &ldquo;{app.message}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Post Opportunity */}
      <ModalShell open={postModalOpen} onClose={() => setPostModalOpen(false)} maxWidth="max-w-lg">
        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-500" />
              <span>Post Collaboration Opportunity</span>
            </h3>
            <button
              onClick={() => setPostModalOpen(false)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handlePostOpportunity} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Opportunity Title *
              </label>
              <input
                type="text"
                placeholder="e.g. Lead React Developer for AI Agent Studio"
                value={newOpp.title}
                onChange={(e) => setNewOpp({ ...newOpp, title: e.target.value })}
                required
                className={modalInputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Role Needed *
                </label>
                <select
                  value={newOpp.role}
                  onChange={(e) => setNewOpp({ ...newOpp, role: e.target.value })}
                  className={modalInputCls}
                >
                  {ROLE_OPTIONS.filter((r) => r.value).map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Linked Project (optional)
                </label>
                <select
                  value={newOpp.project_id}
                  onChange={(e) => setNewOpp({ ...newOpp, project_id: e.target.value })}
                  className={modalInputCls}
                >
                  <option value="">No linked project</option>
                  {myProjects.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Skills Required (comma separated)
              </label>
              <input
                type="text"
                placeholder="e.g. React, TypeScript, Tailwind, Python"
                value={newOpp.skills_required}
                onChange={(e) => setNewOpp({ ...newOpp, skills_required: e.target.value })}
                className={modalInputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Description &amp; Project Scope *
              </label>
              <textarea
                rows={4}
                placeholder="Describe the opportunity, goals, expected weekly commitment..."
                value={newOpp.description}
                onChange={(e) => setNewOpp({ ...newOpp, description: e.target.value })}
                required
                className={modalInputCls}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPostModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-md disabled:opacity-50"
              >
                {submitting ? 'Publishing...' : 'Publish Opportunity'}
              </button>
            </div>
          </form>
        </div>
      </ModalShell>

      {/* Modal: Apply to Opportunity */}
      <ModalShell open={applyModalOpen && Boolean(activeOpportunity)} onClose={() => setApplyModalOpen(false)} maxWidth="max-w-md">
        {activeOpportunity && (
          <div className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">
                Apply for {activeOpportunity.title}
              </h3>
              <button
                onClick={() => setApplyModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Share why you are interested, your relevant experience, and how you plan to contribute.
            </p>

            <form onSubmit={handleApply} className="space-y-4">
              <textarea
                rows={5}
                placeholder="Hi! I have extensive experience with React and Tailwind and would love to help..."
                value={applyMessage}
                onChange={(e) => setApplyMessage(e.target.value)}
                required
                className={modalInputCls}
              />

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setApplyModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-md disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Submitting...' : 'Send Application'}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </ModalShell>

      {/* Modal: Review Applicants */}
      <ModalShell open={applicationsModalOpen && Boolean(activeOpportunity)} onClose={() => setApplicationsModalOpen(false)} maxWidth="max-w-xl">
        {activeOpportunity && (
          <div className="p-6 sm:p-8 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-white/[0.07] pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">
                  Applicants for &ldquo;{activeOpportunity.title}&rdquo;
                </h3>
                <p className="text-xs text-zinc-400 font-mono">{opportunityApplications.length} candidate(s)</p>
              </div>
              <button
                onClick={() => setApplicationsModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-3 flex-1 pr-1">
              {opportunityApplications.length === 0 ? (
                <div className="text-center py-8 text-xs text-zinc-400">
                  No one has applied to this opening yet.
                </div>
              ) : (
                opportunityApplications.map((app) => (
                  <div key={app.id} className="p-4 rounded-xl bg-zinc-50 dark:bg-obsidian-950/60 border border-zinc-200/80 dark:border-white/[0.07] space-y-3">
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/profile/${app.applicant?.id}`}
                        className="flex items-center gap-2.5 group"
                      >
                        <img
                          src={app.applicant?.profile_image || '/static/images/profiles/user-default.png'}
                          alt={app.applicant?.name || 'Applicant'}
                          className="w-8 h-8 rounded-full object-cover"
                          onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                        />
                        <div>
                          <p className="text-xs font-semibold text-zinc-900 dark:text-white group-hover:text-brand-500">
                            {app.applicant?.name || app.applicant?.username}
                          </p>
                          <p className="text-[11px] text-zinc-400 font-mono">
                            {new Date(app.created).toLocaleDateString()}
                          </p>
                        </div>
                      </Link>

                      <span
                        className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md ${
                          app.status === 'accepted'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : app.status === 'rejected'
                            ? 'bg-rose-500/10 text-rose-500'
                            : 'bg-amber-500/10 text-amber-500'
                        }`}
                      >
                        {app.status.toUpperCase()}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed bg-white dark:bg-obsidian-900 p-3 rounded-lg border border-zinc-200/70 dark:border-white/[0.06]">
                      {app.message}
                    </p>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        onClick={() => handleApplicationDecision(app.id, 'accepted')}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-brand-600 hover:bg-brand-500 text-white flex items-center gap-1 transition-all"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>
                      <button
                        onClick={() => handleApplicationDecision(app.id, 'rejected')}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1 transition-all"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </ModalShell>

      <ConfirmDialog
        open={Boolean(deleteOppId)}
        onClose={() => setDeleteOppId(null)}
        onConfirm={handleDeleteOpp}
        title="Delete Opportunity?"
        description="This collaboration opening and its applicant history will be permanently deleted."
        confirmText="Delete Opening"
      />
    </PageShell>
  );
}
