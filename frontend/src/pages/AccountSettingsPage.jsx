import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User,
  Link2,
  Briefcase,
  Shield,
  Upload,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Save,
  ExternalLink,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageShell } from '../components/common/MotionPrimitives';

export default function AccountSettingsPage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('general');
  const [saving, setSaving] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: '',
    username: '',
    email: '',
    location: '',
    short_intro: '',
    bio: '',
    open_to_collaborate: true,
    github_username: '',
    social_github: '',
    social_linkedin: '',
    social_twitter: '',
    social_youtube: '',
    social_website: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');

  const [skills, setSkills] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [educations, setEducations] = useState([]);

  const [newSkill, setNewSkill] = useState({ name: '', description: '' });
  const [newExp, setNewExp] = useState({
    title: '',
    company: '',
    location: '',
    start_date: '',
    end_date: '',
    is_current: false,
    description: '',
  });
  const [newEdu, setNewEdu] = useState({
    institution: '',
    degree: '',
    field_of_study: '',
    start_year: '',
    end_year: '',
    description: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      const data = await refreshUser();
      if (data) {
        setProfileForm({
          name: data.name || '',
          username: data.username || '',
          email: data.email || '',
          location: data.location || '',
          short_intro: data.short_intro || '',
          bio: data.bio || '',
          open_to_collaborate: Boolean(data.open_to_collaborate),
          github_username: data.github_username || '',
          social_github: data.social_github || '',
          social_linkedin: data.social_linkedin || '',
          social_twitter: data.social_twitter || '',
          social_youtube: data.social_youtube || '',
          social_website: data.social_website || '',
        });
        setAvatarPreview(data.profile_image || '');
        setCoverPreview(data.cover_image || '');
        setSkills(data.skills || []);
        setExperiences(data.experiences || []);
        setEducations(data.educations || []);
      }
    };
    loadProfile();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(profileForm).forEach(([key, val]) => {
        fd.append(key, val === null || val === undefined ? '' : val);
      });
      if (avatarFile) fd.append('profile_image', avatarFile);
      if (coverFile) fd.append('cover_image', coverFile);

      await api.patch('/v1/users/me/', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await refreshUser();
      setAvatarFile(null);
      setCoverFile(null);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    if (!newSkill.name.trim()) return;
    try {
      const res = await api.post('/v1/users/skills/', newSkill);
      setSkills((prev) => [...prev, res.data]);
      setNewSkill({ name: '', description: '' });
      toast.success('Skill added!');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to add skill.');
    }
  };

  const handleDeleteSkill = async (id) => {
    try {
      await api.delete(`/v1/users/skills/${id}/`);
      setSkills((prev) => prev.filter((s) => s.id !== id));
      toast.success('Skill removed.');
    } catch {
      toast.error('Unable to delete skill.');
    }
  };

  const handleAddExperience = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...newExp };
      if (payload.is_current || !payload.end_date) {
        delete payload.end_date;
      }
      const res = await api.post('/v1/users/experiences/', payload);
      setExperiences((prev) => [res.data, ...prev]);
      setNewExp({
        title: '',
        company: '',
        location: '',
        start_date: '',
        end_date: '',
        is_current: false,
        description: '',
      });
      toast.success('Experience added!');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to add experience.');
    }
  };

  const handleDeleteExperience = async (id) => {
    try {
      await api.delete(`/v1/users/experiences/${id}/`);
      setExperiences((prev) => prev.filter((item) => item.id !== id));
      toast.success('Experience removed.');
    } catch {
      toast.error('Unable to delete experience.');
    }
  };

  const handleAddEducation = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newEdu,
        start_year: Number(newEdu.start_year),
        end_year: newEdu.end_year ? Number(newEdu.end_year) : null,
      };
      const res = await api.post('/v1/users/educations/', payload);
      setEducations((prev) => [res.data, ...prev]);
      setNewEdu({
        institution: '',
        degree: '',
        field_of_study: '',
        start_year: '',
        end_year: '',
        description: '',
      });
      toast.success('Education record added!');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to add education.');
    }
  };

  const handleDeleteEducation = async (id) => {
    try {
      await api.delete(`/v1/users/educations/${id}/`);
      setEducations((prev) => prev.filter((item) => item.id !== id));
      toast.success('Education removed.');
    } catch {
      toast.error('Unable to delete education.');
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      const res = await api.post('/v1/auth/resend-verification/');
      toast.success(res.data.message || 'Verification email dispatched.');
    } catch {
      toast.error('Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error('New passwords do not match.');
      return;
    }
    try {
      await api.post('/v1/auth/change-password/', {
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
      toast.success('Password updated successfully!');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || err.response?.data?.detail || 'Password update failed.');
    }
  };

  const tabs = [
    { id: 'general', label: 'General & Media', icon: User },
    { id: 'socials', label: 'Socials & GitHub', icon: Link2 },
    { id: 'background', label: 'Skills & Career', icon: Briefcase },
    { id: 'security', label: 'Security & Email', icon: Shield },
  ];

  const inputCls =
    'w-full bg-zinc-50 dark:bg-obsidian-950 text-sm text-zinc-900 dark:text-zinc-100 px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 transition-all';

  return (
    <PageShell className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200/80 dark:border-white/[0.07]">
        <div>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            Preferences
          </span>
          <h1 className="font-display text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight mt-0.5">
            Account Settings
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Manage your public developer identity, portfolio credentials, and security.
          </p>
        </div>
        {user?.id && (
          <Link
            to={`/profile/${user.id}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl surface-card hover:border-brand-500/40 text-xs font-semibold text-zinc-800 dark:text-zinc-200 transition-all"
          >
            <span>View Public Profile</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* Segmented Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-zinc-100/80 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/[0.06] w-fit">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                active ? 'text-zinc-950 dark:text-white' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="settings-active-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-white dark:bg-obsidian-800 border border-zinc-200/80 dark:border-white/10 shadow-sm"
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-brand-500' : ''}`} />
                <span>{tab.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: General & Media */}
      {activeTab === 'general' && (
        <form onSubmit={handleSaveProfile} className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-4">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Cover Banner &amp; Profile Photo
            </label>
            <div className="relative h-40 rounded-2xl bg-obsidian-900 overflow-hidden border border-zinc-200 dark:border-white/10">
              {coverPreview ? (
                <img src={coverPreview} alt="Cover preview" className="w-full h-full object-cover" />
              ) : (
                <div className="absolute inset-0 bg-dot-matrix opacity-60" />
              )}
              <label className="absolute bottom-3 right-3 cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-950/85 backdrop-blur-md text-white text-xs font-medium border border-white/15 hover:bg-obsidian-900 transition-colors">
                <Upload className="w-3.5 h-3.5 text-brand-400" />
                <span>Upload Cover</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setCoverFile(file);
                      setCoverPreview(URL.createObjectURL(file));
                    }
                  }}
                />
              </label>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={avatarPreview || '/static/images/profiles/user-default.png'}
                alt="Avatar"
                className="w-16 h-16 rounded-2xl object-cover ring-1 ring-zinc-200 dark:ring-white/10"
              />
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-xs font-semibold text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-white/10 transition-colors">
                <Upload className="w-3.5 h-3.5 text-brand-500" />
                <span>Change Avatar</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setAvatarFile(file);
                      setAvatarPreview(URL.createObjectURL(file));
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Full Name</label>
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Username</label>
              <input
                type="text"
                value={profileForm.username}
                onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Email</label>
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Location</label>
              <input
                type="text"
                placeholder="e.g. San Francisco, CA"
                value={profileForm.location}
                onChange={(e) => setProfileForm({ ...profileForm, location: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Headline / Short Intro</label>
            <input
              type="text"
              value={profileForm.short_intro}
              onChange={(e) => setProfileForm({ ...profileForm, short_intro: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Detailed Bio</label>
            <textarea
              rows={4}
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              className={inputCls}
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={profileForm.open_to_collaborate}
              onChange={(e) => setProfileForm({ ...profileForm, open_to_collaborate: e.target.checked })}
              className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
            />
            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Show &ldquo;Open to Collaborate&rdquo; badge on my public profile
            </span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold shadow-sm transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </form>
      )}

      {/* Tab 2: Socials & GitHub */}
      {activeTab === 'socials' && (
        <form onSubmit={handleSaveProfile} className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">GitHub Username (for API sync)</label>
              <input
                type="text"
                placeholder="e.g. torvalds"
                value={profileForm.github_username}
                onChange={(e) => setProfileForm({ ...profileForm, github_username: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">GitHub Profile URL</label>
              <input
                type="text"
                placeholder="https://github.com/username"
                value={profileForm.social_github}
                onChange={(e) => setProfileForm({ ...profileForm, social_github: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">LinkedIn URL</label>
              <input
                type="text"
                value={profileForm.social_linkedin}
                onChange={(e) => setProfileForm({ ...profileForm, social_linkedin: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Twitter / X URL</label>
              <input
                type="text"
                value={profileForm.social_twitter}
                onChange={(e) => setProfileForm({ ...profileForm, social_twitter: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">YouTube URL</label>
              <input
                type="text"
                value={profileForm.social_youtube}
                onChange={(e) => setProfileForm({ ...profileForm, social_youtube: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Personal Website</label>
              <input
                type="text"
                value={profileForm.social_website}
                onChange={(e) => setProfileForm({ ...profileForm, social_website: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold shadow-sm transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Links'}</span>
          </button>
        </form>
      )}

      {/* Tab 3: Skills, Experience & Education */}
      {activeTab === 'background' && (
        <div className="space-y-8">
          <div className="surface-card rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-base font-bold text-zinc-900 dark:text-white">Skills</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-obsidian-950/60 border border-zinc-200/70 dark:border-white/[0.06]"
                >
                  <div>
                    <p className="text-xs font-bold text-zinc-900 dark:text-white font-mono">{skill.name}</p>
                    {skill.description && <p className="text-xs text-zinc-500 mt-1">{skill.description}</p>}
                  </div>
                  <button
                    onClick={() => handleDeleteSkill(skill.id)}
                    className="p-1.5 text-zinc-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddSkill} className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <input
                type="text"
                required
                placeholder="Skill name (e.g. TypeScript)"
                value={newSkill.name}
                onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                className={inputCls}
              />
              <input
                type="text"
                placeholder="Brief experience description"
                value={newSkill.description}
                onChange={(e) => setNewSkill({ ...newSkill, description: e.target.value })}
                className={inputCls}
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                Add Skill
              </button>
            </form>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-base font-bold text-zinc-900 dark:text-white">Work Experience</h2>
            <div className="space-y-3">
              {experiences.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-start justify-between gap-4 p-4 rounded-xl bg-zinc-50 dark:bg-obsidian-950/60 border border-zinc-200/70 dark:border-white/[0.06]"
                >
                  <div>
                    <p className="text-sm font-bold text-zinc-900 dark:text-white">{exp.title}</p>
                    <p className="text-xs text-brand-500 font-medium">
                      {exp.company} • {exp.start_date} – {exp.is_current ? 'Present' : exp.end_date}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteExperience(exp.id)}
                    className="p-1.5 text-zinc-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddExperience} className="space-y-3 pt-4 border-t border-zinc-200/80 dark:border-white/[0.07]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Role title"
                  value={newExp.title}
                  onChange={(e) => setNewExp({ ...newExp, title: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="text"
                  required
                  placeholder="Company"
                  value={newExp.company}
                  onChange={(e) => setNewExp({ ...newExp, company: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="text"
                  placeholder="Location"
                  value={newExp.location}
                  onChange={(e) => setNewExp({ ...newExp, location: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <input
                  type="date"
                  required
                  value={newExp.start_date}
                  onChange={(e) => setNewExp({ ...newExp, start_date: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="date"
                  disabled={newExp.is_current}
                  value={newExp.end_date}
                  onChange={(e) => setNewExp({ ...newExp, end_date: e.target.value })}
                  className={inputCls}
                />
                <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={newExp.is_current}
                    onChange={(e) => setNewExp({ ...newExp, is_current: e.target.checked })}
                  />
                  Currently working here
                </label>
              </div>
              <textarea
                rows={2}
                placeholder="Responsibilities & achievements"
                value={newExp.description}
                onChange={(e) => setNewExp({ ...newExp, description: e.target.value })}
                className={inputCls}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                Add Experience
              </button>
            </form>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-base font-bold text-zinc-900 dark:text-white">Education</h2>
            <div className="space-y-3">
              {educations.map((edu) => (
                <div
                  key={edu.id}
                  className="flex items-start justify-between gap-4 p-4 rounded-xl bg-zinc-50 dark:bg-obsidian-950/60 border border-zinc-200/70 dark:border-white/[0.06]"
                >
                  <div>
                    <p className="text-sm font-bold text-zinc-900 dark:text-white">{edu.institution}</p>
                    <p className="text-xs text-zinc-500">
                      {edu.degree} {edu.field_of_study ? `(${edu.field_of_study})` : ''} • {edu.start_year} – {edu.end_year || 'Present'}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteEducation(edu.id)}
                    className="p-1.5 text-zinc-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddEducation} className="space-y-3 pt-4 border-t border-zinc-200/80 dark:border-white/[0.07]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="University / Institution"
                  value={newEdu.institution}
                  onChange={(e) => setNewEdu({ ...newEdu, institution: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="text"
                  required
                  placeholder="Degree (e.g. B.S.)"
                  value={newEdu.degree}
                  onChange={(e) => setNewEdu({ ...newEdu, degree: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="text"
                  placeholder="Field of study"
                  value={newEdu.field_of_study}
                  onChange={(e) => setNewEdu({ ...newEdu, field_of_study: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  placeholder="Start year (e.g. 2019)"
                  value={newEdu.start_year}
                  onChange={(e) => setNewEdu({ ...newEdu, start_year: e.target.value })}
                  className={inputCls}
                />
                <input
                  type="number"
                  placeholder="End year (optional)"
                  value={newEdu.end_year}
                  onChange={(e) => setNewEdu({ ...newEdu, end_year: e.target.value })}
                  className={inputCls}
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                Add Education
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tab 4: Security & Verification */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <div className="surface-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {user?.is_email_verified ? (
                <CheckCircle2 className="w-6 h-6 text-brand-500 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0" />
              )}
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                  Email Verification Status
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  {user?.is_email_verified
                    ? 'Your email address is verified.'
                    : 'Your email address has not been verified yet.'}
                </p>
              </div>
            </div>
            {!user?.is_email_verified && (
              <div className="flex items-center gap-2">
                <Link
                  to="/verify-email"
                  className="px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-white/[0.06] text-xs font-semibold text-zinc-700 dark:text-zinc-200"
                >
                  Enter Token
                </Link>
                <button
                  onClick={handleResendVerification}
                  disabled={resending}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend Email'}
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleChangePassword} className="surface-card rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">Change Password</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                type="password"
                required
                placeholder="Current password"
                value={passwordForm.current_password}
                onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
                className={inputCls}
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="New password (min 8 chars)"
                value={passwordForm.new_password}
                onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                className={inputCls}
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="Confirm new password"
                value={passwordForm.confirm_password}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold"
            >
              Update Password
            </button>
          </form>
        </div>
      )}
    </PageShell>
  );
}
