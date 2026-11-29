import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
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
  X
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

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

  // Social interactions: Likes & Bookmarks
  const [liking, setLiking] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);

  // Discussion / Comments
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
      <div className="max-w-5xl mx-auto px-4 py-10 space-y-6 animate-pulse">
        <div className="h-8 w-40 bg-slate-800 rounded-lg" />
        <div className="h-96 bg-slate-800/70 rounded-3xl" />
        <div className="h-48 bg-slate-800/50 rounded-2xl" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Project Not Found</h1>
        <Link to="/projects" className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
          Back to Projects
        </Link>
      </div>
    );
  }

  const isOwner = isAuthenticated && user?.id === project.owner?.id;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-500"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Projects
        </Link>

        <div className="flex items-center gap-2">
          {/* Like Button */}
          <button
            onClick={handleToggleLike}
            disabled={liking}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              project.is_liked
                ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-rose-400'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${project.is_liked ? 'fill-rose-500' : ''}`} />
            <span>{project.likes_count || 0}</span>
          </button>

          {/* Bookmark Button */}
          <button
            onClick={handleToggleBookmark}
            disabled={bookmarking}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              project.is_bookmarked
                ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-amber-400'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${project.is_bookmarked ? 'fill-amber-500' : ''}`} />
            <span>{project.is_bookmarked ? 'Saved' : 'Save'}</span>
          </button>

          {isOwner && (
            <>
              <button
                onClick={handleToggleFeatured}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  project.is_featured
                    ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <Star className={`w-3.5 h-3.5 ${project.is_featured ? 'fill-amber-500' : ''}`} />
                {project.is_featured ? 'Featured' : 'Feature'}
              </button>
              <Link
                to={`/projects/${project.id}/edit`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </Link>
              <button
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-semibold border border-rose-500/20"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Visuals, Docs, Reviews, Comments */}
        <div className="lg:col-span-2 space-y-8">
          {/* Cover + Screenshots */}
          <div className="space-y-3">
            <div className="relative aspect-video rounded-3xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg">
              <img
                src={project.featured_image || '/static/images/default.jpg'}
                alt={project.title}
                className="w-full h-full object-cover cursor-pointer"
                onClick={() => setLightboxImg(project.featured_image || '/static/images/default.jpg')}
                onError={(e) => {
                  e.target.src = '/static/images/default.jpg';
                }}
              />
            </div>

            {project.screenshots?.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {project.screenshots.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setLightboxImg(sc.image)}
                    className="aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 hover:border-brand-500 transition-colors"
                  >
                    <img src={sc.image} alt={sc.caption || 'Screenshot'} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title, Overview & Documentation */}
          <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {project.category && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-500 border border-brand-500/20 text-xs font-semibold">
                    <Layers className="w-3 h-3" />
                    {project.category.name}
                  </span>
                )}
                {project.is_featured && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 text-xs font-semibold">
                    <Star className="w-3 h-3 fill-amber-500" /> Featured
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {project.title}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {project.description || 'No description provided.'}
              </p>
            </div>

            {project.documentation && (
              <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-brand-500" />
                  Documentation & Architecture
                </h2>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap font-mono leading-relaxed">
                  {project.documentation}
                </div>
              </div>
            )}
          </div>

          {/* Threaded Discussion Section */}
          <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-brand-500" />
                Community Discussion ({project.comments_count || comments.length})
              </h2>
            </div>

            {/* Top-level comment input */}
            <form onSubmit={(e) => handleCreateComment(e)} className="space-y-3">
              <textarea
                rows={3}
                placeholder={
                  isAuthenticated
                    ? 'Share questions, feedback, or ideas with the developer community...'
                    : 'Sign in to join the discussion...'
                }
                value={newCommentBody}
                onChange={(e) => setNewCommentBody(e.target.value)}
                disabled={!isAuthenticated || submittingComment}
                className="w-full bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 disabled:opacity-50"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!isAuthenticated || submittingComment || !newCommentBody.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submittingComment && !replyingToId ? 'Posting...' : 'Post Comment'}</span>
                </button>
              </div>
            </form>

            {/* Comments List */}
            <div className="space-y-4 pt-2">
              {loadingComments ? (
                <p className="text-xs text-slate-500 py-4">Loading comments...</p>
              ) : comments.length > 0 ? (
                comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={comment.author?.imageURL || '/static/images/profiles/user-default.png'}
                          alt={comment.author?.name}
                          className="w-8 h-8 rounded-full object-cover bg-slate-800"
                        />
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {comment.author?.name || comment.author?.username}
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            @{comment.author?.username} • {new Date(comment.created).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {comment.is_owner && (
                        <button
                          onClick={() => handleDeleteComment(comment.id)}
                          className="text-slate-400 hover:text-rose-500 text-xs transition-colors p-1"
                          title="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line pl-10">
                      {comment.body}
                    </p>

                    {/* Reply Action */}
                    <div className="pl-10 flex items-center gap-3 pt-1">
                      {isAuthenticated && (
                        <button
                          onClick={() => {
                            setReplyingToId(replyingToId === comment.id ? null : comment.id);
                            setReplyBody('');
                          }}
                          className="text-xs font-semibold text-brand-500 hover:underline inline-flex items-center gap-1"
                        >
                          <CornerDownRight className="w-3 h-3" />
                          {replyingToId === comment.id ? 'Cancel reply' : 'Reply'}
                        </button>
                      )}
                    </div>

                    {/* Inline Reply Form */}
                    {replyingToId === comment.id && (
                      <div className="pl-10 pt-2 space-y-2">
                        <textarea
                          rows={2}
                          placeholder={`Reply to @${comment.author?.username}...`}
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 p-3 rounded-xl border border-slate-300 dark:border-slate-800 focus:outline-none focus:border-brand-500"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReplyingToId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs text-slate-500 hover:text-slate-700"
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

                    {/* Nested Replies */}
                    {comment.replies?.length > 0 && (
                      <div className="pl-10 space-y-3 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                        {comment.replies.map((reply) => (
                          <div
                            key={reply.id}
                            className="p-3 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <img
                                  src={reply.author?.imageURL || '/static/images/profiles/user-default.png'}
                                  alt={reply.author?.name}
                                  className="w-6 h-6 rounded-full object-cover"
                                />
                                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                  {reply.author?.name || reply.author?.username}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  {new Date(reply.created).toLocaleDateString()}
                                </span>
                              </div>
                              {reply.is_owner && (
                                <button
                                  onClick={() => handleDeleteComment(reply.id, comment.id)}
                                  className="text-slate-400 hover:text-rose-500 p-1"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pl-8">
                              {reply.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 text-center py-6">
                  No comments yet. Be the first to start the discussion!
                </p>
              )}
            </div>
          </div>

          {/* Reviews & Feedback */}
          <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Star className="w-4 h-4 text-brand-500" />
              Developer Reviews ({project.reviews?.length || 0})
            </h2>

            {!isOwner && (
              <div className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
                <textarea
                  rows={2}
                  placeholder="Add an optional review comment with your vote..."
                  value={voteBody}
                  onChange={(e) => setVoteBody(e.target.value)}
                  className="w-full bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 p-3 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-brand-500"
                />
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => handleVote('up')}
                    disabled={voting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-all disabled:opacity-50"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" /> Upvote
                  </button>
                  <button
                    onClick={() => handleVote('down')}
                    disabled={voting}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-rose-500/20 hover:text-rose-500 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-all disabled:opacity-50"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" /> Downvote
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {project.reviews?.length > 0 ? (
                project.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800/80 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {rev.owner_name || rev.owner_username || 'Developer'}
                      </span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                          rev.value === 'up'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : 'bg-rose-500/10 text-rose-500'
                        }`}
                      >
                        {rev.value === 'up' ? 'Upvoted' : 'Downvoted'}
                      </span>
                    </div>
                    {rev.body && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{rev.body}</p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">No reviews submitted yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Owner, Links, Feedback Stats, Tech Stack */}
        <div className="space-y-6">
          {/* Owner Card */}
          {project.owner && (
            <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Created By</p>
              <Link to={`/profile/${project.owner.id}`} className="flex items-center gap-3 group">
                <img
                  src={project.owner.profile_image || project.owner.imageURL || '/static/images/profiles/user-default.png'}
                  alt={project.owner.name}
                  className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors truncate">
                    {project.owner.name || project.owner.username}
                  </p>
                  <p className="text-xs text-slate-500 font-mono">@{project.owner.username}</p>
                </div>
              </Link>
              {project.owner.short_intro && (
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{project.owner.short_intro}</p>
              )}
              <Link
                to={`/profile/${project.owner.id}`}
                className="block text-center py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-brand-600 hover:text-white text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
              >
                View Developer Profile
              </Link>
            </div>
          )}

          {/* Links */}
          {(project.source_link || project.demo_link) && (
            <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Project Links</p>
              {project.demo_link && (
                <a
                  href={project.demo_link}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-all"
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
                  className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-all"
                >
                  <span>GitHub Repository</span>
                  <Github className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {/* Feedback Summary */}
          <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Community Rating</span>
              <span className="text-sm font-bold text-emerald-500 font-mono">{project.vote_ratio || 0}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${project.vote_ratio || 0}%` }}
              />
            </div>
            <p className="text-xs text-slate-500">{project.vote_total || 0} total community votes</p>
          </div>

          {/* Tech Stack */}
          <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Technologies</p>
            <div className="flex flex-wrap gap-1.5">
              {project.tags?.length > 0 ? (
                project.tags.map((tag) => (
                  <span
                    key={tag.id || tag.name}
                    className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono border border-slate-200 dark:border-slate-700/60"
                  >
                    {tag.name}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">No technologies tagged.</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Screenshot Lightbox */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <button
            className="absolute top-5 right-5 p-2 rounded-full bg-slate-800 text-white hover:bg-slate-700"
            onClick={() => setLightboxImg(null)}
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImg}
            alt="Enlarged screenshot"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete Project?</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              This will permanently remove <strong>{project.title}</strong> and all its screenshots and reviews.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteProject}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
