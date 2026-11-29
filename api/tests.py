import io
from PIL import Image
from django.test import TestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient
from rest_framework import status

from projects.models import Project, Tag, Category, ProjectScreenshot
from users.models import Profile, Skill, Experience, Education, Follow


def create_test_image(name='test.png'):
    file_obj = io.BytesIO()
    image = Image.new('RGB', (100, 100), color='indigo')
    image.save(file_obj, 'PNG')
    file_obj.seek(0)
    return SimpleUploadedFile(name, file_obj.read(), content_type='image/png')


class CoreAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='testdev',
            email='testdev@example.com',
            password='testpassword123',
            first_name='Test Developer'
        )
        self.profile = Profile.objects.get(user=self.user)

        self.other_user = User.objects.create_user(
            username='otherdev',
            email='otherdev@example.com',
            password='otherpassword123',
            first_name='Other Developer'
        )
        self.other_profile = Profile.objects.get(user=self.other_user)

        self.category = Category.objects.create(name='Web Application')
        self.tag = Tag.objects.create(name='React')
        self.project = Project.objects.create(
            owner=self.profile,
            category=self.category,
            title='Test Modern Platform',
            description='A project for testing DevSearch 2.0 API.'
        )
        self.project.tags.add(self.tag)

    def _authenticate(self, user):
        self.client.force_authenticate(user=user)

    def test_routes_endpoint(self):
        response = self.client.get('/api/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_swagger_schema_endpoint(self):
        response = self.client.get('/api/schema/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_get_projects_list(self):
        response = self.client.get('/api/projects/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(len(response.data) >= 1)
        self.assertEqual(response.data[0]['title'], 'Test Modern Platform')

    def test_get_single_project(self):
        response = self.client.get(f'/api/projects/{self.project.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['id'], str(self.project.id))

    def test_profiles_list(self):
        response = self.client.get('/api/v1/users/profiles/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(len(response.data) >= 2)

    def test_jwt_auth_flow(self):
        token_res = self.client.post('/api/users/token/', {
            'username': 'testdev',
            'password': 'testpassword123'
        })
        self.assertEqual(token_res.status_code, status.HTTP_200_OK)
        access_token = token_res.data['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        user_res = self.client.get('/api/v1/users/me/')
        self.assertEqual(user_res.status_code, status.HTTP_200_OK)
        self.assertEqual(user_res.data['username'], 'testdev')

    def test_register_and_email_verification_flow(self):
        reg_res = self.client.post('/api/v1/auth/register/', {
            'username': 'newcoder',
            'email': 'newcoder@example.com',
            'name': 'New Coder',
            'password': 'strongpassword99'
        })
        self.assertEqual(reg_res.status_code, status.HTTP_201_CREATED)
        self.assertIn('tokens', reg_res.data)
        profile = Profile.objects.get(username='newcoder')
        self.assertFalse(profile.is_email_verified)
        self.assertIsNotNone(profile.email_verification_token)

        verify_res = self.client.post('/api/v1/auth/verify-email/', {
            'token': profile.email_verification_token
        })
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        profile.refresh_from_db()
        self.assertTrue(profile.is_email_verified)

    def test_password_reset_flow(self):
        req_res = self.client.post('/api/v1/auth/password-reset/', {
            'email': 'testdev@example.com'
        })
        self.assertEqual(req_res.status_code, status.HTTP_200_OK)

        uid = urlsafe_base64_encode(force_bytes(self.user.pk))
        token = default_token_generator.make_token(self.user)
        confirm_res = self.client.post('/api/v1/auth/password-reset-confirm/', {
            'uid': uid,
            'token': token,
            'new_password': 'brandNewPassword987!'
        })
        self.assertEqual(confirm_res.status_code, status.HTTP_200_OK)

        login_res = self.client.post('/api/users/token/', {
            'username': 'testdev',
            'password': 'brandNewPassword987!'
        })
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)

    def test_profile_edit_and_completion_score(self):
        self._authenticate(self.user)
        initial_res = self.client.get('/api/v1/users/me/')
        initial_score = initial_res.data['completion_percentage']

        patch_res = self.client.patch('/api/v1/users/me/', {
            'short_intro': 'Senior Python & React Architect',
            'bio': 'Building scalable systems and developer tools.',
            'location': 'San Francisco, CA',
            'github_username': 'testdev-gh',
            'profile_image': create_test_image('avatar.png'),
        }, format='multipart')
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertGreater(patch_res.data['completion_percentage'], initial_score)
        self.assertEqual(patch_res.data['github_username'], 'testdev-gh')

    def test_image_validation_rejects_non_image(self):
        self._authenticate(self.user)
        bad_file = SimpleUploadedFile('malware.txt', b'not an image', content_type='text/plain')
        res = self.client.patch('/api/v1/users/me/', {
            'profile_image': bad_file
        }, format='multipart')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_skills_experience_education_crud_and_permissions(self):
        self._authenticate(self.user)
        # Create Skill
        s_res = self.client.post('/api/v1/users/skills/', {'name': 'Django', 'description': 'Backend APIs'})
        self.assertEqual(s_res.status_code, status.HTTP_201_CREATED)
        skill_id = s_res.data['id']

        # Create Experience
        exp_res = self.client.post('/api/v1/users/experiences/', {
            'title': 'Lead Engineer',
            'company': 'TechCorp',
            'start_date': '2023-01-01',
            'is_current': True,
        })
        self.assertEqual(exp_res.status_code, status.HTTP_201_CREATED)

        # Create Education
        edu_res = self.client.post('/api/v1/users/educations/', {
            'institution': 'MIT',
            'degree': 'B.S. Computer Science',
            'start_year': 2018,
            'end_year': 2022,
        })
        self.assertEqual(edu_res.status_code, status.HTTP_201_CREATED)

        # Other user cannot delete my skill
        self._authenticate(self.other_user)
        del_res = self.client.delete(f'/api/v1/users/skills/{skill_id}/')
        self.assertEqual(del_res.status_code, status.HTTP_404_NOT_FOUND)

    def test_follow_unfollow_flow(self):
        self._authenticate(self.user)
        # Cannot follow self
        self_res = self.client.post(f'/api/v1/users/profiles/{self.profile.id}/follow/')
        self.assertEqual(self_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Follow other
        f_res = self.client.post(f'/api/v1/users/profiles/{self.other_profile.id}/follow/')
        self.assertEqual(f_res.status_code, status.HTTP_200_OK)
        self.assertTrue(f_res.data['following'])
        self.assertEqual(f_res.data['followers_count'], 1)

        # Unfollow other
        u_res = self.client.post(f'/api/v1/users/profiles/{self.other_profile.id}/follow/')
        self.assertEqual(u_res.status_code, status.HTTP_200_OK)
        self.assertFalse(u_res.data['following'])
        self.assertEqual(u_res.data['followers_count'], 0)

    def test_project_portfolio_crud_and_screenshots(self):
        self._authenticate(self.user)
        create_res = self.client.post('/api/v1/projects/', {
            'title': 'AI Code Reviewer',
            'description': 'Automated PR analysis tool.',
            'documentation': '# Setup\nRun `npm start`.',
            'category_id': str(self.category.id),
            'tag_names': ['Python', 'OpenAI'],
            'is_featured': True,
        }, format='json')
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        proj_id = create_res.data['id']
        self.assertEqual(len(create_res.data['tags']), 2)
        self.assertTrue(create_res.data['is_featured'])

        # Upload screenshot
        sc_res = self.client.post(f'/api/v1/projects/{proj_id}/screenshots/', {
            'images': create_test_image('screen1.png'),
            'caption': 'Dashboard UI',
        }, format='multipart')
        self.assertEqual(sc_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(sc_res.data), 1)
        sc_id = sc_res.data[0]['id']

        # Other user cannot update/delete project
        self._authenticate(self.other_user)
        forbid_res = self.client.patch(f'/api/v1/projects/{proj_id}/', {'title': 'Hacked'}, format='json')
        self.assertEqual(forbid_res.status_code, status.HTTP_403_FORBIDDEN)

        # Owner deletes screenshot and project
        self._authenticate(self.user)
        self.assertEqual(
            self.client.delete(f'/api/v1/projects/{proj_id}/screenshots/{sc_id}/').status_code,
            status.HTTP_204_NO_CONTENT,
        )
        self.assertEqual(
            self.client.delete(f'/api/v1/projects/{proj_id}/').status_code,
            status.HTTP_204_NO_CONTENT,
        )

# ─── Phase 5 Social Tests ────────────────────────────────────────────────────

class Phase5SocialTests(TestCase):
    """Tests for likes, bookmarks, comments, search, and feed."""

    def setUp(self):
        self.client = APIClient()

        self.user = User.objects.create_user(
            username='socialuser', email='social@example.com', password='testpass123'
        )
        self.profile = Profile.objects.get(user=self.user)

        self.other_user = User.objects.create_user(
            username='otheruser2', email='other2@example.com', password='testpass123'
        )
        self.other_profile = Profile.objects.get(user=self.other_user)

        self.category = Category.objects.create(name='SocialTestCat')
        self.project = Project.objects.create(
            owner=self.profile,
            category=self.category,
            title='Social Test Project',
            description='Testing social features.',
        )
        self.other_project = Project.objects.create(
            owner=self.other_profile,
            title='Other User Project',
        )

    def _auth(self, user=None):
        self.client.force_authenticate(user=user or self.user)

    # ── Likes ──────────────────────────────────────────────────────────────

    def test_like_requires_auth(self):
        resp = self.client.post(f'/api/v1/projects/{self.project.id}/like/')
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_like_toggle(self):
        self._auth()
        url = f'/api/v1/projects/{self.project.id}/like/'
        resp = self.client.post(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertTrue(resp.data['liked'])
        self.assertEqual(resp.data['likes_count'], 1)

        # Like again → unlike
        resp2 = self.client.post(url)
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)
        self.assertFalse(resp2.data['liked'])
        self.assertEqual(resp2.data['likes_count'], 0)

    def test_like_nonexistent_project(self):
        self._auth()
        resp = self.client.post('/api/v1/projects/00000000-0000-0000-0000-000000000000/like/')
        self.assertEqual(resp.status_code, status.HTTP_404_NOT_FOUND)

    # ── Bookmarks ──────────────────────────────────────────────────────────

    def test_bookmark_requires_auth(self):
        resp = self.client.post(f'/api/v1/projects/{self.project.id}/bookmark/')
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_bookmark_toggle(self):
        self._auth()
        url = f'/api/v1/projects/{self.project.id}/bookmark/'
        resp = self.client.post(url)
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertTrue(resp.data['bookmarked'])
        self.assertEqual(resp.data['bookmarks_count'], 1)

        # Bookmark again → remove
        resp2 = self.client.post(url)
        self.assertFalse(resp2.data['bookmarked'])
        self.assertEqual(resp2.data['bookmarks_count'], 0)

    def test_my_bookmarks_list(self):
        self._auth()
        from projects.models import ProjectBookmark
        ProjectBookmark.objects.create(user=self.profile, project=self.project)
        resp = self.client.get('/api/v1/users/me/bookmarks/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['count'], 1)
        self.assertEqual(resp.data['results'][0]['id'], str(self.project.id))

    # ── Comments ───────────────────────────────────────────────────────────

    def test_comment_list_public(self):
        resp = self.client.get(f'/api/v1/projects/{self.project.id}/comments/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_create_comment_requires_auth(self):
        resp = self.client.post(
            f'/api/v1/projects/{self.project.id}/comments/',
            {'body': 'Nice project!'}
        )
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_top_level_comment(self):
        self._auth()
        resp = self.client.post(
            f'/api/v1/projects/{self.project.id}/comments/',
            {'body': 'Great work!'}
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data['body'], 'Great work!')
        self.assertIsNone(resp.data['parent'])

    def test_create_reply_comment(self):
        self._auth()
        from projects.models import ProjectComment
        parent = ProjectComment.objects.create(
            project=self.project, author=self.profile, body='Parent comment'
        )
        resp = self.client.post(
            f'/api/v1/projects/{self.project.id}/comments/',
            {'body': 'A reply!', 'parent_id': str(parent.id)}
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(str(resp.data['parent']), str(parent.id))

    def test_edit_own_comment(self):
        self._auth()
        from projects.models import ProjectComment
        comment = ProjectComment.objects.create(
            project=self.project, author=self.profile, body='Original'
        )
        resp = self.client.patch(
            f'/api/v1/projects/comments/{comment.id}/',
            {'body': 'Edited body'}
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['body'], 'Edited body')

    def test_delete_own_comment(self):
        self._auth()
        from projects.models import ProjectComment
        comment = ProjectComment.objects.create(
            project=self.project, author=self.profile, body='To delete'
        )
        resp = self.client.delete(f'/api/v1/projects/comments/{comment.id}/')
        self.assertEqual(resp.status_code, status.HTTP_204_NO_CONTENT)

    def test_other_user_cannot_edit_comment(self):
        self._auth(self.other_user)
        from projects.models import ProjectComment
        comment = ProjectComment.objects.create(
            project=self.project, author=self.profile, body='Not yours'
        )
        resp = self.client.patch(
            f'/api/v1/projects/comments/{comment.id}/',
            {'body': 'Hacked!'}
        )
        self.assertEqual(resp.status_code, status.HTTP_403_FORBIDDEN)

    # ── Unified Search ─────────────────────────────────────────────────────

    def test_search_too_short_returns_empty(self):
        resp = self.client.get('/api/v1/search/?q=a')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['projects'], [])
        self.assertEqual(resp.data['developers'], [])

    def test_search_finds_project_by_title(self):
        resp = self.client.get('/api/v1/search/?q=Social+Test')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        titles = [p['title'] for p in resp.data['projects']]
        self.assertIn('Social Test Project', titles)

    def test_search_finds_developer_by_name(self):
        self.profile.name = 'Jane SearchDev'
        self.profile.save()
        resp = self.client.get('/api/v1/search/?q=SearchDev')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        usernames = [d['username'] for d in resp.data['developers']]
        self.assertIn('socialuser', usernames)

    def test_search_response_structure(self):
        resp = self.client.get('/api/v1/search/?q=test')
        self.assertIn('query', resp.data)
        self.assertIn('projects', resp.data)
        self.assertIn('developers', resp.data)
        self.assertIn('tags', resp.data)

    # ── Feed ───────────────────────────────────────────────────────────────

    def test_feed_public_returns_200(self):
        resp = self.client.get('/api/v1/feed/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn('results', resp.data)

    def test_feed_following_tab_authenticated(self):
        self._auth()
        from users.models import Follow
        Follow.objects.create(follower=self.profile, following=self.other_profile)
        resp = self.client.get('/api/v1/feed/?tab=following')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        ids = [str(p['id']) for p in resp.data['results']]
        self.assertIn(str(self.other_project.id), ids)

    def test_feed_trending_tab(self):
        resp = self.client.get('/api/v1/feed/?tab=trending')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_feed_new_tab(self):
        resp = self.client.get('/api/v1/feed/?tab=new')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    # ── ProjectSerializer social fields ────────────────────────────────────

    def test_project_detail_has_social_fields(self):
        resp = self.client.get(f'/api/v1/projects/{self.project.id}/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        for field in ['likes_count', 'bookmarks_count', 'comments_count', 'is_liked', 'is_bookmarked']:
            self.assertIn(field, resp.data, msg=f'Missing field: {field}')

    def test_is_liked_true_for_liked_project(self):
        self._auth()
        from projects.models import ProjectLike
        ProjectLike.objects.create(user=self.profile, project=self.project)
        resp = self.client.get(f'/api/v1/projects/{self.project.id}/')
        self.assertTrue(resp.data['is_liked'])
        self.assertEqual(resp.data['likes_count'], 1)


# ─── Phase 6 GitHub Tests ────────────────────────────────────────────────────

class Phase6GitHubTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='githubber', email='gh@example.com', password='testpass123'
        )
        self.profile = Profile.objects.get(user=self.user)

    def test_github_endpoint_no_username(self):
        resp = self.client.get(f'/api/v1/users/profiles/{self.profile.id}/github/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertFalse(resp.data['connected'])

    def test_github_endpoint_with_username(self):
        self.profile.github_username = 'octocat'
        self.profile.save()
        resp = self.client.get(f'/api/v1/users/profiles/{self.profile.id}/github/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertTrue(resp.data['connected'])
        self.assertEqual(resp.data['username'], 'octocat')

    def test_github_endpoint_with_social_url(self):
        self.profile.social_github = 'https://github.com/torvalds'
        self.profile.save()
        resp = self.client.get(f'/api/v1/users/profiles/{self.profile.id}/github/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertTrue(resp.data['connected'])
        self.assertEqual(resp.data['username'], 'torvalds')


# ─── Phase 7 Collaboration Tests ─────────────────────────────────────────────

class Phase7CollaborationTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user1 = User.objects.create_user(username='creator', email='creator@example.com', password='testpass123')
        self.profile1 = Profile.objects.get(user=self.user1)

        self.user2 = User.objects.create_user(username='applicant', email='app@example.com', password='testpass123')
        self.profile2 = Profile.objects.get(user=self.user2)

        from projects.models import CollaborationOpportunity
        self.opp = CollaborationOpportunity.objects.create(
            creator=self.profile1,
            title='React Frontend Contributor',
            role='frontend',
            skills_required='React, Tailwind',
            description='Help build modern UI components.',
            status='open'
        )

    def _auth(self, user):
        from rest_framework_simplejwt.tokens import RefreshToken
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_list_opportunities(self):
        resp = self.client.get('/api/v1/collaborations/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn('results', resp.data)
        self.assertGreaterEqual(len(resp.data['results']), 1)

    def test_create_opportunity_authenticated(self):
        self._auth(self.user1)
        resp = self.client.post('/api/v1/collaborations/', {
            'title': 'Python Backend Engineer',
            'role': 'backend',
            'skills_required': 'Django, PostgreSQL',
            'description': 'Help scale our API infrastructure.',
        })
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data['role'], 'backend')

    def test_apply_to_opportunity(self):
        self._auth(self.user2)
        resp = self.client.post(f'/api/v1/collaborations/{self.opp.id}/apply/', {
            'message': 'I have 3 years of React experience and would love to contribute.'
        })
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data['status'], 'pending')

    def test_cannot_apply_to_own_opportunity(self):
        self._auth(self.user1)
        resp = self.client.post(f'/api/v1/collaborations/{self.opp.id}/apply/', {
            'message': 'Applying to my own project'
        })
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_creator_decision_workflow(self):
        from projects.models import CollaborationApplication
        app = CollaborationApplication.objects.create(
            opportunity=self.opp,
            applicant=self.profile2,
            message='Pick me!',
            status='pending'
        )
        self._auth(self.user1)
        resp = self.client.patch(f'/api/v1/collaborations/applications/{app.id}/', {
            'status': 'accepted'
        })
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        app.refresh_from_db()
        self.assertEqual(app.status, 'accepted')

    def test_my_collaborations(self):
        self._auth(self.user1)
        resp = self.client.get('/api/v1/users/me/collaborations/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn('posted_opportunities', resp.data)
        self.assertIn('submitted_applications', resp.data)


# ─── Phase 8 Messaging & Notifications Tests ─────────────────────────────────

class Phase8MessagingAndNotificationsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.sender_user = User.objects.create_user(username='sender', email='sender@example.com', password='testpass123')
        self.sender_profile = Profile.objects.get(user=self.sender_user)

        self.recipient_user = User.objects.create_user(username='recipient', email='rec@example.com', password='testpass123')
        self.recipient_profile = Profile.objects.get(user=self.recipient_user)

    def _auth(self, user):
        from rest_framework_simplejwt.tokens import RefreshToken
        token = str(RefreshToken.for_user(user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_send_and_inbox_message(self):
        self._auth(self.sender_user)
        resp = self.client.post('/api/v1/messages/', {
            'recipient_id': str(self.recipient_profile.id),
            'subject': 'Project Collaboration',
            'body': 'Hi, are you open to working together?'
        })
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)

        # Recipient inbox check
        self._auth(self.recipient_user)
        inbox_resp = self.client.get('/api/v1/messages/?box=inbox')
        self.assertEqual(inbox_resp.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(inbox_resp.data['results']), 1)

    def test_unread_messages_count(self):
        from users.models import Message
        Message.objects.create(
            sender=self.sender_profile,
            recipient=self.recipient_profile,
            subject='Unread Hello',
            body='Body',
            is_read=False
        )
        self._auth(self.recipient_user)
        resp = self.client.get('/api/v1/messages/unread-count/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data['unread_count'], 1)

    def test_read_message_marks_read(self):
        from users.models import Message
        msg = Message.objects.create(
            sender=self.sender_profile,
            recipient=self.recipient_profile,
            subject='Mark read test',
            body='Hello',
            is_read=False
        )
        self._auth(self.recipient_user)
        resp = self.client.get(f'/api/v1/messages/{msg.id}/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        msg.refresh_from_db()
        self.assertTrue(msg.is_read)

    def test_notifications_flow(self):
        from users.models import Notification
        notif = Notification.objects.create(
            recipient=self.recipient_profile,
            sender=self.sender_profile,
            notification_type='comment',
            title='New comment on project',
            description='Dennis commented on your project',
            is_read=False
        )
        self._auth(self.recipient_user)
        resp = self.client.get('/api/v1/notifications/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(resp.data['results']), 1)

        # Mark single read
        patch_resp = self.client.patch(f'/api/v1/notifications/{notif.id}/read/')
        self.assertEqual(patch_resp.status_code, status.HTTP_200_OK)
        notif.refresh_from_db()
        self.assertTrue(notif.is_read)


# ─── Phase 9 Analytics Tests ─────────────────────────────────────────────────

class Phase9AnalyticsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username='analyst', email='analyst@example.com', password='testpass123')
        self.profile = Profile.objects.get(user=self.user)

    def _auth(self):
        from rest_framework_simplejwt.tokens import RefreshToken
        token = str(RefreshToken.for_user(self.user).access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')

    def test_analytics_unauthenticated(self):
        resp = self.client.get('/api/v1/analytics/me/')
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_analytics_authenticated(self):
        # Create a project + like + bookmark + comment to verify projects_breakdown and activity_stream
        from projects.models import Project, ProjectLike, ProjectBookmark, ProjectComment, Category
        cat = Category.objects.create(name='AI Apps')
        proj = Project.objects.create(
            owner=self.profile,
            category=cat,
            title='Analytics Breakdown Project',
            description='Testing analytics metrics with real records'
        )
        ProjectLike.objects.create(user=self.profile, project=proj)
        ProjectBookmark.objects.create(user=self.profile, project=proj)
        ProjectComment.objects.create(project=proj, author=self.profile, body='Great analytics!')

        self._auth()
        resp = self.client.get('/api/v1/analytics/me/')
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn('profile', resp.data)
        self.assertIn('overview', resp.data)
        self.assertIn('projects_breakdown', resp.data)
        self.assertIn('activity_stream', resp.data)
        self.assertEqual(resp.data['overview']['total_projects'], 1)
        self.assertEqual(resp.data['overview']['total_likes'], 1)
        self.assertEqual(resp.data['overview']['total_bookmarks'], 1)
        self.assertEqual(resp.data['projects_breakdown'][0]['bookmarks_count'], 1)

    def test_project_category_slug_and_owner_me_filters(self):
        from projects.models import Category, Project
        cat = Category.objects.create(name='Web Apps')
        Project.objects.create(owner=self.profile, category=cat, title='Web Tool')

        # Category slug filter must not raise ValidationError on UUID
        cat_resp = self.client.get(f'/api/v1/projects/?category={cat.slug}')
        self.assertEqual(cat_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(cat_resp.data), 1)

        # ?owner=me filter when authenticated
        self._auth()
        me_resp = self.client.get('/api/v1/projects/?owner=me')
        self.assertEqual(me_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(me_resp.data), 1)

    def test_platform_stats_and_project_ordering(self):
        from projects.models import Project, ProjectLike
        p2 = Project.objects.create(owner=self.profile, title='Second Ordered Project')
        ProjectLike.objects.create(user=self.profile, project=p2)

        stats_resp = self.client.get('/api/v1/stats/')
        self.assertEqual(stats_resp.status_code, status.HTTP_200_OK)
        self.assertIn('total_projects', stats_resp.data)
        self.assertGreaterEqual(stats_resp.data['total_projects'], 1)
        self.assertGreaterEqual(stats_resp.data['total_likes'], 1)

        for ord_val in ('-vote_total', '-created', '-likes'):
            resp = self.client.get(f'/api/v1/projects/?ordering={ord_val}')
            self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_vote_preserves_request_context_like_status(self):
        from projects.models import Project, ProjectLike
        other_user = User.objects.create_user(username='voter', email='voter@example.com', password='pw')
        other_profile = Profile.objects.get(user=other_user)
        proj = Project.objects.create(owner=other_profile, title='Voted Project')
        ProjectLike.objects.create(user=self.profile, project=proj)

        self._auth()
        vote_resp = self.client.post(f'/api/projects/{proj.id}/vote/', {'value': 'up'}, format='json')
        self.assertEqual(vote_resp.status_code, status.HTTP_200_OK)
        self.assertTrue(vote_resp.data['is_liked'])
        self.assertEqual(vote_resp.data['vote_total'], 1)

    def test_profiles_ordering_and_follower_urls(self):
        from projects.models import Project
        other_user = User.objects.create_user(username='follower1', email='f1@example.com', password='pw')
        other_profile = Profile.objects.get(user=other_user)
        Follow.objects.create(follower=other_profile, following=self.profile)
        Project.objects.create(owner=self.profile, title='Ordered Owner Project')

        for ord_val in ('-followers', '-projects', '-created', ''):
            res = self.client.get(f'/api/v1/users/profiles/{f"?ordering={ord_val}" if ord_val else ""}')
            self.assertEqual(res.status_code, status.HTTP_200_OK)
            self.assertIsInstance(res.data, list)
            if ord_val in ('-followers', '-projects'):
                self.assertEqual(res.data[0]['username'], 'analyst')

        f_res = self.client.get(f'/api/v1/users/profiles/{self.profile.id}/followers/')
        self.assertEqual(f_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(f_res.data), 1)
        self.assertIn('http://', f_res.data[0]['profile_image'])




