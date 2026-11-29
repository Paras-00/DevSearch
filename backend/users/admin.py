from django.contrib import admin
from .models import Profile, Skill, Message, Experience, Education, Follow, Notification

admin.site.register(Profile)
admin.site.register(Skill)
admin.site.register(Message)
admin.site.register(Experience)
admin.site.register(Education)
admin.site.register(Follow)
admin.site.register(Notification)

