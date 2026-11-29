import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Github,
  Linkedin,
  Twitter,
  Youtube,
  Globe,
  UserPlus,
  UserCheck,
  Briefcase,
  GraduationCap,
  Code2,
  FolderGit2,
  CheckCircle2,
  Circle,
  Settings,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Calendar,
  X,
  Users,
  GitFork,
  ExternalLink,
  MessageSquare,
  Heart
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEFAULT_INTRO = 'This is a default bio. User has not added a bio yet.';

export default function DeveloperProfilePage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);
  const [followModal, setFollowModal] = useState(null); // null | 'followers' | 'following'
  const [followList, setFollowList] = useState([]);
  const [followListLoading, setFollowListLoading] = useState(false);
  const [githubData, setGithubData] = useState(null);
  const [loadingGithub, setLoadingGithub] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/v1/users/profiles/${id}/`);
        setProfile(res.data);
      } catch (err) {
        console.error('Failed to fetch profile:', err);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };

    const fetchGithub = async () => {
      setLoadingGithub(true);
      try {
        const res = await api.get(`/v1/users/profiles/${id}/github/`);
        setGithubData(res.data);
      } catch (err) {
        setGithubData(null);
      } finally {
        setLoadingGithub(false);
      }
    };

    fetchProfile();
    fetchGithub();
  }, [id]);

  const handleToggleFollow = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to follow developers.');
      return;
    }
    setFollowLoading(true);
    try {
      const res = await api.post(`/v1/users/profiles/${profile.id}/follow/`);
      setProfile((prev) => ({
        ...prev,
        is_following: res.data.following,
        followers_count: res.data.followers_count,
      }));
      toast.success(
        res.data.following
          ? `You are now following ${profile.name || profile.username}`
          : `Unfollowed ${profile.name || profile.username}`
      );
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Unable to update follow status.');
    } finally {
      setFollowLoading(false);
    }
  };

  const openFollowModal = async (type) => {
    setFollowModal(type);
    setFollowListLoading(true);
    try {
      const res = await api.get(`/v1/users/profiles/${profile.id}/${type}/`);
      setFollowList(res.data);
    } catch (err) {
      toast.error(`Failed to load ${type}.`);
      setFollowList([]);
    } finally {
      setFollowListLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-pulse">
        <div className="h-52 rounded-3xl bg-slate-800/70" />
        <div className="h-32 rounded-2xl bg-slate-800/50" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-72 rounded-2xl bg-slate-800/50" />
          <div className="lg:col-span-2 h-72 rounded-2xl bg-slate-800/50" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <Users className="w-12 h-12 text-slate-500 mx-auto" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Developer Not Found</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          This developer profile may have been removed or does not exist.
        </p>
        <Link
          to="/developers"
          className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold"
        >
          Browse Developers
        </Link>
      </div>
    );
  }

  const isOwnProfile = isAuthenticated && user?.id === profile.id;

  const socialLinks = [
    { url: profile.social_github, icon: Github, label: 'GitHub', prefix: 'https://github.com/' },
    { url: profile.social_linkedin, icon: Linkedin, label: 'LinkedIn', prefix: 'https://linkedin.com/in/' },
    { url: profile.social_twitter, icon: Twitter, label: 'Twitter', prefix: 'https://twitter.com/' },
    { url: profile.social_youtube, icon: Youtube, label: 'YouTube', prefix: 'https://youtube.com/' },
    { url: profile.social_website, icon: Globe, label: 'Website', prefix: 'https://' },
  ].filter((item) => Boolean(item.url));

  const formatUrl = (url, prefix) => (url.startsWith('http') ? url : `${prefix}${url}`);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Cover Banner + Profile Header Card */}
      <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
        <div className="relative h-40 sm:h-52 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 overflow-hidden">
          {profile.cover_image ? (
            <img
              src={profile.cover_image}
              alt="Profile cover"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          ) : (
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:20px_20px]" />
          )}
        </div>

        <div className="relative z-10 px-6 sm:px-8 pb-8">
          {/* Avatar + Action Buttons Bar (only avatar overlaps cover banner) */}
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div className="-mt-12 sm:-mt-16 relative z-20 flex-shrink-0">
              <img
                src={profile.profile_image || '/images/profiles/user-default.png'}
                alt={profile.name || profile.username}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-4 border-white dark:border-slate-900 bg-slate-800 shadow-lg"
                onError={(e) => {
                  e.target.src = '/images/profiles/user-default.png';
                }}
              />
            </div>

            {/* Action Buttons positioned cleanly below cover */}
            <div className="pt-3 flex flex-wrap items-center gap-2.5 ml-auto">
              {isOwnProfile ? (
                <>
                  <Link
                    to="/account/settings"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Edit Profile
                  </Link>
                  <Link
                    to="/projects/create"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    New Project
                  </Link>
                </>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={isAuthenticated ? `/messages?to=${profile.id}` : '/login'}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all"
                  >
                    <MessageSquare className="w-4 h-4 text-brand-500" />
                    Message
                  </Link>
                  <button
                    onClick={handleToggleFollow}
                    disabled={followLoading}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      profile.is_following
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-rose-500/10 hover:text-rose-500 border border-slate-300 dark:border-slate-700'
                        : 'bg-brand-600 hover:bg-brand-500 text-white shadow-md shadow-brand-500/20'
                    }`}
                  >
                    {profile.is_following ? (
                      <>
                        <UserCheck className="w-4 h-4" />
                        Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        Follow Developer
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Name & Badges cleanly below cover banner */}
          <div className="space-y-1.5 mb-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {profile.name || profile.username}
              </h1>
              {profile.is_email_verified && (
                <span
                  title="Verified Developer"
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
              {profile.open_to_collaborate && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                  <Sparkles className="w-3 h-3" />
                  Open to Collaborate
                </span>
              )}
            </div>
            <p className="text-sm font-mono text-slate-500 dark:text-slate-400">@{profile.username}</p>
          </div>

          {/* Headline & Meta Row */}
          <div className="space-y-4">
            {profile.short_intro && profile.short_intro !== DEFAULT_INTRO ? (
              <p className="text-base text-slate-700 dark:text-slate-300 font-medium max-w-3xl">
                {profile.short_intro}
              </p>
            ) : isOwnProfile ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 italic">
                No headline added yet —{' '}
                <Link to="/account/settings" className="text-brand-500 hover:underline not-italic font-semibold">
                  complete your developer intro
                </Link>
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              {profile.location && profile.location.trim() !== 'Earth' && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {profile.location}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Joined {new Date(profile.created).toLocaleDateString()}
              </span>
              <button
                onClick={() => openFollowModal('followers')}
                className="hover:text-brand-500 transition-colors"
              >
                <strong className="text-slate-900 dark:text-white">{profile.followers_count || 0}</strong> Followers
              </button>
              <button
                onClick={() => openFollowModal('following')}
                className="hover:text-brand-500 transition-colors"
              >
                <strong className="text-slate-900 dark:text-white">{profile.following_count || 0}</strong> Following
              </button>
              <span>
                <strong className="text-slate-900 dark:text-white">{profile.projects?.length || 0}</strong> Projects
              </span>
            </div>

            {socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {socialLinks.map((soc) => {
                  const Icon = soc.icon;
                  return (
                    <a
                      key={soc.label}
                      href={formatUrl(soc.url, soc.prefix)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium border border-slate-200 dark:border-slate-700/60 transition-colors"
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{soc.label}</span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Sidebar: Profile Completion (Own), Bio, Skills */}
        <div className="space-y-6">
          {isOwnProfile && (
            <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">Profile Completion</h2>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-500">
                  {profile.completion_percentage}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-brand-600 to-emerald-500 transition-all duration-500"
                  style={{ width: `${profile.completion_percentage}%` }}
                />
              </div>
              <ul className="space-y-2">
                {profile.completion_checklist?.map((item) => (
                  <li key={item.key} className="flex items-center gap-2 text-xs">
                    {item.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 dark:text-slate-600 flex-shrink-0" />
                    )}
                    <span className={item.completed ? 'text-slate-500 line-through' : 'text-slate-700 dark:text-slate-300'}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
              {profile.completion_percentage < 100 && (
                <Link
                  to="/account/settings"
                  className="block text-center py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-brand-600 hover:text-white text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                >
                  Complete Your Profile
                </Link>
              )}
            </div>
          )}

          {/* About / Bio */}
          <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">About</h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {profile.bio || 'No detailed bio provided yet.'}
            </p>
          </div>

          {/* Skills */}
          <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-brand-500" />
                Skills & Stack
              </h2>
            </div>
            {profile.skills?.length > 0 ? (
              <div className="space-y-3">
                {profile.skills.map((skill) => (
                  <div
                    key={skill.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white font-mono">{skill.name}</p>
                    {skill.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {skill.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No skills added yet.</p>
            )}
          </div>
        </div>

        {/* Right Content: Projects, Experience, Education */}
        <div className="lg:col-span-2 space-y-8">
          {/* Portfolio Projects */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FolderGit2 className="w-5 h-5 text-brand-500" />
                Portfolio Projects
              </h2>
              {isOwnProfile && (
                <Link to="/projects/create" className="text-xs font-semibold text-brand-500 hover:underline">
                  + Add Project
                </Link>
              )}
            </div>

            {profile.projects?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {profile.projects.map((proj) => (
                  <Link
                    key={proj.id}
                    to={`/projects/${proj.id}`}
                    className="group bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-brand-500/50 rounded-2xl overflow-hidden transition-all flex flex-col shadow-sm"
                  >
                    <div className="relative aspect-video bg-slate-950 overflow-hidden">
                      <img
                        src={proj.featured_image || '/static/images/default.jpg'}
                        alt={proj.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.target.src = '/static/images/default.jpg';
                        }}
                      />
                      {proj.is_featured && (
                        <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-amber-500/95 text-slate-950 text-[10px] font-bold flex items-center gap-1 shadow-sm">
                          <Star className="w-3 h-3 fill-slate-950" /> Featured
                        </span>
                      )}
                      {proj.vote_ratio > 0 && (
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-slate-950/80 backdrop-blur border border-slate-800 text-[10px] font-semibold text-emerald-400 flex items-center gap-1">
                          <Star className="w-3 h-3 fill-emerald-400" /> {proj.vote_ratio}%
                        </span>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        {proj.category?.name && (
                          <span className="inline-block text-[10px] px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-500 font-semibold mb-1.5">
                            {proj.category.name}
                          </span>
                        )}
                        <h3 className="font-semibold text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors line-clamp-1">
                          {proj.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                          {proj.description || 'No description provided.'}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/70">
                        <div className="flex flex-wrap gap-1.5">
                          {proj.tags?.slice(0, 3).map((tag) => (
                            <span
                              key={tag.id || tag.name}
                              className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono"
                            >
                              {tag.name}
                            </span>
                          ))}
                        </div>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1 flex-shrink-0">
                          <Heart className="w-3 h-3 text-rose-400" /> {proj.likes_count || 0}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
                <p className="text-sm text-slate-500">No projects showcased yet.</p>
              </div>
            )}
          </section>

          {/* GitHub Integration Showcase */}
          {(githubData?.connected || profile.github_username || profile.social_github) && (() => {
            const ghHandle = githubData?.username || profile.github_username || (profile.social_github?.split('/').filter(Boolean).pop()) || profile.username;
            const ghProfileUrl = `https://github.com/${ghHandle}`;
            const sourceRepos = (profile.projects || []).filter((p) => p.source_link);

            return (
              <section className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Github className="w-5 h-5 text-slate-900 dark:text-white" />
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        GitHub Repositories
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono font-normal">
                          @{ghHandle}
                        </span>
                      </h2>
                    </div>
                  </div>

                  <a
                    href={ghProfileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-500 hover:underline"
                  >
                    <span>View on GitHub</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {githubData?.github_profile && (
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    {githubData.github_profile.public_repos != null && (
                      <span>
                        <strong className="text-slate-900 dark:text-white">{githubData.github_profile.public_repos}</strong> public repos
                      </span>
                    )}
                    {githubData.github_profile.followers != null && (
                      <span>
                        <strong className="text-slate-900 dark:text-white">{githubData.github_profile.followers}</strong> followers
                      </span>
                    )}
                  </div>
                )}

                {githubData?.repos?.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {githubData.repos.map((repo) => (
                      <a
                        key={repo.id || repo.name}
                        href={repo.html_url}
                        target="_blank"
                        rel="noreferrer"
                        className="group p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 hover:border-brand-500 transition-colors flex flex-col justify-between space-y-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-brand-500 truncate font-mono">
                              {repo.name}
                            </p>
                            <ExternalLink className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                          </div>
                          {repo.description && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                              {repo.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/50 dark:border-slate-800/50">
                          {repo.language ? (
                            <span className="flex items-center gap-1 font-mono text-[10px]">
                              <span className="w-2 h-2 rounded-full bg-brand-500" />
                              {repo.language}
                            </span>
                          ) : (
                            <span />
                          )}
                          <div className="flex items-center gap-2">
                            {repo.stars > 0 && (
                              <span className="flex items-center gap-0.5">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {repo.stars}
                              </span>
                            )}
                            {repo.forks > 0 && (
                              <span className="flex items-center gap-0.5">
                                <GitFork className="w-3 h-3" />
                                {repo.forks}
                              </span>
                            )}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (githubData?.offline || githubData?.rate_limited) ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {githubData.rate_limited
                          ? 'GitHub public API rate limit reached for this session.'
                          : 'Live GitHub repository sync unavailable offline.'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Visit @{ghHandle} directly on GitHub to explore all public commits &amp; repositories.
                      </p>
                    </div>
                    <a
                      href={`${ghProfileUrl}?tab=repositories`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-brand-600 text-white text-xs font-semibold transition-colors"
                    >
                      <Github className="w-3.5 h-3.5" />
                      Open GitHub Repos
                    </a>
                  </div>
                ) : sourceRepos.length > 0 ? (
                  <div className="space-y-2.5 pt-1">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Open-source &amp; organization repositories maintained by {profile.name || profile.username}:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {sourceRepos.slice(0, 6).map((repo) => {
                        const slugMatch = repo.source_link.match(/github\.com\/([^/?#]+\/[^/?#]+)/i);
                        const repoLabel = slugMatch ? slugMatch[1] : repo.title;
                        return (
                          <a
                            key={repo.id}
                            href={repo.source_link}
                            target="_blank"
                            rel="noreferrer"
                            className="group p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 hover:border-brand-500 transition-colors flex flex-col justify-between space-y-2"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-brand-500 truncate font-mono">
                                  {repoLabel}
                                </p>
                                <ExternalLink className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                              </div>
                              {repo.description && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                                  {repo.description}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/50 dark:border-slate-800/50">
                              <span className="font-mono text-[10px]">
                                {repo.tags?.[0]?.name || repo.category?.name || 'Open Source'}
                              </span>
                              <span className="flex items-center gap-1">
                                <Heart className="w-3 h-3 text-rose-400" /> {repo.likes_count || 0}
                              </span>
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No public repositories listed.</p>
                )}
              </section>
            );
          })()}

          {/* Work Experience */}
          <section className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-brand-500" />
              Experience
            </h2>
            {profile.experiences?.length > 0 ? (
              <div className="space-y-5">
                {profile.experiences.map((exp) => (
                  <div key={exp.id} className="relative pl-5 border-l-2 border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-brand-500 absolute -left-[6px] top-1.5" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{exp.title}</h3>
                      <span className="text-xs font-mono text-slate-500">
                        {exp.start_date} — {exp.is_current ? 'Present' : exp.end_date || 'N/A'}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-brand-500">
                      {exp.company} {exp.location ? `• ${exp.location}` : ''}
                    </p>
                    {exp.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                        {exp.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No work experience listed yet.</p>
            )}
          </section>

          {/* Education */}
          <section className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-brand-500" />
              Education
            </h2>
            {profile.educations?.length > 0 ? (
              <div className="space-y-4">
                {profile.educations.map((edu) => (
                  <div key={edu.id} className="relative pl-5 border-l-2 border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 absolute -left-[6px] top-1.5" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{edu.institution}</h3>
                      <span className="text-xs font-mono text-slate-500">
                        {edu.start_year} — {edu.end_year || 'Present'}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {edu.degree} {edu.field_of_study ? `in ${edu.field_of_study}` : ''}
                    </p>
                    {edu.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                        {edu.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No education history listed yet.</p>
            )}
          </section>
        </div>
      </div>

      {/* Followers / Following Modal */}
      {followModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full max-h-[75vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white capitalize">
                {followModal}
              </h3>
              <button
                onClick={() => setFollowModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3">
              {followListLoading ? (
                <p className="text-xs text-slate-500 text-center py-6">Loading...</p>
              ) : followList.length > 0 ? (
                followList.map((dev) => (
                  <Link
                    key={dev.id}
                    to={`/profile/${dev.id}`}
                    onClick={() => setFollowModal(null)}
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <img
                      src={dev.profile_image || '/images/profiles/user-default.png'}
                      alt={dev.name}
                      className="w-10 h-10 rounded-full object-cover"
                      onError={(e) => {
                        e.target.src = '/images/profiles/user-default.png';
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {dev.name || dev.username}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono">@{dev.username}</p>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="text-xs text-slate-500 text-center py-6">No users found.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
