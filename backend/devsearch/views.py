import os
from django.conf import settings
from django.http import HttpResponse


def spa_fallback(request, path=''):
    dist_index = os.path.join(settings.BASE_DIR.parent, 'frontend', 'dist', 'index.html')
    if os.path.exists(dist_index):
        with open(dist_index, 'r', encoding='utf-8') as f:
            return HttpResponse(f.read(), content_type='text/html')

    return HttpResponse(
        """
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>DevSearch 2.0 SPA</title>
        </head>
        <body style="margin: 0; font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; background-color: #020617; color: #f8fafc; text-align: center; padding: 20px; box-sizing: border-box;">
            <div style="max-width: 520px; padding: 40px; background: #0f172a; border-radius: 24px; border: 1px solid #1e293b; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);">
                <div style="font-size: 36px; margin-bottom: 12px;">🚀</div>
                <h1 style="font-size: 24px; font-weight: 800; margin: 0 0 10px 0; color: #ffffff;">DevSearch 2.0 Frontend</h1>
                <p style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 24px 0;">
                    During active development, the Vite React SPA runs live on <a href="http://localhost:5173" style="color: #6366f1; text-decoration: none; font-weight: 600;">http://localhost:5173</a> with Hot Module Reloading.
                </p>
                <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                    <a href="http://localhost:5173" style="display: inline-block; padding: 10px 20px; background: #6366f1; color: white; border-radius: 12px; text-decoration: none; font-size: 13px; font-weight: 600;">Open Live SPA</a>
                    <a href="/api/docs/" style="display: inline-block; padding: 10px 20px; background: #1e293b; color: #cbd5e1; border-radius: 12px; text-decoration: none; font-size: 13px; font-weight: 600;">Swagger Docs</a>
                </div>
            </div>
        </body>
        </html>
        """,
        content_type='text/html'
    )
