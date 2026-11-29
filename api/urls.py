from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)
from . import (
    views,
    views_auth,
    views_users,
    views_projects,
    views_social,
    views_github,
    views_collaborations,
    views_messages,
    views_analytics,
    views_stats,
)

urlpatterns = [
    # OpenAPI 3.0 & Swagger Documentation
    path('schema/', SpectacularAPIView.as_view(), name='schema'),
    path('docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # SimpleJWT Token Auth
    path('users/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('users/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # Core Routes Index
    path('', views.getRoutes, name='api-routes'),

    # Legacy Project Endpoints (Preserved for compatibility)
    path('projects/', views.getProjects, name='api-projects'),
    path('projects/<str:pk>/', views.getProject, name='api-project-detail'),
    path('projects/<str:pk>/vote/', views.projectVote, name='api-project-vote'),
    path('remove-tag/', views.removeTag, name='api-remove-tag'),

    # DevSearch 2.0 v1 Auth Endpoints
    path('v1/auth/register/', views_auth.register_user, name='v1-auth-register'),
    path('v1/auth/verify-email/', views_auth.verify_email, name='v1-auth-verify-email'),
    path('v1/auth/resend-verification/', views_auth.resend_verification, name='v1-auth-resend-verification'),
    path('v1/auth/password-reset/', views_auth.request_password_reset, name='v1-auth-password-reset'),
    path('v1/auth/password-reset-confirm/', views_auth.confirm_password_reset, name='v1-auth-password-reset-confirm'),
    path('v1/auth/change-password/', views_auth.change_password, name='v1-auth-change-password'),

    # DevSearch 2.0 v1 Users & Profiles Endpoints
    path('v1/users/me/', views_users.current_user, name='v1-users-me'),
    path('v1/users/profiles/', views_users.get_profiles, name='v1-users-profiles'),
    path('v1/users/profiles/<str:pk>/', views_users.get_profile, name='v1-user-profile-detail'),
    path('v1/users/profiles/<str:pk>/follow/', views_users.toggle_follow, name='v1-user-follow'),
    path('v1/users/profiles/<str:pk>/followers/', views_users.profile_followers, name='v1-user-followers'),
    path('v1/users/profiles/<str:pk>/following/', views_users.profile_following, name='v1-user-following'),
    path('v1/users/profiles/<str:pk>/github/', views_github.developer_github_overview, name='v1-user-github'),

    path('v1/users/skills/', views_users.skills_list_create, name='v1-users-skills'),
    path('v1/users/skills/<str:pk>/', views_users.skill_detail, name='v1-users-skill-detail'),
    path('v1/users/experiences/', views_users.experiences_list_create, name='v1-users-experiences'),
    path('v1/users/experiences/<str:pk>/', views_users.experience_detail, name='v1-users-experience-detail'),
    path('v1/users/educations/', views_users.educations_list_create, name='v1-users-educations'),
    path('v1/users/educations/<str:pk>/', views_users.education_detail, name='v1-users-education-detail'),

    # DevSearch 2.0 v1 Portfolio & Categories Endpoints
    path('v1/categories/', views_projects.categories_list, name='v1-categories'),
    path('v1/projects/', views_projects.projects_list_create, name='v1-projects'),
    path('v1/projects/<str:pk>/', views_projects.project_detail_update_delete, name='v1-project-detail'),
    path('v1/projects/<str:pk>/screenshots/', views_projects.project_screenshots_upload, name='v1-project-screenshots'),
    path('v1/projects/<str:pk>/screenshots/<str:screenshot_id>/', views_projects.project_screenshot_delete, name='v1-project-screenshot-delete'),
    path('v1/projects/<str:pk>/toggle-feature/', views_projects.project_toggle_feature, name='v1-project-toggle-feature'),

    # DevSearch 2.0 v1 Social Endpoints (Phase 5)
    path('v1/projects/<str:pk>/like/', views_social.toggle_like, name='v1-project-like'),
    path('v1/projects/<str:pk>/bookmark/', views_social.toggle_bookmark, name='v1-project-bookmark'),
    path('v1/projects/<str:pk>/comments/', views_social.project_comments, name='v1-project-comments'),
    path('v1/projects/comments/<str:comment_id>/', views_social.comment_detail, name='v1-comment-detail'),
    path('v1/users/me/bookmarks/', views_social.my_bookmarks, name='v1-my-bookmarks'),
    path('v1/search/', views_social.unified_search, name='v1-search'),
    path('v1/feed/', views_social.community_feed, name='v1-feed'),

    # DevSearch 2.0 v1 Collaboration Hub (Phase 7)
    path('v1/collaborations/', views_collaborations.opportunities_list_create, name='v1-collaborations'),
    path('v1/collaborations/<str:pk>/', views_collaborations.opportunity_detail, name='v1-collaboration-detail'),
    path('v1/collaborations/<str:pk>/apply/', views_collaborations.apply_to_opportunity, name='v1-collaboration-apply'),
    path('v1/collaborations/<str:pk>/applications/', views_collaborations.opportunity_applications, name='v1-collaboration-applications'),
    path('v1/collaborations/applications/<str:application_id>/', views_collaborations.application_decision, name='v1-application-decision'),
    path('v1/users/me/collaborations/', views_collaborations.my_collaborations, name='v1-my-collaborations'),

    # DevSearch 2.0 v1 Messaging & Notifications (Phase 8)
    path('v1/messages/', views_messages.messages_list_create, name='v1-messages'),
    path('v1/messages/unread-count/', views_messages.unread_messages_count, name='v1-messages-unread-count'),
    path('v1/messages/<str:pk>/', views_messages.message_detail_delete, name='v1-message-detail'),
    path('v1/notifications/', views_messages.notifications_list, name='v1-notifications'),
    path('v1/notifications/unread-count/', views_messages.unread_notifications_count, name='v1-notifications-unread-count'),
    path('v1/notifications/mark-all-read/', views_messages.mark_all_notifications_read, name='v1-notifications-mark-all-read'),
    path('v1/notifications/<str:pk>/read/', views_messages.mark_notification_read, name='v1-notification-read'),

    # DevSearch 2.0 v1 Developer Analytics (Phase 9)
    path('v1/analytics/me/', views_analytics.developer_analytics, name='v1-analytics-me'),

    # DevSearch 2.0 v1 Platform Stats (public)
    path('v1/stats/', views_stats.platform_stats, name='v1-stats'),
]
