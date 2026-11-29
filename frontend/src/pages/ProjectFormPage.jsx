import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Upload,
  Plus,
  X,
  Trash2,
  Image as ImageIcon,
  Star,
  Save,
  Eye,
  Edit3,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { PageShell } from '../components/common/MotionPrimitives';

export default function ProjectFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [docTab, setDocTab] = useState('write');

  const [form, setForm] = useState({
    title: '',
    category_id: '',
    description: '',
    documentation: '',
    demo_link: '',
    source_link: '',
    is_featured: false,
  });

  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [featuredFile, setFeaturedFile] = useState(null);
  const [featuredPreview, setFeaturedPreview] = useState('');

  const [existingScreenshots, setExistingScreenshots] = useState([]);
  const [newScreenshotFiles, setNewScreenshotFiles] = useState([]);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const catRes = await api.get('/v1/categories/');
        setCategories(catRes.data || []);

        if (isEditing) {
          const projRes = await api.get(`/v1/projects/${id}/`);
          const p = projRes.data;
          setForm({
            title: p.title || '',
            category_id: p.category?.id || '',
            description: p.description || '',
            documentation: p.documentation || '',
            demo_link: p.demo_link || '',
            source_link: p.source_link || '',
            is_featured: Boolean(p.is_featured),
          });
          setTags((p.tags || []).map((t) => t.name));
          setFeaturedPreview(p.featured_image || '');
          setExistingScreenshots(p.screenshots || []);
        }
      } catch (err) {
        toast.error('Failed to load project details.');
        if (isEditing) navigate('/projects');
      } finally {
        setLoading(false);
      }
    };
    loadInitial();
  }, [id, isEditing]);

  const handleAddTag = () => {
    const clean = tagInput.trim().replace(/,$/, '');
    if (clean && !tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTags([...tags, clean]);
    }
    setTagInput('');
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleRemoveExistingScreenshot = async (screenshotId) => {
    try {
      await api.delete(`/v1/projects/${id}/screenshots/${screenshotId}/`);
      setExistingScreenshots((prev) => prev.filter((s) => s.id !== screenshotId));
      toast.success('Screenshot deleted.');
    } catch {
      toast.error('Failed to delete screenshot.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('documentation', form.documentation);
      fd.append('demo_link', form.demo_link);
      fd.append('source_link', form.source_link);
      fd.append('is_featured', String(form.is_featured));
      if (form.category_id) {
        fd.append('category_id', form.category_id);
      }
      fd.append('tag_names', JSON.stringify(tags));
      if (featuredFile) {
        fd.append('featured_image', featuredFile);
      }

      let projectRes;
      if (isEditing) {
        projectRes = await api.patch(`/v1/projects/${id}/`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        projectRes = await api.post('/v1/projects/', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      const targetProjectId = projectRes.data.id;

      if (newScreenshotFiles.length > 0) {
        const scFd = new FormData();
        newScreenshotFiles.forEach((file) => scFd.append('images', file));
        await api.post(`/v1/projects/${targetProjectId}/screenshots/`, scFd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      toast.success(isEditing ? 'Project updated!' : 'Project published!');
      navigate(`/projects/${targetProjectId}`);
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
        <div className="h-10 w-64 shimmer-block rounded-xl" />
        <div className="h-96 shimmer-block rounded-2xl" />
      </div>
    );
  }

  const inputCls =
    'w-full bg-zinc-50 dark:bg-obsidian-950 text-sm text-zinc-900 dark:text-zinc-100 px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 transition-all';

  return (
    <PageShell className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <Link
          to={isEditing ? `/projects/${id}` : '/projects'}
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-brand-500 font-semibold mb-2 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
          {isEditing ? 'Edit Portfolio Project' : 'Publish New Project'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
        {/* Title & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Project Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Distributed Task Queue Engine"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Category</label>
            <select
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              className={inputCls}
            >
              <option value="">Select category...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cover Image */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Cover Thumbnail</label>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-full sm:w-56 aspect-video rounded-xl bg-obsidian-950 border border-zinc-200 dark:border-white/10 overflow-hidden flex items-center justify-center">
              {featuredPreview ? (
                <img src={featuredPreview} alt="Cover" className="w-full h-full object-cover" />
              ) : (
                <ImageIcon className="w-8 h-8 text-zinc-600" />
              )}
            </div>
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-xs font-semibold text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-white/10 transition-colors">
              <Upload className="w-4 h-4 text-brand-500" />
              <span>Upload Cover Image</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setFeaturedFile(file);
                    setFeaturedPreview(URL.createObjectURL(file));
                  }
                }}
              />
            </label>
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Overview Description</label>
          <textarea
            rows={3}
            placeholder="Briefly summarize what this project solves and its key highlights..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={inputCls}
          />
        </div>

        {/* Documentation with Write/Preview Tabs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Technical Documentation &amp; Architecture Notes
            </label>
            <div className="flex gap-1 bg-zinc-100 dark:bg-white/[0.04] p-1 rounded-xl border border-zinc-200/70 dark:border-white/[0.06] text-xs">
              {[
                { id: 'write', label: 'Write', icon: Edit3 },
                { id: 'preview', label: 'Preview', icon: Eye },
              ].map((t) => {
                const Icon = t.icon;
                const active = docTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDocTab(t.id)}
                    className={`relative flex items-center gap-1 px-3 py-1 rounded-lg font-medium transition-colors ${
                      active ? 'text-zinc-900 dark:text-white' : 'text-zinc-500'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="doc-tab-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-white dark:bg-obsidian-800 shadow-sm border border-zinc-200/70 dark:border-white/10"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1">
                      <Icon className="w-3 h-3" /> {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {docTab === 'write' ? (
            <textarea
              rows={6}
              placeholder="Document setup instructions, tech architecture, API design, or usage notes..."
              value={form.documentation}
              onChange={(e) => setForm({ ...form, documentation: e.target.value })}
              className={`${inputCls} font-mono text-xs`}
            />
          ) : (
            <div className="p-4 min-h-[140px] rounded-xl bg-zinc-50 dark:bg-obsidian-950 border border-zinc-200 dark:border-white/10 text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed font-mono">
              {form.documentation || 'Nothing to preview yet.'}
            </div>
          )}
        </div>

        {/* Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">GitHub Repository URL</label>
            <input
              type="url"
              placeholder="https://github.com/username/repo"
              value={form.source_link}
              onChange={(e) => setForm({ ...form, source_link: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Live Deployment URL</label>
            <input
              type="url"
              placeholder="https://myapp.vercel.app"
              value={form.demo_link}
              onChange={(e) => setForm({ ...form, demo_link: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        {/* Tags */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Technologies Used</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-300 border border-brand-500/20 text-xs font-mono"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => setTags(tags.filter((t) => t !== tag))}
                  className="hover:text-rose-500 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Type a technology and press Enter (e.g. React, PostgreSQL)"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              className={inputCls}
            />
            <button
              type="button"
              onClick={handleAddTag}
              className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-white/[0.06] text-xs font-semibold text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-white/10 hover:border-brand-500/40"
            >
              Add
            </button>
          </div>
        </div>

        {/* Screenshots */}
        <div className="space-y-3 pt-4 border-t border-zinc-200/80 dark:border-white/[0.07]">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Additional Project Screenshots
            </label>
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-xs font-semibold text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-white/10">
              <Plus className="w-3.5 h-3.5 text-brand-500" />
              <span>Add Screenshots</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length > 0) {
                    setNewScreenshotFiles((prev) => [...prev, ...files]);
                  }
                }}
              />
            </label>
          </div>

          {(existingScreenshots.length > 0 || newScreenshotFiles.length > 0) && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {existingScreenshots.map((sc) => (
                <div key={sc.id} className="relative group aspect-video rounded-xl overflow-hidden border border-zinc-200 dark:border-white/10">
                  <img src={sc.image} alt="Screenshot" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => handleRemoveExistingScreenshot(sc.id)}
                    className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {newScreenshotFiles.map((file, idx) => (
                <div key={`${file.name}-${idx}`} className="relative group aspect-video rounded-xl overflow-hidden border border-brand-500/40">
                  <img src={URL.createObjectURL(file)} alt="Pending upload" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setNewScreenshotFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-obsidian-950/90 text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Feature Toggle */}
        <label className="flex items-center gap-3 cursor-pointer pt-2">
          <input
            type="checkbox"
            checked={form.is_featured}
            onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
            className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
          />
          <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 text-amber-500" />
            Mark as a Featured Project on my portfolio
          </span>
        </label>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200/80 dark:border-white/[0.07]">
          <Link
            to="/projects"
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.05]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold shadow-sm transition-all disabled:opacity-50 active:scale-[0.98]"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : isEditing ? 'Update Project' : 'Publish Project'}</span>
          </button>
        </div>
      </form>
    </PageShell>
  );
}
