import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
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
  Edit3
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ProjectFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [docTab, setDocTab] = useState('write'); // write | preview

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

      // Upload queued screenshots if any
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
      <div className="max-w-4xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-10 w-64 bg-slate-800 rounded-xl" />
        <div className="h-96 bg-slate-800/60 rounded-3xl" />
      </div>
    );
  }

  const inputCls =
    'w-full bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-800 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to={isEditing ? `/projects/${id}` : '/projects'}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-brand-500 font-medium mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {isEditing ? 'Edit Portfolio Project' : 'Publish New Project'}
          </h1>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm"
      >
        {/* Title & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Project Title *</label>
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
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Category</label>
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
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Cover Thumbnail</label>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="w-full sm:w-56 aspect-video rounded-xl bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-hidden flex items-center justify-center">
              {featuredPreview ? (
                <img src={featuredPreview} alt="Cover" className="w-full h-full object-cover" />
              ) : (
                <ImageIcon className="w-8 h-8 text-slate-600" />
              )}
            </div>
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
              <Upload className="w-4 h-4" />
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
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Overview Description</label>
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
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Technical Documentation & Architecture Notes
            </label>
            <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setDocTab('write')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-medium ${
                  docTab === 'write' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
                }`}
              >
                <Edit3 className="w-3 h-3" /> Write
              </button>
              <button
                type="button"
                onClick={() => setDocTab('preview')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-medium ${
                  docTab === 'preview' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
                }`}
              >
                <Eye className="w-3 h-3" /> Preview
              </button>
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
            <div className="p-4 min-h-[140px] rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
              {form.documentation || 'Nothing to preview yet.'}
            </div>
          )}
        </div>

        {/* Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">GitHub Repository URL</label>
            <input
              type="url"
              placeholder="https://github.com/username/repo"
              value={form.source_link}
              onChange={(e) => setForm({ ...form, source_link: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Live Deployment URL</label>
            <input
              type="url"
              placeholder="https://myapp.vercel.app"
              value={form.demo_link}
              onChange={(e) => setForm({ ...form, demo_link: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        {/* Technologies / Tags */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Technologies Used</label>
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
                  className="hover:text-rose-500"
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
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
            >
              Add
            </button>
          </div>
        </div>

        {/* Project Screenshots Gallery Uploader */}
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Additional Project Screenshots
            </label>
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
              <Plus className="w-3.5 h-3.5" />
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
                <div key={sc.id} className="relative group aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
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
                    className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-slate-900/90 text-white"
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
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 text-amber-500" />
            Mark as a Featured Project on my portfolio
          </span>
        </label>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <Link
            to="/projects"
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-semibold shadow-sm transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : isEditing ? 'Update Project' : 'Publish Project'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
