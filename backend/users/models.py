from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
import uuid

from api.validators import validate_image_file


class Profile(models.Model):
    user = models.OneToOneField(
        User, on_delete=models.CASCADE, null=True, blank=True)
    name = models.CharField(max_length=200, blank=True, null=True)
    email = models.EmailField(max_length=500, blank=True, null=True)
    username = models.CharField(max_length=200, blank=True, null=True, db_index=True)
    location = models.CharField(max_length=200, blank=True, null=True, default="Earth")
    short_intro = models.CharField(
        max_length=200, blank=True, null=True,
        default="This is a default bio. User has not added a bio yet.")
    bio = models.TextField(blank=True, null=True)
    profile_image = models.ImageField(
        null=True, blank=True, upload_to='profiles/', default="profiles/user-default.png",
        validators=[validate_image_file])
    cover_image = models.ImageField(
        null=True, blank=True, upload_to='profiles/covers/',
        validators=[validate_image_file])
    social_github = models.CharField(max_length=200, blank=True, null=True)
    social_twitter = models.CharField(max_length=200, blank=True, null=True)
    social_linkedin = models.CharField(max_length=200, blank=True, null=True)
    social_youtube = models.CharField(max_length=200, blank=True, null=True)
    social_website = models.CharField(max_length=200, blank=True, null=True)
    github_username = models.CharField(max_length=100, blank=True, null=True, db_index=True)
    is_email_verified = models.BooleanField(default=False)
    email_verification_token = models.CharField(max_length=128, blank=True, null=True)
    is_suspended = models.BooleanField(default=False)
    open_to_collaborate = models.BooleanField(default=True)
    created = models.DateTimeField(auto_now_add=True, db_index=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    def __str__(self):
        return str(self.username)

    class Meta:
        ordering = ['created']

    @property
    def imageURL(self):
        try:
            url = self.profile_image.url
        except Exception:
            url = ''
        return url

    @property
    def coverImageURL(self):
        try:
            url = self.cover_image.url
        except Exception:
            url = ''
        return url

    @property
    def completion_checklist(self):
        default_intro = "This is a default bio. User has not added a bio yet."
        checks = [
            {'key': 'name', 'label': 'Full name added', 'completed': bool(self.name and self.name.strip())},
            {'key': 'short_intro', 'label': 'Custom headline added', 'completed': bool(self.short_intro and self.short_intro.strip() and self.short_intro != default_intro)},
            {'key': 'bio', 'label': 'Detailed bio written', 'completed': bool(self.bio and self.bio.strip())},
            {'key': 'location', 'label': 'Location specified', 'completed': bool(self.location and self.location.strip() and self.location != "Earth")},
            {'key': 'profile_image', 'label': 'Custom profile photo uploaded', 'completed': bool(self.profile_image and str(self.profile_image) != 'profiles/user-default.png')},
            {'key': 'skills', 'label': 'At least one skill added', 'completed': self.skill_set.exists()},
            {'key': 'socials', 'label': 'Social or GitHub link added', 'completed': any([self.social_github, self.social_linkedin, self.social_twitter, self.social_website, self.github_username])},
            {'key': 'background', 'label': 'Experience or education added', 'completed': self.experiences.exists() or self.educations.exists()},
        ]
        return checks

    @property
    def completion_percentage(self):
        checks = self.completion_checklist
        completed = sum(1 for item in checks if item['completed'])
        return int((completed / len(checks)) * 100)


class Skill(models.Model):
    owner = models.ForeignKey(
        Profile, on_delete=models.CASCADE, null=True, blank=True)
    name = models.CharField(max_length=200, blank=True, null=True)
    description = models.TextField(null=True, blank=True)
    created = models.DateTimeField(auto_now_add=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    def __str__(self):
        return str(self.name)


class Experience(models.Model):
    owner = models.ForeignKey(
        Profile, on_delete=models.CASCADE, related_name='experiences')
    title = models.CharField(max_length=200)
    company = models.CharField(max_length=200)
    location = models.CharField(max_length=200, blank=True, null=True)
    start_date = models.DateField()
    end_date = models.DateField(blank=True, null=True)
    is_current = models.BooleanField(default=False)
    description = models.TextField(blank=True, null=True)
    created = models.DateTimeField(auto_now_add=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    class Meta:
        ordering = ['-is_current', '-start_date']

    def clean(self):
        if not self.is_current and self.end_date and self.end_date < self.start_date:
            raise ValidationError('End date cannot be earlier than start date.')

    def __str__(self):
        return f"{self.title} at {self.company}"


class Education(models.Model):
    owner = models.ForeignKey(
        Profile, on_delete=models.CASCADE, related_name='educations')
    institution = models.CharField(max_length=200)
    degree = models.CharField(max_length=200)
    field_of_study = models.CharField(max_length=200, blank=True, null=True)
    start_year = models.IntegerField()
    end_year = models.IntegerField(blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    created = models.DateTimeField(auto_now_add=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    class Meta:
        ordering = ['-start_year']

    def clean(self):
        if self.end_year and self.end_year < self.start_year:
            raise ValidationError('End year cannot be earlier than start year.')

    def __str__(self):
        return f"{self.degree} - {self.institution}"


class Follow(models.Model):
    follower = models.ForeignKey(
        Profile, on_delete=models.CASCADE, related_name='following_set')
    following = models.ForeignKey(
        Profile, on_delete=models.CASCADE, related_name='follower_set')
    created = models.DateTimeField(auto_now_add=True, db_index=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    class Meta:
        unique_together = [['follower', 'following']]
        ordering = ['-created']

    def clean(self):
        if self.follower_id == self.following_id:
            raise ValidationError('Developers cannot follow themselves.')

    def __str__(self):
        return f"{self.follower} -> {self.following}"


class Message(models.Model):
    sender = models.ForeignKey(
        Profile, on_delete=models.SET_NULL, null=True, blank=True)
    recipient = models.ForeignKey(
        Profile, on_delete=models.SET_NULL, null=True, blank=True, related_name="messages")
    name = models.CharField(max_length=200, null=True, blank=True)
    email = models.EmailField(max_length=200, null=True, blank=True)
    subject = models.CharField(max_length=200, null=True, blank=True)
    body = models.TextField()
    is_read = models.BooleanField(default=False, null=True)
    created = models.DateTimeField(auto_now_add=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    def __str__(self):
        return self.subject or ''

    class Meta:
        ordering = ['is_read', '-created']


class Notification(models.Model):
    NOTIFICATION_TYPES = (
        ('message', 'New Message'),
        ('comment', 'New Comment'),
        ('follow', 'New Follower'),
        ('application', 'Collaboration Application'),
        ('application_status', 'Application Status Update'),
        ('system', 'System Notification'),
    )
    recipient = models.ForeignKey(
        Profile, on_delete=models.CASCADE, related_name='notifications')
    sender = models.ForeignKey(
        Profile, on_delete=models.SET_NULL, null=True, blank=True, related_name='sent_notifications')
    notification_type = models.CharField(max_length=30, choices=NOTIFICATION_TYPES, default='message')
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    link = models.CharField(max_length=255, blank=True, null=True)
    is_read = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True, db_index=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    class Meta:
        ordering = ['-created']

    def __str__(self):
        return f"{self.title} -> {self.recipient}"

