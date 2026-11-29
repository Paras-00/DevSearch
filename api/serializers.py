from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from drf_spectacular.utils import extend_schema_field
from projects.models import (
    Project, Tag, Review, Category, ProjectScreenshot,
    ProjectLike, ProjectBookmark, ProjectComment,
    CollaborationOpportunity, CollaborationApplication
)
from users.models import Profile, Skill, Experience, Education, Follow, Message, Notification


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = ['id', 'name', 'description', 'created']
        read_only_fields = ['id', 'created']


class ExperienceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Experience
        fields = [
            'id', 'title', 'company', 'location',
            'start_date', 'end_date', 'is_current', 'description', 'created'
        ]
        read_only_fields = ['id', 'created']

    def validate(self, attrs):
        is_current = attrs.get('is_current', getattr(self.instance, 'is_current', False))
        start_date = attrs.get('start_date', getattr(self.instance, 'start_date', None))
        end_date = attrs.get('end_date', getattr(self.instance, 'end_date', None))
        if not is_current and start_date and end_date and end_date < start_date:
            raise serializers.ValidationError({'end_date': 'End date cannot be earlier than start date.'})
        if is_current:
            attrs['end_date'] = None
        return attrs


class EducationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Education
        fields = [
            'id', 'institution', 'degree', 'field_of_study',
            'start_year', 'end_year', 'description', 'created'
        ]
        read_only_fields = ['id', 'created']

    def validate(self, attrs):
        start_year = attrs.get('start_year', getattr(self.instance, 'start_year', None))
        end_year = attrs.get('end_year', getattr(self.instance, 'end_year', None))
        if start_year and end_year and end_year < start_year:
            raise serializers.ValidationError({'end_year': 'End year cannot be earlier than start year.'})
        return attrs


class CategorySerializer(serializers.ModelSerializer):
    projects_count = serializers.IntegerField(source='projects.count', read_only=True)

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description', 'icon', 'projects_count']
        read_only_fields = ['id', 'slug']


class TagSerializer(serializers.ModelSerializer):
    project_count = serializers.SerializerMethodField()

    class Meta:
        model = Tag
        fields = ['id', 'name', 'project_count', 'created']

    @extend_schema_field(serializers.IntegerField())
    def get_project_count(self, obj):
        if hasattr(obj, 'project_count'):
            return obj.project_count
        return obj.project_set.count()


class ProjectScreenshotSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectScreenshot
        fields = ['id', 'image', 'caption', 'order', 'created']
        read_only_fields = ['id', 'created']


class ReviewSerializer(serializers.ModelSerializer):
    owner_name = serializers.CharField(source='owner.name', read_only=True)
    owner_username = serializers.CharField(source='owner.username', read_only=True)
    owner_image = serializers.ImageField(source='owner.profile_image', read_only=True)

    class Meta:
        model = Review
        fields = [
            'id', 'owner', 'owner_name', 'owner_username', 'owner_image',
            'project', 'body', 'value', 'created'
        ]


# ─── Comment Serializer ───────────────────────────────────────────────────────

class ProjectCommentSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    replies = serializers.SerializerMethodField()
    reply_count = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = ProjectComment
        fields = [
            'id', 'project', 'author', 'parent', 'body',
            'replies', 'reply_count', 'is_owner', 'created', 'updated'
        ]
        read_only_fields = ['id', 'project', 'author', 'parent', 'created', 'updated']

    @extend_schema_field(serializers.DictField())
    def get_author(self, obj):
        return {
            'id': str(obj.author.id),
            'name': obj.author.name,
            'username': obj.author.username,
            'imageURL': obj.author.imageURL,
        }

    @extend_schema_field(serializers.ListField())
    def get_replies(self, obj):
        # Only serialize direct children (depth=1)
        if obj.parent is not None:
            return []
        replies = getattr(obj, '_prefetched_objects_cache', {}).get('replies') or \
                  obj.replies.select_related('author').order_by('created')
        return ProjectCommentSerializer(replies, many=True, context=self.context).data

    @extend_schema_field(serializers.IntegerField())
    def get_reply_count(self, obj):
        if obj.parent is not None:
            return 0
        cached = getattr(obj, '_prefetched_objects_cache', {}).get('replies')
        if cached is not None:
            return len(cached)
        return obj.replies.count()

    @extend_schema_field(serializers.BooleanField())
    def get_is_owner(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            profile = getattr(request.user, 'profile', None)
            return profile is not None and obj.author == profile
        return False


class SimpleProfileSerializer(serializers.ModelSerializer):
    imageURL = serializers.CharField(read_only=True)

    class Meta:
        model = Profile
        fields = [
            'id', 'name', 'username', 'location', 'short_intro',
            'profile_image', 'imageURL', 'github_username', 'open_to_collaborate'
        ]


class SimpleProjectSerializer(serializers.ModelSerializer):
    tags = TagSerializer(many=True, read_only=True)
    category = CategorySerializer(read_only=True)
    imageURL = serializers.CharField(read_only=True)
    likes_count = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            'id', 'title', 'description', 'featured_image', 'imageURL',
            'demo_link', 'source_link', 'category', 'is_featured',
            'vote_total', 'vote_ratio', 'likes_count', 'comments_count',
            'tags', 'created'
        ]

    @extend_schema_field(serializers.IntegerField())
    def get_likes_count(self, obj):
        try:
            return obj.likes.count()
        except Exception:
            return 0

    @extend_schema_field(serializers.IntegerField())
    def get_comments_count(self, obj):
        try:
            return obj.comments.count()
        except Exception:
            return 0


class ProfileSerializer(serializers.ModelSerializer):
    skills = SkillSerializer(source='skill_set', many=True, read_only=True)
    experiences = ExperienceSerializer(many=True, read_only=True)
    educations = EducationSerializer(many=True, read_only=True)
    projects = SimpleProjectSerializer(source='project_set', many=True, read_only=True)
    imageURL = serializers.CharField(read_only=True)
    coverImageURL = serializers.CharField(read_only=True)
    completion_percentage = serializers.IntegerField(read_only=True)
    completion_checklist = serializers.ListField(read_only=True)
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()
    is_staff = serializers.BooleanField(source='user.is_staff', read_only=True)

    class Meta:
        model = Profile
        fields = [
            'id', 'name', 'email', 'username', 'location',
            'short_intro', 'bio', 'profile_image', 'imageURL',
            'cover_image', 'coverImageURL',
            'social_github', 'social_twitter', 'social_linkedin',
            'social_youtube', 'social_website', 'github_username',
            'is_email_verified', 'is_suspended', 'open_to_collaborate',
            'is_staff', 'completion_percentage', 'completion_checklist',
            'followers_count', 'following_count', 'is_following',
            'skills', 'experiences', 'educations', 'projects', 'created'
        ]
        read_only_fields = [
            'id', 'is_email_verified', 'is_suspended', 'created'
        ]

    @extend_schema_field(serializers.IntegerField())
    def get_followers_count(self, obj):
        return getattr(obj, '_followers_count', obj.follower_set.count())

    @extend_schema_field(serializers.IntegerField())
    def get_following_count(self, obj):
        return getattr(obj, '_following_count', obj.following_set.count())

    @extend_schema_field(serializers.BooleanField())
    def get_is_following(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            viewer_profile = getattr(request.user, 'profile', None)
            if viewer_profile and viewer_profile != obj:
                return Follow.objects.filter(follower=viewer_profile, following=obj).exists()
        return False


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = [
            'name', 'email', 'username', 'location', 'short_intro', 'bio',
            'profile_image', 'cover_image', 'social_github', 'social_twitter',
            'social_linkedin', 'social_youtube', 'social_website',
            'github_username', 'open_to_collaborate'
        ]

    def validate_username(self, value):
        val = value.lower().strip()
        qs = Profile.objects.filter(username=val)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This username is already taken.")
        return val


class ProjectSerializer(serializers.ModelSerializer):
    owner = SimpleProfileSerializer(many=False, read_only=True)
    category = CategorySerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    screenshots = ProjectScreenshotSerializer(many=True, read_only=True)
    reviews = serializers.SerializerMethodField()
    imageURL = serializers.CharField(read_only=True)
    likes_count = serializers.SerializerMethodField()
    bookmarks_count = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()
    is_bookmarked = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            'id', 'owner', 'category', 'title', 'description', 'documentation',
            'featured_image', 'imageURL', 'demo_link', 'source_link',
            'tags', 'screenshots', 'is_featured', 'vote_total', 'vote_ratio',
            'reviews', 'likes_count', 'bookmarks_count', 'comments_count',
            'is_liked', 'is_bookmarked', 'created', 'updated'
        ]

    @extend_schema_field(ReviewSerializer(many=True))
    def get_reviews(self, obj):
        reviews = obj.review_set.all()
        serializer = ReviewSerializer(reviews, many=True)
        return serializer.data

    @extend_schema_field(serializers.IntegerField())
    def get_likes_count(self, obj):
        # Use prefetched data if available
        try:
            return obj.likes.count()
        except Exception:
            return 0

    @extend_schema_field(serializers.IntegerField())
    def get_bookmarks_count(self, obj):
        try:
            return obj.bookmarked_by.count()
        except Exception:
            return 0

    @extend_schema_field(serializers.IntegerField())
    def get_comments_count(self, obj):
        try:
            return obj.comments.count()
        except Exception:
            return 0

    @extend_schema_field(serializers.BooleanField())
    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            profile = getattr(request.user, 'profile', None)
            if profile:
                return obj.likes.filter(user=profile).exists()
        return False

    @extend_schema_field(serializers.BooleanField())
    def get_is_bookmarked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            profile = getattr(request.user, 'profile', None)
            if profile:
                return obj.bookmarked_by.filter(user=profile).exists()
        return False


class ProjectCreateUpdateSerializer(serializers.ModelSerializer):
    category_id = serializers.UUIDField(required=False, allow_null=True, write_only=True)
    tag_names = serializers.ListField(
        child=serializers.CharField(max_length=100),
        required=False,
        write_only=True
    )

    class Meta:
        model = Project
        fields = [
            'id', 'title', 'description', 'documentation', 'category_id',
            'featured_image', 'demo_link', 'source_link', 'is_featured', 'tag_names'
        ]
        read_only_fields = ['id']

    def validate_category_id(self, value):
        if value and not Category.objects.filter(id=value).exists():
            raise serializers.ValidationError("Selected category does not exist.")
        return value

    def _sync_tags(self, project, tag_names):
        if tag_names is None:
            return
        project.tags.clear()
        for raw_name in tag_names:
            clean_name = raw_name.strip()
            if clean_name:
                tag_obj, _ = Tag.objects.get_or_create(name=clean_name)
                project.tags.add(tag_obj)

    def create(self, validated_data):
        category_id = validated_data.pop('category_id', None)
        tag_names = validated_data.pop('tag_names', None)
        if category_id:
            validated_data['category_id'] = category_id
        project = Project.objects.create(**validated_data)
        self._sync_tags(project, tag_names)
        return project

    def update(self, instance, validated_data):
        category_id = validated_data.pop('category_id', serializers.empty)
        tag_names = validated_data.pop('tag_names', None)

        if category_id is not serializers.empty:
            instance.category_id = category_id

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if tag_names is not None:
            self._sync_tags(instance, tag_names)
        return instance


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(required=True, max_length=150)
    email = serializers.EmailField(required=True)
    name = serializers.CharField(required=False, allow_blank=True, max_length=200)
    password = serializers.CharField(required=True, write_only=True, min_length=8)

    def validate_username(self, value):
        val = value.lower().strip()
        if User.objects.filter(username=val).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return val

    def validate_email(self, value):
        val = value.lower().strip()
        if User.objects.filter(email=val).exists():
            raise serializers.ValidationError("A user with this email address already exists.")
        return val

    def validate_password(self, value):
        validate_password(value)
        return value


class VerifyEmailSerializer(serializers.Serializer):
    token = serializers.CharField(required=True)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField(required=True)
    token = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, write_only=True, min_length=8)

    def validate_new_password(self, value):
        validate_password(value)
        return value


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(required=True, write_only=True)
    new_password = serializers.CharField(required=True, write_only=True, min_length=8)

    def validate_new_password(self, value):
        validate_password(value)
        return value


class VoteInputSerializer(serializers.Serializer):
    value = serializers.ChoiceField(choices=[('up', 'Up Vote'), ('down', 'Down Vote')])
    body = serializers.CharField(required=False, allow_blank=True, default='')


# ─── Collaboration Serializers ───────────────────────────────────────────────

class CollaborationApplicationSerializer(serializers.ModelSerializer):
    applicant = SimpleProfileSerializer(read_only=True)
    is_applicant = serializers.SerializerMethodField()
    opportunity_title = serializers.CharField(source='opportunity.title', read_only=True)
    opportunity_role = serializers.CharField(source='opportunity.role', read_only=True)
    opportunity_role_display = serializers.CharField(source='opportunity.get_role_display', read_only=True)
    opportunity_status = serializers.CharField(source='opportunity.status', read_only=True)
    opportunity_creator = SimpleProfileSerializer(source='opportunity.creator', read_only=True)

    class Meta:
        model = CollaborationApplication
        fields = [
            'id', 'opportunity', 'opportunity_title', 'opportunity_role',
            'opportunity_role_display', 'opportunity_status', 'opportunity_creator',
            'applicant', 'message', 'status', 'created', 'is_applicant'
        ]
        read_only_fields = ['id', 'applicant', 'created']

    @extend_schema_field(serializers.BooleanField())
    def get_is_applicant(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            profile = getattr(request.user, 'profile', None)
            return profile == obj.applicant
        return False


class CollaborationOpportunitySerializer(serializers.ModelSerializer):
    creator = SimpleProfileSerializer(read_only=True)
    project_title = serializers.CharField(source='project.title', read_only=True, allow_null=True)
    role_display = serializers.CharField(source='get_role_display', read_only=True)
    applications_count = serializers.SerializerMethodField()
    has_applied = serializers.SerializerMethodField()
    is_creator = serializers.SerializerMethodField()

    class Meta:
        model = CollaborationOpportunity
        fields = [
            'id', 'project', 'project_title', 'creator', 'title', 'role',
            'role_display', 'description', 'skills_required', 'status',
            'applications_count', 'has_applied', 'is_creator', 'created'
        ]
        read_only_fields = ['id', 'creator', 'created']

    @extend_schema_field(serializers.IntegerField())
    def get_applications_count(self, obj):
        return obj.applications.count()

    @extend_schema_field(serializers.BooleanField())
    def get_has_applied(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            profile = getattr(request.user, 'profile', None)
            if profile:
                return obj.applications.filter(applicant=profile).exists()
        return False

    @extend_schema_field(serializers.BooleanField())
    def get_is_creator(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            profile = getattr(request.user, 'profile', None)
            return profile == obj.creator
        return False


class CollaborationOpportunityCreateSerializer(serializers.ModelSerializer):
    project_id = serializers.UUIDField(required=False, allow_null=True, write_only=True)

    class Meta:
        model = CollaborationOpportunity
        fields = ['id', 'project_id', 'title', 'role', 'description', 'skills_required', 'status']
        read_only_fields = ['id']

    def create(self, validated_data):
        project_id = validated_data.pop('project_id', None)
        project = None
        if project_id:
            project = Project.objects.filter(id=project_id).first()
        return CollaborationOpportunity.objects.create(project=project, **validated_data)


# ─── Messaging & Notifications Serializers (Phase 8) ─────────────────────────

class MessageSerializer(serializers.ModelSerializer):
    sender = SimpleProfileSerializer(read_only=True)
    recipient = SimpleProfileSerializer(read_only=True)
    is_sender = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = ['id', 'sender', 'recipient', 'name', 'email', 'subject', 'body', 'is_read', 'created', 'is_sender']
        read_only_fields = ['id', 'sender', 'recipient', 'is_read', 'created']

    @extend_schema_field(serializers.BooleanField())
    def get_is_sender(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            profile = getattr(request.user, 'profile', None)
            return profile == obj.sender
        return False


class MessageCreateSerializer(serializers.Serializer):
    recipient_id = serializers.UUIDField(required=True)
    subject = serializers.CharField(max_length=200, required=False, allow_blank=True, default='')
    body = serializers.CharField(required=True)


class NotificationSerializer(serializers.ModelSerializer):
    sender = SimpleProfileSerializer(read_only=True)

    class Meta:
        model = Notification
        fields = ['id', 'sender', 'notification_type', 'title', 'description', 'link', 'is_read', 'created']
        read_only_fields = ['id', 'sender', 'notification_type', 'title', 'description', 'link', 'created']

