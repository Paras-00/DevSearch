from django.contrib import admin
from .models import (
    Project,
    Review,
    Tag,
    Category,
    ProjectScreenshot,
    ProjectLike,
    ProjectBookmark,
    ProjectComment,
    CollaborationOpportunity,
    CollaborationApplication,
)

admin.site.register(Project)
admin.site.register(Review)
admin.site.register(Tag)
admin.site.register(Category)
admin.site.register(ProjectScreenshot)
admin.site.register(ProjectLike)
admin.site.register(ProjectBookmark)
admin.site.register(ProjectComment)
admin.site.register(CollaborationOpportunity)
admin.site.register(CollaborationApplication)
