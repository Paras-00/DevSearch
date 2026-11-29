import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Github,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
  Star,
  Edit3,
  Trash2,
  BookOpen,
  Layers,
  MessageSquare,
  Heart,
  Bookmark,
  CornerDownRight,
  Send,
  X,
  Maximize2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  PageShell,
  ConfirmDialog,
  EASE_OUT_EXPO,
} from '../components/common/MotionPrimitives';

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lightboxImg, setLightboxImg] = useState(null);
  const [voteBody, setVoteBody] = useState('');
  const [voting, setVoting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [liking, setLiking] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);

  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newCommentBody, setNewCommentBody] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyBody, setReplyBody] = useState('');

  const fetchComments = async () => {
    setLoadingComments(true);
    try {
      const res = await api.get(`/v1/projects/${id}/comments/`);
      const list = Array.isArray(res.data) ? res.data : res.data.results || [];
      setComments(list);
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoadingComments(false);
    }
  };

  useEffect(() => {
    const fetchProject = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/v1/projects/${id}/`);
        setProject(res.data);
      } catch (err) {
        console.error('Error loading project:', err);
        setProject(null);
      } finally {
        setLoading(false);
      }
    };
    fetchProject();
    fetchComments();
  }, [id]);

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to like this project.');
      return;
    }
    setLiking(true);
    try {
      const res = await api.post(`/v1/projects/${project.id}/like/`);
      setProject((prev) => ({
        ...prev,
        is_liked: res.data.liked,
        likes_count: res.data.likes_count,
      }));
    } catch {
      toast.error('Failed to update like.');
    } finally {
      setLiking(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to bookmark this project.');
      return;
    }
    setBookmarking(true);
    try {
      const res = await api.post(`/v1/projects/${project.id}/bookmark/`);
      setProject((prev) => ({
        ...prev,
        is_bookmarked: res.data.bookmarked,
        bookmarks_count: res.data.bookmarks_count,
      }));
      toast.success(res.data.bookmarked ? 'Saved to bookmarks' : 'Removed from bookmarks');
    } catch {
      toast.error('Failed to update bookmark.');
    } finally {
      setBookmarking(false);
    }
  };

  const handleVote = async (value) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to submit feedback.');
      return;
    }
    setVoting(true);
    try {
      const res = await api.post(`/projects/${project.id}/vote/`, {
        value,
        body: voteBody.trim(),
      });
      setProject(res.data);
      setVoteBody('');
      toast.success('Feedback recorded!');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Unable to submit vote.');
    } finally {
      setVoting(false);
    }
  };

  const handleToggleFeatured = async () => {
    try {
      const res = await api.post(`/v1/projects/${project.id}/toggle-feature/`);
      setProject((prev) => ({ ...prev, is_featured: res.data.is_featured }));
      toast.success(res.data.is_featured ? 'Project featured!' : 'Removed from featured.');
    } catch {
      toast.error('Failed to update featured status.');
    }
  };

  const handleDeleteProject = async () => {
    try {
      await api.delete(`/v1/projects/${project.id}/`);
      toast.success('Project deleted.');
      navigate('/projects');
    } catch {
      toast.error('Failed to delete project.');
    }
  };

  const handleCreateComment = async (e, parentId = null) => {
    if (e) e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in to join the discussion.');
      return;
    }
    const body = parentId ? replyBody.trim() : newCommentBody.trim();
    if (!body) return;

    setSubmittingComment(true);
    try {
      const payload = { body };
      if (parentId) payload.parent_id = parentId;

      const res = await api.post(`/v1/projects/${project.id}/comments/`, payload);
      if (parentId) {
        setComments((prev) =>
          prev.map((c) =>
            c.id === parentId
              ? { ...c, replies: [...(c.replies || []), res.data], reply_count: (c.reply_count || 0) + 1 }
              : c
          )
        );
        setReplyingToId(null);
        setReplyBody('');
      } else {
        setComments((prev) => [res.data, ...prev]);
        setNewCommentBody('');
      }
      setProject((prev) => ({ ...prev, comments_count: (prev.comments_count || 0) + 1 }));
      toast.success('Comment posted!');
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to post comment.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId, parentId = null) => {
    try {
      await api.delete(`/v1/projects/comments/${commentId}/`);
      if (parentId) {
        setComments((prev) =>
          prev.map((c) =>
            c.id === parentId
              ? {
                  ...c,
                  replies: (c.replies || []).filter((r) => r.id !== commentId),
                  reply_count: Math.max(0, (c.reply_count || 1) - 1),
                }
              : c
          )
        );
      } else {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
      }
      setProject((prev) => ({ ...prev, comments_count: Math.max(0, (prev.comments_count || 1) - 1) }));
      toast.success('Comment removed.');
    } catch {
      toast.error('Failed to delete comment.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-8 w-40 shimmer-block rounded-lg" />
        <div className="h-96 shimmer-block rounded-2xl" />
        <div className="h-48 shimmer-block rounded-2xl" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-zinc-900 dark:text-white">Project Not Found</h1>
        <Link to="/projects" className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-semibold">
          Back to Projects
        </Link>
      </div>
    );
  }

  const isOwner = isAuthenticated && user?.id === project.owner?.id;

  return (
    <PageShell className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Projects</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={handleToggleLike}
            disabled={liking}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
              project.is_liked
                ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                : 'surface-card text-zinc-600 dark:text-zinc-300 hover:border-rose-400/50'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${project.is_liked ? 'fill-rose-500' : ''}`} />
            <span className="font-mono">{project.likes_count || 0}</span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={handleToggleBookmark}
            disabled={bookmarking}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
              project.is_bookmarked
                ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                : 'surface-card text-zinc-600 dark:text-zinc-300 hover:border-amber-400/50'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${project.is_bookmarked ? 'fill-amber-500' : ''}`} />
            <span>{project.is_bookmarked ? 'Saved' : 'Save'}</span>
          </motion.button>

          {isOwner && (
            <>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleToggleFeatured}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  project.is_featured
                    ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                    : 'surface-card text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${project.is_featured ? 'fill-amber-500' : ''}`} />
                <span>{project.is_featured ? 'Featured' : 'Feature'}</span>
              </motion.button>
              <Link
                to={`/projects/${project.id}/edit`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl surface-card text-zinc-800 dark:text-zinc-200 text-xs font-semibold hover:border-brand-500/40"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </Link>
              <button
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-semibold border border-rose-500/20 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-8">
          {/* Cover + Screenshots */}
          <div className="space-y-3">
            <div
              onClick={() => setLightboxImg(project.featured_image || '/static/images/default.jpg')}
              className="group relative aspect-video rounded-2xl overflow-hidden bg-obsidian-950 border border-zinc-200 dark:border-white/10 shadow-xl cursor-pointer"
            >
              <img
                src={project.featured_image || '/static/images/default.jpg'}
                alt={project.title}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                onError={(e) => {
                  e.target.src = '/static/images/default.jpg';
                }}
              />
              <div className="absolute inset-0 bg-obsidian-950/0 group-hover:bg-obsidian-950/20 transition-colors flex items-end justify-end p-4">
                <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-950/80 backdrop-blur-md border border-white/10 text-white text-[11px] font-medium">
                  <Maximize2 className="w-3.5 h-3.5" /> Inspect
                </span>
              </div>
            </div>

            {project.screenshots?.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {project.screenshots.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setLightboxImg(sc.image)}
                    className="aspect-video rounded-xl overflow-hidden border border-zinc-200 dark:border-white/10 hover:border-brand-500 transition-all hover:scale-[1.02]"
                  >
                    <img src={sc.image} alt={sc.caption || 'Screenshot'} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title, Overview & Documentation */}
          <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {project.category && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 text-[11px] font-mono font-semibold">
                    <Layers className="w-3 h-3" />
                    {project.category.name}
                  </span>
                )}
                {project.is_featured && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[11px] font-mono font-semibold">
                    <Star className="w-3 h-3 fill-amber-500" /> Featured
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
                {project.title}
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                {project.description || 'No description provided.'}
              </p>
            </div>

            {project.documentation && (
              <div className="pt-6 border-t border-zinc-200/80 dark:border-white/[0.07] space-y-3">
                <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-brand-500" />
                  Documentation &amp; Architecture
                </h2>
                <div className="p-5 rounded-xl bg-zinc-50 dark:bg-obsidian-950/85 border border-zinc-200/80 dark:border-white/[0.07] text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap font-mono leading-relaxed">
                  {project.documentation}
                </div>
              </div>
            )}
          </div>

          {/* Threaded Discussion */}
          <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
            <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-brand-500" />
              <span>Community Discussion ({project.comments_count || comments.length})</span>
            </h2>

            <form onSubmit={(e) => handleCreateComment(e)} className="space-y-3">
              <textarea
                rows={3}
                placeholder={
                  isAuthenticated
                    ? 'Share technical questions, feedback, or suggestions...'
                    : 'Sign in to join the discussion...'
                }
                value={newCommentBody}
                onChange={(e) => setNewCommentBody(e.target.value)}
                disabled={!isAuthenticated || submittingComment}
                className="w-full bg-zinc-50 dark:bg-obsidian-950 text-sm text-zinc-900 dark:text-zinc-100 p-3.5 rounded-xl border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 disabled:opacity-50 transition-all"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!isAuthenticated || submittingComment || !newCommentBody.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 active:scale-[0.97]"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submittingComment && !replyingToId ? 'Posting...' : 'Post Comment'}</span>
                </button>
              </div>
            </form>

            <div className="space-y-4 pt-2">
              {loadingComments ? (
                <p className="text-xs text-zinc-500 py-4 font-mono">Loading discussion...</p>
              ) : comments.length > 0 ? (
                comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="p-4 rounded-xl bg-zinc-50/80 dark:bg-obsidian-950/60 border border-zinc-200/70 dark:border-white/[0.06] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={comment.author?.imageURL || '/static/images/profiles/user-default.png'}
                          alt={comment.author?.name}
                          className="w-8 h-8 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-white/10"
                        />
                        <div>
                          <p className="text-xs font-bold text-zinc-900 dark:text-white">
                            {comment.author?.name || comment.author?.username}
                          </p>
                          <p className="text-[10px] text-zinc-500 font-mono">
                            @{comment.author?.username} • {new Date(comment.created).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {comment.is_owner && (
                        <button
                          onClick={() => handleDeleteComment(comment.id)}
                          className="text-zinc-400 hover:text-rose-500 text-xs transition-colors p-1"
                          title="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line pl-10">
                      {comment.body}
                    </p>

                    <div className="pl-10 flex items-center gap-3 pt-1">
                      {isAuthenticated && (
                        <button
                          onClick={() => {
                            setReplyingToId(replyingToId === comment.id ? null : comment.id);
                            setReplyBody('');
                          }}
                          className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
                        >
                          <CornerDownRight className="w-3 h-3" />
                          {replyingToId === comment.id ? 'Cancel reply' : 'Reply'}
                        </button>
                      )}
                    </div>

                    {replyingToId === comment.id && (
                      <div className="pl-10 pt-2 space-y-2">
                        <textarea
                          rows={2}
                          placeholder={`Reply to @${comment.author?.username}...`}
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                          className="w-full bg-white dark:bg-obsidian-900 text-xs text-zinc-900 dark:text-zinc-100 p-3 rounded-xl border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-brand-500"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReplyingToId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-white"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCreateComment(null, comment.id)}
                            disabled={submittingComment || !replyBody.trim()}
                            className="px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold disabled:opacity-50"
                          >
                            {submittingComment ? 'Sending...' : 'Send Reply'}
                          </button>
                        </div>
                      </div>
                    )}

                    {comment.replies?.length > 0 && (
                      <div className="ml-5 pl-5 border-l border-zinc-200 dark:border-white/10 space-y-3 pt-2">
                        {comment.replies.map((reply) => (
                          <div
                            key={reply.id}
                            className="p-3 rounded-xl bg-white dark:bg-obsidian-900/90 border border-zinc-200/80 dark:border-white/[0.06] space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <img
                                  src={reply.author?.imageURL || '/static/images/profiles/user-default.png'}
                                  alt={reply.author?.name}
                                  className="w-6 h-6 rounded-full object-cover"
                                />
                                <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                                  {reply.author?.name || reply.author?.username}
                                </span>
                                <span className="text-[10px] text-zinc-500 font-mono">
                                  {new Date(reply.created).toLocaleDateString()}
                                </span>
                              </div>
                              {reply.is_owner && (
                                <button
                                  onClick={() => handleDeleteComment(reply.id, comment.id)}
                                  className="text-zinc-400 hover:text-rose-500 p-1"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed pl-8">
                              {reply.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-zinc-500 text-center py-6">
                  No comments yet. Be the first to start the discussion.
                </p>
              )}
            </div>
          </div>

          {/* Reviews & Feedback */}
          <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
            <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Star className="w-4 h-4 text-brand-500" />
              <span>Developer Reviews ({project.reviews?.length || 0})</span>
            </h2>

            {!isOwner && (
              <div className="space-y-3 p-4 rounded-xl bg-zinc-50 dark:bg-obsidian-950/70 border border-zinc-200/80 dark:border-white/[0.07]">
                <textarea
                  rows={2}
                  placeholder="Add an optional review note with your vote..."
                  value={voteBody}
                  onChange={(e) => setVoteBody(e.target.value)}
                  className="w-full bg-white dark:bg-obsidian-900 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 p-3 rounded-xl border border-zinc-200 dark:border-white/10 focus:outline-none focus:border-brand-500"
                />
                <div className="flex items-center gap-2.5">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleVote('up')}
                    disabled={voting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-all disabled:opacity-50"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" /> Upvote
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleVote('down')}
                    disabled={voting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-200/80 dark:bg-white/[0.06] hover:bg-rose-500/15 hover:text-rose-500 text-zinc-700 dark:text-zinc-300 text-xs font-semibold transition-all disabled:opacity-50"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" /> Downvote
                  </motion.button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {project.reviews?.length > 0 ? (
                project.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-xl bg-zinc-50/80 dark:bg-obsidian-950/50 border border-zinc-200/70 dark:border-white/[0.06] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-900 dark:text-white">
                        {rev.owner_name || rev.owner_username || 'Developer'}
                      </span>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-md font-semibold ${
                          rev.value === 'up'
                            ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20'
                            : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                        }`}
                      >
                        {rev.value === 'up' ? 'Upvoted' : 'Downvoted'}
                      </span>
                    </div>
                    {rev.body && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{rev.body}</p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-zinc-500">No reviews submitted yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {project.owner && (
            <div className="surface-card rounded-2xl p-5 space-y-4">
              <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-500">Created By</p>
              <Link to={`/profile/${project.owner.id}`} className="flex items-center gap-3 group">
                <img
                  src={project.owner.profile_image || project.owner.imageURL || '/static/images/profiles/user-default.png'}
                  alt={project.owner.name}
                  className="w-12 h-12 rounded-xl object-cover ring-1 ring-zinc-200 dark:ring-white/10"
                />
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-zinc-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors truncate">
                    {project.owner.name || project.owner.username}
                  </p>
                  <p className="text-xs text-zinc-500 font-mono">@{project.owner.username}</p>
                </div>
              </Link>
              {project.owner.short_intro && (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">{project.owner.short_intro}</p>
              )}
              <Link
                to={`/profile/${project.owner.id}`}
                className="block text-center py-2.5 rounded-xl bg-zinc-100 dark:bg-white/[0.06] hover:bg-brand-600 hover:text-white text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors"
              >
                View Developer Profile
              </Link>
            </div>
          )}

          {(project.source_link || project.demo_link) && (
            <div className="surface-card rounded-2xl p-5 space-y-3">
              <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-500">Project Links</p>
              {project.demo_link && (
                <a
                  href={project.demo_link}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-all shadow-sm"
                >
                  <span>Live Deployment</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {project.source_link && (
                <a
                  href={project.source_link}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-white/[0.06] hover:bg-zinc-200 dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-200 text-xs font-semibold border border-zinc-200/80 dark:border-white/[0.08] transition-all"
                >
                  <span>GitHub Repository</span>
                  <Github className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          <div className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-500">
                Community Rating
              </span>
              <span className="text-sm font-bold text-brand-500 font-mono">{project.vote_ratio || 0}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-zinc-200 dark:bg-white/[0.07] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${project.vote_ratio || 0}%` }}
                transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
                className="h-full bg-gradient-to-r from-brand-600 to-cyanpulse-400 rounded-full"
              />
            </div>
            <p className="text-xs text-zinc-500 font-mono">{project.vote_total || 0} community votes</p>
          </div>

          <div className="surface-card rounded-2xl p-5 space-y-3">
            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-zinc-500">Technologies</p>
            <div className="flex flex-wrap gap-1.5">
              {project.tags?.length > 0 ? (
                project.tags.map((tag) => (
                  <Link
                    key={tag.id || tag.name}
                    to={`/projects?tag=${encodeURIComponent(tag.name)}`}
                    className="text-xs px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-white/[0.04] text-zinc-700 dark:text-zinc-300 font-mono border border-zinc-200/70 dark:border-white/[0.07] hover:border-brand-500/40 hover:text-brand-500 transition-colors"
                  >
                    {tag.name}
                  </Link>
                ))
              ) : (
                <span className="text-xs text-zinc-500">No technologies tagged.</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Animated Screenshot Lightbox */}
      <AnimatePresence>
        {lightboxImg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-obsidian-950/90 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setLightboxImg(null)}
          >
            <button
              className="absolute top-5 right-5 p-2.5 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-colors"
              onClick={() => setLightboxImg(null)}
            >
              <X className="w-5 h-5" />
            </button>
            <motion.img
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              src={lightboxImg}
              alt="Enlarged screenshot"
              className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl border border-white/10"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDeleteProject}
        title="Delete Project?"
        description={`This will permanently remove "${project.title}" along with all screenshots, comments, and reviews.`}
        confirmText="Delete Project"
      />
    </PageShell>
  );
}
