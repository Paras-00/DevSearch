from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

from django.contrib.auth.models import User
from .models import Profile

from django.core.mail import send_mail
from django.conf import settings

# @receiver(post_save, sender=Profile)


def createProfile(sender, instance, created, **kwargs):
    if created:
        user = instance
        profile = Profile.objects.create(
            user=user,
            username=user.username,
            email=user.email,
            name=user.first_name,
        )

        subject = 'Welcome to DevSearch'
        message = 'We are glad you are here!'

        try:
            from_email = getattr(settings, 'EMAIL_HOST_USER', None) or 'noreply@devsearch.com'
            if profile.email:
                send_mail(
                    subject,
                    message,
                    from_email,
                    [profile.email],
                    fail_silently=True,
                )
        except Exception as e:
            print(f'Email notification skipped: {e}')


def updateUser(sender, instance, created, **kwargs):
    profile = instance
    user = profile.user

    if created == False and user is not None:
        changed = False
        new_first_name = profile.name or ''
        new_username = profile.username or user.username
        new_email = profile.email or ''
        if user.first_name != new_first_name:
            user.first_name = new_first_name
            changed = True
        if user.username != new_username:
            user.username = new_username
            changed = True
        if user.email != new_email:
            user.email = new_email
            changed = True
        if changed:
            user.save()


def deleteUser(sender, instance, **kwargs):
    try:
        user = instance.user
        user.delete()
    except:
        pass


post_save.connect(createProfile, sender=User)
post_save.connect(updateUser, sender=Profile)
post_delete.connect(deleteUser, sender=Profile)
