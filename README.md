# 🚀 DevSearch 2.0 — Developer Studio & Collaboration Ecosystem

[![Python](https://img.shields.io/badge/Python-3.12%2B-blue?logo=python&logoColor=white)](https://www.python.org/)
[![Django](https://img.shields.io/badge/Django-6.1-092E20?logo=django&logoColor=white)](https://www.djangoproject.com/)
[![Django REST Framework](https://img.shields.io/badge/DRF-3.18%2B-red?logo=django&logoColor=white)](https://www.django-rest-framework.org/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-Animated-0055FF?logo=framer&logoColor=white)](https://www.framer.com/motion/)
[![OpenAPI 3.0](https://img.shields.io/badge/OpenAPI-3.0%20(Swagger%20%2F%20ReDoc)-85EA2D?logo=swagger&logoColor=black)](http://127.0.0.1:8000/api/docs/)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)

---

## 📌 Executive Overview

**DevSearch 2.0** is a full-stack developer portfolio, social networking, and real-time collaboration platform organized into a clean **`backend/` + `frontend/`** architecture:

- **Backend (`backend/`)**: A decoupled **Django + Django REST Framework (DRF)** API with SimpleJWT authentication, Django Channels / Daphne WebSockets for live messaging and notifications, DRF Spectacular OpenAPI 3.0 docs, role-based permissions, and cached GitHub API integration.
- **Frontend (`frontend/`)**: A **Vite + React 18 + Tailwind CSS + Framer Motion** Single Page Application (SPA) featuring a cyber-studio dual theme (Space-Graphite dark mode & Cool Titanium light mode), custom duotone SVG tech icons, interactive hero telemetry/API previews, mouse-tracking spotlight cards, spring-physics modals, and shimmering skeleton loaders.
- **Backward Compatibility**: All legacy Django template views (`/`, `/projects/`, `/profiles/`) and legacy API endpoints (`/api/projects/`, `/api/projects/<pk>/vote/`) remain operational alongside the `/api/v1/` REST endpoints.

---

## 🏛️ System Architecture

DevSearch 2.0 follows a modular 3-tier decoupled architecture designed for high throughput, sub-100ms API responses, and reactive frontend experiences.

```mermaid
flowchart TD
    subgraph ClientTier["Client Tier (React 18 SPA)"]
        UI["React SPA (Vite + Tailwind CSS)"]
        Router["React Router v6 (Protected Routes)"]
        AuthCtx["AuthContext (JWT Access & Refresh State)"]
        ThemeCtx["ThemeContext (Dark / Light Mode)"]
        AxiosClient["Axios Interceptor (Bearer Token & Error Handling)"]
        
        UI --> Router
        Router --> AuthCtx
        Router --> ThemeCtx
        UI --> AxiosClient
    end

    subgraph GatewayTier["API Gateway & Middleware"]
        CORS["Django CORS Headers"]
        JWTAuth["SimpleJWT Authentication Middleware"]
        Throttle["Rate Limiting & Throttling"]
        Swagger["DRF Spectacular (Swagger UI & ReDoc)"]
        RouterDispatcher["Django URL Dispatcher (/api/v1/ & Legacy /api/)"]
        
        AxiosClient --> CORS
        CORS --> JWTAuth
        JWTAuth --> Throttle
        Throttle --> RouterDispatcher
    end

    subgraph ServiceLayer["Service & Business Logic Tier"]
        AuthService["Auth & Security Engine"]
        ProfileService["Developer Profiles & Resume Engine"]
        PortfolioService["Projects & Screenshots Gallery"]
        SocialService["Social Interactions & Feed Engine"]
        CollabService["Collaboration Hub & Applications"]
        MessageService["Messaging & Notifications Dispatcher"]
        GitHubService["GitHub API Sync & Cache Layer"]
        AnalyticsService["Developer Analytics Aggregator"]
        
        RouterDispatcher --> AuthService
        RouterDispatcher --> ProfileService
        RouterDispatcher --> PortfolioService
        RouterDispatcher --> SocialService
        RouterDispatcher --> CollabService
        RouterDispatcher --> MessageService
        RouterDispatcher --> GitHubService
        RouterDispatcher --> AnalyticsService
    end

    subgraph DataTier["Data & Storage Tier"]
        DB[(Relational DB: SQLite / PostgreSQL)]
        Cache[(In-Memory / Redis Cache)]
        MediaStorage["Static & Media Assets (/images/)"]
        
        ServiceLayer --> DB
        GitHubService --> Cache
        PortfolioService --> MediaStorage
        ProfileService --> MediaStorage
    end
```

---

## 🌟 Comprehensive Feature Modules

| Phase | Module | Capabilities & Description |
| :--- | :--- | :--- |
| **Phase 1** | **Modern Backend Restructuring** | Decoupled architecture, modular settings, clean dependency separation, virtual environment isolation. |
| **Phase 2** | **Authentication & Security** | SimpleJWT token authentication, refresh rotation, email verification tokens, secure password reset workflow, custom exception handler. |
| **Phase 3** | **Interactive Developer Profiles** | Extended developer resume: Work Experience timeline, Education credentials, Skill taxonomy, Following/Follower network, Profile completion percentage calculator. |
| **Phase 4** | **Portfolio Showcase & Categories** | Project CRUD, multi-image screenshot carousel, Tag system, category taxonomy, demo/source URLs, legacy vote calculation. |
| **Phase 5** | **Social Interactions & Feed** | Heart Likes, personal Bookmarks, threaded multi-level Comments with replies, global Unified Search, and Community Activity Feed. |
| **Phase 6** | **GitHub Integration Engine** | Live GitHub profile & repository showcase fetching stars, forks, languages, with 1-hour cache and offline fallback. |
| **Phase 7** | **Collaboration Hub** | Project collaboration postings, role filtering, candidate pitch applications, creator applicant review, accept/decline decisions. |
| **Phase 8** | **Messaging & Notifications** | Direct messaging (Inbox & Sent tabs), unread counters, in-app notification alerts for follows, comments, messages, and application updates. |
| **Phase 9** | **Developer Analytics** | Developer dashboard: total upvotes/downvotes, average vote ratio, likes/bookmarks/comments counts, per-project breakdown, recent activity stream. |
| **Phase 10** | **SPA Fallback & Production Hardening** | Universal SPA routing catch-all, automated test suite across all domains, production Vite asset compilation. |

---

## 🔄 Core Workflows & Sequence Diagrams

### 1. Authentication & Token Refresh Lifecycle
```mermaid
sequenceDiagram
    autonumber
    actor User as Developer
    participant SPA as React Frontend (Axios)
    participant Auth as SimpleJWT / DRF
    participant DB as Database (User / Profile)

    User->>SPA: Enter Username & Password
    SPA->>Auth: POST /api/users/token/ {username, password}
    Auth->>DB: Validate credentials & is_active
    DB-->>Auth: Verified
    Auth-->>SPA: Return {access_token, refresh_token}
    SPA->>SPA: Store tokens in localStorage & AuthContext
    SPA->>Auth: GET /api/v1/users/me/ (Bearer <access>)
    Auth-->>SPA: Return Profile & Permissions

    Note over SPA,Auth: When access token expires (5 mins)
    SPA->>Auth: POST /api/users/token/refresh/ {refresh}
    alt Refresh Valid
        Auth-->>SPA: New {access_token}
        SPA->>SPA: Update AuthContext & retry original request
    else Refresh Expired
        Auth-->>SPA: 401 Unauthorized
        SPA->>SPA: Clear tokens & redirect to /login
    end
```

---

### 2. Collaboration Hub Application Lifecycle
```mermaid
sequenceDiagram
    autonumber
    actor Creator as Project Creator
    actor Candidate as Contributor
    participant Hub as Collaboration Hub API
    participant Notif as Notification Dispatcher
    participant DB as Database

    Creator->>Hub: POST /api/v1/collaborations/ (Title, Role, Skills, Description)
    Hub->>DB: Insert CollaborationOpportunity (status="open")
    DB-->>Hub: Created (id: UUID)
    
    Candidate->>Hub: GET /api/v1/collaborations/?role=frontend&status=open
    Hub-->>Candidate: List of Open Opportunities

    Candidate->>Hub: POST /api/v1/collaborations/<pk>/apply/ {message}
    Hub->>DB: Insert CollaborationApplication (status="pending")
    Hub->>Notif: Create Notification (type="application", recipient=Creator)
    Hub-->>Candidate: 201 Created (Applied)

    Creator->>Hub: GET /api/v1/collaborations/<pk>/applications/
    Hub-->>Creator: View Candidate Profile & Pitch Message

    alt Accept Candidate
        Creator->>Hub: PATCH /api/v1/collaborations/applications/<app_id>/ {status: "accepted"}
        Hub->>DB: Update Application status to "accepted"
        Hub->>Notif: Notify Candidate ("Your application was accepted! 🎉")
    else Decline Candidate
        Creator->>Hub: PATCH /api/v1/collaborations/applications/<app_id>/ {status: "rejected"}
        Hub->>DB: Update Application status to "rejected"
    end
```

---

### 3. GitHub Showcase Sync & Cache Architecture
```mermaid
sequenceDiagram
    autonumber
    actor Client as Visitor / Recruiter
    participant API as DevSearch API (/v1/users/profiles/<pk>/github/)
    participant Cache as Django Cache (1 Hour TTL)
    participant GitHub as GitHub REST API (v3)
    participant DB as Profile Table

    Client->>API: GET /api/v1/users/profiles/<pk>/github/
    API->>DB: Query profile.github_username / social_github
    DB-->>API: Username found (e.g., "dennisivy")

    API->>Cache: Check cache key ("gh_overview_dennisivy")
    alt Cache Hit
        Cache-->>API: Return cached JSON payload
        API-->>Client: 200 OK (Cached Repositories & Metrics)
    else Cache Miss
        API->>GitHub: GET api.github.com/users/{username}
        API->>GitHub: GET api.github.com/users/{username}/repos?sort=pushed
        alt GitHub Responds 200 OK
            GitHub-->>API: Return User & Top 6 Repositories
            API->>Cache: Set "gh_overview_dennisivy" (timeout=3600s)
            API-->>Client: 200 OK (Live Repos, Stars, Forks, Badges)
        else Rate Limit / Offline
            API-->>Client: 200 OK (Graceful fallback with error banner)
        end
    end
```

---

### 4. Real-Time Messaging & Notification Pipeline
```mermaid
sequenceDiagram
    autonumber
    actor Alice as Developer Alice
    actor Bob as Developer Bob
    participant MsgAPI as Messaging API
    participant NotifAPI as Notifications API
    participant DB as Database

    Alice->>MsgAPI: POST /api/v1/messages/ {recipient_id: Bob.id, subject: "Collab", body: "Let's connect!"}
    MsgAPI->>DB: Save Message (sender=Alice, recipient=Bob, is_read=False)
    MsgAPI->>DB: Create Notification (recipient=Bob, type="message", link="/messages")
    MsgAPI-->>Alice: 201 Created

    Note over Bob: Bob's Navbar polls unread count
    Bob->>NotifAPI: GET /api/v1/notifications/unread-count/
    NotifAPI-->>Bob: {unread_count: 1} (Red Badge Appears on Navbar)

    Bob->>MsgAPI: GET /api/v1/messages/<pk>/
    MsgAPI->>DB: Update Message is_read=True
    MsgAPI-->>Bob: 200 OK (Message Body & Sender Details)
```

---

## 🗄️ Database Schema & Entity Relationship Diagram (ERD)

All models utilize **UUID primary keys** for tamper-proof identification, automated timestamps, indexed foreign keys, and cascading relationships.

```mermaid
erDiagram
    User ||--o| Profile : "has one"
    Profile ||--o{ Skill : "possesses"
    Profile ||--o{ Experience : "has"
    Profile ||--o{ Education : "has"
    Profile ||--o{ Follow : "follower / following"
    Profile ||--o{ Project : "owns"
    Profile ||--o{ Review : "writes"
    Profile ||--o{ ProjectLike : "likes"
    Profile ||--o{ ProjectBookmark : "bookmarks"
    Profile ||--o{ ProjectComment : "posts"
    Profile ||--o{ CollaborationOpportunity : "creates"
    Profile ||--o{ CollaborationApplication : "applies"
    Profile ||--o{ Message : "sends / receives"
    Profile ||--o{ Notification : "receives"

    Category ||--o{ Project : "categorizes"
    Project ||--o{ Tag : "tagged with"
    Project ||--o{ ProjectScreenshot : "has screenshots"
    Project ||--o{ Review : "receives reviews"
    Project ||--o{ ProjectLike : "receives likes"
    Project ||--o{ ProjectBookmark : "saved in bookmarks"
    Project ||--o{ ProjectComment : "has discussions"
    Project ||--o{ CollaborationOpportunity : "linked to"

    CollaborationOpportunity ||--o{ CollaborationApplication : "receives"
    ProjectComment ||--o{ ProjectComment : "replies to"

    Profile {
        uuid id PK
        string name
        string email
        string username
        string headline
        text bio
        string location
        image profile_image
        string social_github
        string social_linkedin
        string social_twitter
        string social_website
        string github_username
        datetime created
    }

    Project {
        uuid id PK
        string title
        text description
        text documentation
        image featured_image
        string demo_link
        string source_link
        boolean is_featured
        int vote_total
        int vote_ratio
        datetime created
        datetime updated
    }

    CollaborationOpportunity {
        uuid id PK
        string title
        string role
        string skills_required
        text description
        string status
        datetime created
    }

    CollaborationApplication {
        uuid id PK
        text message
        string status
        datetime created
    }

    Message {
        uuid id PK
        string name
        string email
        string subject
        text body
        boolean is_read
        datetime created
    }

    Notification {
        uuid id PK
        string notification_type
        string title
        text description
        string link
        boolean is_read
        datetime created
    }
```

---

## 📡 REST API Reference

The interactive OpenAPI 3.0 specification can be explored at:
- **Swagger UI**: [http://127.0.0.1:8000/api/docs/](http://127.0.0.1:8000/api/docs/)
- **ReDoc**: [http://127.0.0.1:8000/api/redoc/](http://127.0.0.1:8000/api/redoc/)
- **Raw OpenAPI Schema**: [http://127.0.0.1:8000/api/schema/](http://127.0.0.1:8000/api/schema/)

### Endpoint Catalog

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| **Auth** | | | |
| `POST` | `/api/users/token/` | Obtain JWT access + refresh token pair | No |
| `POST` | `/api/users/token/refresh/` | Refresh expired access token | No |
| `POST` | `/api/v1/auth/register/` | Register new developer account | No |
| `POST` | `/api/v1/auth/verify-email/` | Verify user email token | No |
| `POST` | `/api/v1/auth/password-reset/` | Request password reset token | No |
| `POST` | `/api/v1/auth/password-reset-confirm/` | Confirm reset with new password | No |
| `POST` | `/api/v1/auth/change-password/` | Update authenticated password | Yes |
| **Profiles & Resume** | | | |
| `GET` | `/api/v1/users/me/` | Fetch current authenticated profile & stats | Yes |
| `PATCH` | `/api/v1/users/me/` | Update profile bio, avatar, socials, headline | Yes |
| `GET` | `/api/v1/users/profiles/` | List & filter developer directory (search, skills) | No |
| `GET` | `/api/v1/users/profiles/<pk>/` | View complete developer profile details | No |
| `POST` | `/api/v1/users/profiles/<pk>/follow/` | Follow or unfollow a developer | Yes |
| `GET` | `/api/v1/users/profiles/<pk>/github/` | Fetch cached GitHub profile & top repositories | No |
| `GET/POST` | `/api/v1/users/skills/` | List or add profile skills | Yes |
| `GET/POST` | `/api/v1/users/experiences/` | List or add career experience items | Yes |
| `GET/POST` | `/api/v1/users/educations/` | List or add education history items | Yes |
| **Projects & Portfolio** | | | |
| `GET` | `/api/v1/projects/` | List portfolio projects (paginated, search, tags, categories) | No |
| `POST` | `/api/v1/projects/` | Create a new portfolio project | Yes |
| `GET` | `/api/v1/projects/<pk>/` | Retrieve project detail with vote count & social flags | No |
| `PATCH/DELETE`| `/api/v1/projects/<pk>/` | Update or delete project (owner only) | Yes |
| `POST` | `/api/v1/projects/<pk>/screenshots/` | Upload project gallery screenshots | Yes |
| `POST` | `/api/v1/projects/<pk>/toggle-feature/` | Toggle featured project badge (admin/owner) | Yes |
| `GET` | `/api/v1/categories/` | List all project categories | No |
| **Social & Feed** | | | |
| `POST` | `/api/v1/projects/<pk>/like/` | Toggle heart like on project | Yes |
| `POST` | `/api/v1/projects/<pk>/bookmark/` | Toggle personal bookmark on project | Yes |
| `GET/POST` | `/api/v1/projects/<pk>/comments/` | List threaded discussions or submit comment | No / Yes |
| `DELETE` | `/api/v1/projects/comments/<id>/` | Delete own comment | Yes |
| `GET` | `/api/v1/users/me/bookmarks/` | List all saved bookmarks of authenticated user | Yes |
| `GET` | `/api/v1/feed/` | Community activity feed (recent projects, reviews) | No |
| `GET` | `/api/v1/search/` | Unified search across projects, devs, and skills | No |
| **Collaboration Hub** | | | |
| `GET` | `/api/v1/collaborations/` | Browse collaboration opportunities (role, status, search) | No |
| `POST` | `/api/v1/collaborations/` | Post a new collaboration position | Yes |
| `GET` | `/api/v1/collaborations/<pk>/` | View opportunity details & application status | No |
| `POST` | `/api/v1/collaborations/<pk>/apply/` | Apply to join a project with pitch message | Yes |
| `GET` | `/api/v1/collaborations/<pk>/applications/` | Creator view of applicants | Yes |
| `PATCH` | `/api/v1/collaborations/applications/<id>/` | Accept or decline candidate application | Yes |
| `GET` | `/api/v1/users/me/collaborations/` | View user's posted openings & submitted applications | Yes |
| **Messaging & Notifications** | | | |
| `GET` | `/api/v1/messages/` | Retrieve user messages (inbox or sent box) | Yes |
| `POST` | `/api/v1/messages/` | Send direct message to a developer | Yes |
| `GET/DELETE` | `/api/v1/messages/<pk>/` | Read message (marks read) or delete | Yes |
| `GET` | `/api/v1/messages/unread-count/` | Badge count of unread inbox messages | Yes |
| `GET` | `/api/v1/notifications/` | List activity notifications (paginated) | Yes |
| `GET` | `/api/v1/notifications/unread-count/` | Badge count of unread notifications | Yes |
| `POST` | `/api/v1/notifications/mark-all-read/` | Bulk mark all notifications as read | Yes |
| `PATCH` | `/api/v1/notifications/<pk>/read/` | Mark individual notification as read | Yes |
| **Developer Analytics** | | | |
| `GET` | `/api/v1/analytics/me/` | Aggregate metrics, vote ratio, per-project KPIs & audit stream | Yes |
| **Legacy Endpoints** | | | |
| `GET` | `/api/projects/` | Legacy projects list | No |
| `GET` | `/api/projects/<pk>/` | Legacy project detail | No |
| `POST` | `/api/projects/<pk>/vote/` | Legacy review upvote/downvote | Yes |
| `DELETE` | `/api/remove-tag/` | Legacy tag detachment | Yes |

---

## 💻 Repository & Frontend SPA Architecture

The project is split cleanly at the root into **`backend/`** (Django, DRF, Channels) and **`frontend/`** (React 18, Vite, Tailwind CSS, Framer Motion):

```
DevSearch/
├── backend/
│   ├── api/                    # Versioned REST API v1, WebSocket consumers, serializers & tests
│   ├── devsearch/              # Django settings, ASGI/WSGI entrypoints & SPA fallback router
│   ├── projects/               # Portfolio projects, tags, categories, reviews & collaborations
│   ├── users/                  # Profiles, skills, experience, education, follows & messaging
│   ├── static/ & templates/    # Media uploads, static assets & legacy Django templates
│   ├── manage.py
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── tailwind.config.js
    └── src/
        ├── components/
        │   └── common/
        │       ├── Navbar.jsx            # Glass nav with layoutId pills, / search & WebSocket badges
        │       ├── Footer.jsx            # System footer with OpenAPI/ReDoc links
        │       ├── MotionPrimitives.jsx  # BrandMark, SpotlightCard, StaggerGrid, ModalShell & ConfirmDialog
        │       ├── TechIcons.jsx         # Custom duotone SVG icon library & machined IconBadge containers
        │       └── LoadingSkeleton.jsx   # Shimmering skeleton placeholders
        ├── context/
        │   ├── AuthContext.jsx           # SimpleJWT token lifecycle & refresh
        │   ├── ThemeContext.jsx          # Cyber-studio Dark / Light mode switcher
        │   └── ToastContext.jsx          # Animated AnimatePresence toast queue
        ├── pages/
        │   ├── HomePage.jsx              # Studio hero, terminal search, live telemetry/JSON & Bento grid
        │   ├── ProjectsPage.jsx          # Searchable portfolio grid with category & stack filters
        │   ├── ProjectDetailPage.jsx     # Project showcase, lightbox, likes, bookmarks & threaded comments
        │   ├── ProjectFormPage.jsx       # Project creation & editing form with Markdown preview
        │   ├── DevelopersPage.jsx        # Developer directory with availability & sort filters
        │   ├── DeveloperProfilePage.jsx  # Resume timeline, skills, follow, message & GitHub showcase
        │   ├── CollaborationHubPage.jsx  # Collaboration openings, post/apply/review modals
        │   ├── MessagesPage.jsx          # Two-pane real-time messaging inbox
        │   ├── NotificationsPage.jsx     # Live WebSocket activity alerts stream
        │   ├── AnalyticsPage.jsx         # Developer telemetry dashboard & activity stream
        │   ├── BookmarksPage.jsx         # Saved projects vault
        │   ├── FeedPage.jsx              # Following, Trending & New Releases feed
        │   ├── SearchPage.jsx            # Global unified search across projects, devs & tags
        │   ├── AccountSettingsPage.jsx   # Profile media, career history & security settings
        │   └── LoginPage.jsx / RegisterPage.jsx / ForgotPasswordPage.jsx / ResetPasswordPage.jsx / VerifyEmailPage.jsx
        ├── services/
        │   └── api.js                    # Axios client with JWT interceptors
        └── App.jsx                       # Router, ErrorBoundary, ProtectedRoute & 404 fallback
```

### Route Map

- `/` — Homepage featuring platform metrics, hero spotlight, and trending projects.
- `/projects` — Explore projects with tag filtering, category badges, search, and pagination.
- `/projects/:id` — In-depth project overview, screenshots, likes, bookmarks, and threaded comments.
- `/projects/create` — Add a new portfolio showcase project *(Protected)*.
- `/developers` — Developer directory with skill-based search.
- `/profile/:id` — Rich developer profile, career history, education, and GitHub repo showcase.
- `/feed` — Real-time community activity feed.
- `/collaborations` — Collaboration Hub to recruit teammates or join projects.
- `/messages` — Direct messaging inbox with message thread viewer *(Protected)*.
- `/notifications` — Activity notifications center *(Protected)*.
- `/analytics` — Developer analytics dashboard with engagement metrics *(Protected)*.
- `/bookmarks` — Developer's bookmarked projects *(Protected)*.
- `/search?q=` — Unified search across projects, developers, and skills.
- `/account/settings` — Developer settings, career history, and credentials *(Protected)*.

---

## 🛠️ Installation & Setup Guide

### 1. Prerequisites
- **Python 3.12+**
- **Node.js 18+** & **npm**
- **Git**

### 2. Backend Setup (Django + DRF + Channels)

```powershell
# 1. Create & activate virtual environment from repo root
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# 2. Navigate into backend and install Python dependencies
cd backend
pip install -r requirements.txt

# 3. Apply database migrations
python manage.py migrate

# 4. Start Django development server (Port 8000)
python manage.py runserver
```

### 3. Frontend Setup (React + Vite SPA)

```powershell
# In a second terminal window from repo root:
cd frontend

# Install Node dependencies
npm install

# Start Vite development server (Port 5173)
npm run dev
```

The application is now live at:
- **Frontend SPA**: [http://localhost:5173/](http://localhost:5173/)
- **Backend API**: [http://127.0.0.1:8000/api/](http://127.0.0.1:8000/api/)
- **Swagger Documentation**: [http://127.0.0.1:8000/api/docs/](http://127.0.0.1:8000/api/docs/)

---

## 🧪 Testing & Verification

DevSearch 2.0 comes with an automated test suite verifying authentication, profile management, projects, social interactions, GitHub caching, collaborations, messaging, and analytics.

```powershell
# Run the automated backend test suite (from repo root)
.\.venv\Scripts\python.exe backend\manage.py test api

# Run production frontend build
npm --prefix frontend run build
```

---

## 🔐 Default Seeded Accounts

For testing and demonstration, the existing SQLite database contains pre-configured developer accounts:

| Username | Role | Notes |
| :--- | :--- | :--- |
| `dennisivy` | Lead Architect | 3 Projects, rich portfolio, active skills & reviews |
| `shuvo` | Full-Stack Dev | Multi-tag contributor |
| `praveen` | Frontend Engineer | Portfolio showcase |

*(Passphrase reset tokens can be requested via `/api/v1/auth/password-reset/` for local testing).*

---

## 📄 License & Attribution

This project builds upon the original educational work by **Dennis Ivy**. Upgraded, modernized, and expanded into the **DevSearch 2.0** full-stack ecosystem. Distributed under the MIT License.
