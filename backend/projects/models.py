from django.db import models
from django.utils.text import slugify
import uuid

from users.models import Profile
from api.validators import validate_image_file


class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    description = models.TextField(blank=True, null=True)
    icon = models.CharField(max_length=50, blank=True, null=True)
    created = models.DateTimeField(auto_now_add=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    class Meta:
        verbose_name_plural = 'Categories'
        ordering = ['name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Project(models.Model):
    owner = models.ForeignKey(
        Profile, null=True, blank=True, on_delete=models.CASCADE)
    category = models.ForeignKey(
        Category, null=True, blank=True, on_delete=models.SET_NULL, related_name='projects')
    title = models.CharField(max_length=200, db_index=True)
    description = models.TextField(null=True, blank=True)
    documentation = models.TextField(null=True, blank=True)
    featured_image = models.ImageField(
        null=True, blank=True, default="default.jpg",
        validators=[validate_image_file])
    demo_link = models.CharField(max_length=2000, null=True, blank=True)
    source_link = models.CharField(max_length=2000, null=True, blank=True)
    tags = models.ManyToManyField('Tag', blank=True)
    is_featured = models.BooleanField(default=False, db_index=True)
    vote_total = models.IntegerField(default=0, null=True, blank=True)
    vote_ratio = models.IntegerField(default=0, null=True, blank=True)
    created = models.DateTimeField(auto_now_add=True, db_index=True)
    updated = models.DateTimeField(auto_now=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    def __str__(self):
        return self.title

    class Meta:
        ordering = ['-is_featured', '-vote_ratio', '-vote_total', 'title']

    @property
    def imageURL(self):
        try:
            url = self.featured_image.url
        except Exception:
            url = ''
        return url

    @property
    def reviewers(self):
        queryset = self.review_set.all().values_list('owner__id', flat=True)
        return queryset

    @property
    def getVoteCount(self):
        reviews = self.review_set.all()
        upVotes = reviews.filter(value='up').count()
        totalVotes = reviews.count()

        ratio = int((upVotes / totalVotes) * 100) if totalVotes > 0 else 0
        self.vote_total = totalVotes
        self.vote_ratio = ratio

        self.save()


class ProjectScreenshot(models.Model):
    project = models.ForeignKey(
        Project, on_delete=models.CASCADE, related_name='screenshots')
    image = models.ImageField(
        upload_to='projects/screenshots/', validators=[validate_image_file])
    caption = models.CharField(max_length=200, blank=True, null=True)
    order = models.PositiveIntegerField(default=0)
    created = models.DateTimeField(auto_now_add=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    class Meta:
        ordering = ['order', 'created']

    def __str__(self):
        return f"Screenshot for {self.project.title}"


class Review(models.Model):
    VOTE_TYPE = (
        ('up', 'Up Vote'),
        ('down', 'Down Vote'),
    )
    owner = models.ForeignKey(Profile, on_delete=models.CASCADE, null=True)
    project = models.ForeignKey(Project, on_delete=models.CASCADE)
    body = models.TextField(null=True, blank=True)
    value = models.CharField(max_length=200, choices=VOTE_TYPE)
    created = models.DateTimeField(auto_now_add=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    class Meta:
        unique_together = [['owner', 'project']]

    def __str__(self):
        return self.value


class Tag(models.Model):
    name = models.CharField(max_length=200, db_index=True)
    created = models.DateTimeField(auto_now_add=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    def __str__(self):
        return self.name


class ProjectLike(models.Model):
    user = models.ForeignKey(
        Profile, on_delete=models.CASCADE, related_name='project_likes')
    project = models.ForeignKey(
        Project, on_delete=models.CASCADE, related_name='likes')
    created = models.DateTimeField(auto_now_add=True, db_index=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    class Meta:
        unique_together = [['user', 'project']]
        ordering = ['-created']

    def __str__(self):
        return f"{self.user} likes {self.project}"


class ProjectBookmark(models.Model):
    user = models.ForeignKey(
        Profile, on_delete=models.CASCADE, related_name='bookmarks')
    project = models.ForeignKey(
        Project, on_delete=models.CASCADE, related_name='bookmarked_by')
    created = models.DateTimeField(auto_now_add=True, db_index=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    class Meta:
        unique_together = [['user', 'project']]
        ordering = ['-created']

    def __str__(self):
        return f"{self.user} bookmarked {self.project}"


class ProjectComment(models.Model):
    project = models.ForeignKey(
        Project, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(
        Profile, on_delete=models.CASCADE, related_name='comments')
    parent = models.ForeignKey(
        'self', on_delete=models.CASCADE, null=True, blank=True, related_name='replies')
    body = models.TextField()
    created = models.DateTimeField(auto_now_add=True, db_index=True)
    updated = models.DateTimeField(auto_now=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True,
                          primary_key=True, editable=False)

    class Meta:
        ordering = ['-created']

    def __str__(self):
        return f"Comment by {self.author} on {self.project}"


class CollaborationOpportunity(models.Model):
    STATUS_CHOICES = (
        ('open', 'Open'),
        ('in_progress', 'In Progress'),
        ('closed', 'Closed'),
    )
    ROLE_CHOICES = (
        ('frontend', 'Frontend Engineer'),
        ('backend', 'Backend Engineer'),
        ('fullstack', 'Full-Stack Developer'),
        ('designer', 'UI/UX Designer'),
        ('devops', 'DevOps / Cloud Engineer'),
        ('mobile', 'Mobile App Developer'),
        ('ai_ml', 'AI / ML Engineer'),
        ('other', 'Contributor'),
    )
    project = models.ForeignKey(
        Project, on_delete=models.CASCADE, related_name='collaborations', null=True, blank=True)
    creator = models.ForeignKey(
        Profile, on_delete=models.CASCADE, related_name='collaboration_opportunities')
    title = models.CharField(max_length=255)
    role = models.CharField(max_length=50, choices=ROLE_CHOICES, default='fullstack')
    description = models.TextField()
    skills_required = models.CharField(max_length=255, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    created = models.DateTimeField(auto_now_add=True, db_index=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True, primary_key=True, editable=False)

    class Meta:
        ordering = ['-created']

    def __str__(self):
        return f"{self.title} ({self.get_role_display()})"


class CollaborationApplication(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending Review'),
        ('accepted', 'Accepted'),
        ('rejected', 'Declined'),
    )
    opportunity = models.ForeignKey(
        CollaborationOpportunity, on_delete=models.CASCADE, related_name='applications')
    applicant = models.ForeignKey(
        Profile, on_delete=models.CASCADE, related_name='collaboration_applications')
    message = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created = models.DateTimeField(auto_now_add=True, db_index=True)
    id = models.UUIDField(default=uuid.uuid4, unique=True, primary_key=True, editable=False)

    class Meta:
        unique_together = [['opportunity', 'applicant']]
        ordering = ['-created']

    def __str__(self):
        return f"{self.applicant} for {self.opportunity.title}"

