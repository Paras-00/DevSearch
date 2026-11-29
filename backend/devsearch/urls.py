import os
from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static

from django.contrib.auth import views as auth_views
from .views import spa_fallback


urlpatterns = [
    path('admin/', admin.site.urls),
    path('projects/', include('projects.urls')),
    path('', include('users.urls')),
    path('api/', include('api.urls')),

    path('reset_password/', auth_views.PasswordResetView.as_view(template_name="reset_password.html"),
         name="reset_password"),

    path('reset_password_sent/', auth_views.PasswordResetDoneView.as_view(template_name="reset_password_sent.html"),
         name="password_reset_done"),

    path('reset/<uidb64>/<token>/', auth_views.PasswordResetConfirmView.as_view(template_name="reset.html"),
         name="password_reset_confirm"),

    path('reset_password_complete/', auth_views.PasswordResetCompleteView.as_view(template_name="reset_password_complete.html"),
         name="password_reset_complete"),

    # DevSearch 2.0 SPA Fallback Routes
    path('collaborations/', spa_fallback, name='spa-collaborations'),
    path('feed/', spa_fallback, name='spa-feed'),
    path('messages/', spa_fallback, name='spa-messages'),
    path('notifications/', spa_fallback, name='spa-notifications'),
    path('analytics/', spa_fallback, name='spa-analytics'),
    path('bookmarks/', spa_fallback, name='spa-bookmarks'),
    path('search/', spa_fallback, name='spa-search'),
    path('spa/', spa_fallback, name='spa-index'),
    re_path(r'^spa/(?P<path>.*)$', spa_fallback, name='spa-catchall'),
]


urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
urlpatterns += static('/assets/', document_root=os.path.join(settings.BASE_DIR.parent, 'frontend', 'dist', 'assets'))


# 1 - User submits email for reset              //PasswordResetView.as_view()           //name="reset_password"
# 2 - Email sent message                        //PasswordResetDoneView.as_view()        //name="passsword_reset_done"
# 3 - Email with link and reset instructions    //PasswordResetConfirmView()            //name="password_reset_confirm"
# 4 - Password successfully reset message       //PasswordResetCompleteView.as_view()   //name="password_reset_complete"
