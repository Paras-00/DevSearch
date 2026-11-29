import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from django.conf import settings
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from django.utils.text import slugify

from projects.models import (
    Category,
    Project,
    Tag,
    Review,
    ProjectLike,
    ProjectBookmark,
    ProjectComment,
    CollaborationOpportunity,
)
from users.models import Profile, Skill, Experience, Education, Follow


CATEGORY_PALETTES = {
    "AI & Machine Learning": ((10, 28, 36), (16, 185, 129), (45, 212, 191)),
    "Backend & APIs": ((17, 19, 44), (99, 102, 241), (129, 140, 248)),
    "Web Application": ((12, 24, 48), (14, 165, 233), (56, 189, 248)),
    "Developer Tools": ((32, 20, 14), (245, 158, 11), (251, 191, 36)),
    "Cloud & DevOps": ((22, 18, 42), (168, 85, 247), (192, 132, 252)),
    "Mobile App": ((36, 14, 30), (244, 63, 94), (251, 113, 133)),
    "Django Ecosystem": ((9, 34, 24), (16, 185, 129), (52, 211, 153)),
    "Data & Databases": ((14, 28, 42), (20, 184, 166), (94, 234, 212)),
}


def _load_font(filename, size):
    candidates = [
        f"C:/Windows/Fonts/{filename}",
        f"/usr/share/fonts/truetype/dejavu/{filename}",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def _generate_repo_banner(rel_path, repo_slug, title, category_name, tags, stars_label):
    full_path = Path(settings.MEDIA_ROOT) / rel_path
    full_path.parent.mkdir(parents=True, exist_ok=True)
    if full_path.exists():
        return rel_path

    w, h = 1280, 720
    bg_dark, accent, accent_light = CATEGORY_PALETTES.get(
        category_name, ((15, 23, 42), (99, 102, 241), (129, 140, 248))
    )

    img = Image.new("RGB", (w, h), bg_dark)
    draw = ImageDraw.Draw(img, "RGBA")

    # Subtle vertical gradient blend toward deep slate
    for y in range(h):
        ratio = y / h
        r = int(bg_dark[0] * (1 - ratio * 0.45) + 9 * (ratio * 0.45))
        g = int(bg_dark[1] * (1 - ratio * 0.45) + 13 * (ratio * 0.45))
        b = int(bg_dark[2] * (1 - ratio * 0.45) + 22 * (ratio * 0.45))
        draw.line([(0, y), (w, y)], fill=(r, g, b, 255))

    # Decorative grid dots
    for gx in range(48, w, 48):
        for gy in range(48, h, 48):
            draw.ellipse([gx - 1, gy - 1, gx + 1, gy + 1], fill=(255, 255, 255, 22))

    # Glowing corner aura
    draw.ellipse([w - 480, -140, w + 160, 500], fill=(*accent, 38))
    draw.ellipse([-140, h - 380, 420, h + 180], fill=(*accent_light, 26))

    # Top accent bar
    draw.rectangle([0, 0, w, 8], fill=(*accent, 255))

    font_mono_sm = _load_font("consolab.ttf", 26)
    font_title = _load_font("segoeuib.ttf", 62)
    font_cat = _load_font("segoeuib.ttf", 24)
    font_tag = _load_font("consola.ttf", 24)

    # Category pill
    cat_text = f"  {category_name.upper()}  "
    cat_bbox = draw.textbbox((0, 0), cat_text, font=font_cat)
    cat_w = cat_bbox[2] - cat_bbox[0] + 24
    draw.rounded_rectangle([76, 86, 76 + cat_w, 134], radius=24, fill=(*accent, 45), outline=(*accent_light, 140), width=2)
    draw.text((88, 95), cat_text, font=font_cat, fill=(*accent_light, 255))

    # Stars pill on top right with crisp vector star
    star_text = f" {stars_label}"
    star_bbox = draw.textbbox((0, 0), star_text, font=font_mono_sm)
    star_w = star_bbox[2] - star_bbox[0] + 74
    pill_x0 = w - 76 - star_w
    draw.rounded_rectangle([pill_x0, 84, w - 76, 136], radius=24, fill=(255, 255, 255, 18), outline=(255, 255, 255, 55), width=2)
    # 5-point vector star centered at (pill_x0 + 30, 110)
    cx, cy, r_out, r_in = pill_x0 + 32, 109, 13, 5.5
    import math
    star_pts = []
    for i in range(10):
        angle = math.radians(-90 + i * 36)
        rad = r_out if i % 2 == 0 else r_in
        star_pts.append((cx + rad * math.cos(angle), cy + rad * math.sin(angle)))
    draw.polygon(star_pts, fill=(251, 191, 36, 255))
    draw.text((pill_x0 + 48, 95), star_text, font=font_mono_sm, fill=(248, 250, 252, 255))

    # Repo path
    draw.text((80, 188), repo_slug, font=font_mono_sm, fill=(148, 163, 184, 255))

    # Main project title (wrap cleanly if needed)
    words = title.split()
    lines = []
    cur = []
    for word in words:
        test_line = " ".join(cur + [word])
        tb = draw.textbbox((0, 0), test_line, font=font_title)
        if tb[2] - tb[0] <= w - 160:
            cur.append(word)
        else:
            if cur:
                lines.append(" ".join(cur))
            cur = [word]
    if cur:
        lines.append(" ".join(cur))

    y_cursor = 248
    for line in lines[:2]:
        draw.text((80, y_cursor), line, font=font_title, fill=(248, 250, 252, 255))
        y_cursor += 82

    # Tech stack pills along bottom
    tag_x = 80
    tag_y = h - 135
    for tag_name in tags[:4]:
        lbl = f"#{tag_name}"
        tb = draw.textbbox((0, 0), lbl, font=font_tag)
        tw = tb[2] - tb[0] + 36
        if tag_x + tw > w - 80:
            break
        draw.rounded_rectangle([tag_x, tag_y, tag_x + tw, tag_y + 52], radius=14, fill=(15, 23, 42, 220), outline=(*accent, 140), width=2)
        draw.text((tag_x + 18, tag_y + 12), lbl, font=font_tag, fill=(226, 232, 240, 255))
        tag_x += tw + 16

    img.save(full_path, format="PNG", optimize=True)
    return rel_path


def _generate_avatar(rel_path, initials, color_rgb):
    full_path = Path(settings.MEDIA_ROOT) / rel_path
    full_path.parent.mkdir(parents=True, exist_ok=True)
    if full_path.exists():
        return rel_path

    size = 400
    img = Image.new("RGB", (size, size), color_rgb)
    draw = ImageDraw.Draw(img, "RGBA")
    draw.ellipse([-40, -40, 260, 260], fill=(255, 255, 255, 28))
    draw.ellipse([180, 180, 440, 440], fill=(0, 0, 0, 35))

    font = _load_font("segoeuib.ttf", 148)
    bbox = draw.textbbox((0, 0), initials, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text(((size - tw) / 2, (size - th) / 2 - 14), initials, font=font, fill=(255, 255, 255, 255))

    img.save(full_path, format="PNG", optimize=True)
    return rel_path


def _generate_profile_cover(rel_path, color_rgb, username):
    full_path = Path(settings.MEDIA_ROOT) / rel_path
    full_path.parent.mkdir(parents=True, exist_ok=True)
    if full_path.exists():
        return rel_path

    w, h = 1200, 360
    img = Image.new("RGB", (w, h), (15, 23, 42))
    draw = ImageDraw.Draw(img, "RGBA")

    for y in range(h):
        ratio = y / h
        r = int(color_rgb[0] * (1 - ratio) * 0.45 + 15 * (0.55 + ratio * 0.45))
        g = int(color_rgb[1] * (1 - ratio) * 0.45 + 23 * (0.55 + ratio * 0.45))
        b = int(color_rgb[2] * (1 - ratio) * 0.45 + 42 * (0.55 + ratio * 0.45))
        draw.line([(0, y), (w, y)], fill=(r, g, b, 255))

    for gx in range(36, w, 36):
        for gy in range(36, h, 36):
            draw.ellipse([gx - 1, gy - 1, gx + 1, gy + 1], fill=(255, 255, 255, 24))

    draw.ellipse([w - 360, -100, w + 120, 320], fill=(*color_rgb, 60))
    draw.ellipse([-100, h - 220, 340, h + 140], fill=(99, 102, 241, 40))

    font_tag = _load_font("consolab.ttf", 22)
    draw.text((w - 280, h - 48), f"github.com/{username}", font=font_tag, fill=(226, 232, 240, 140))

    img.save(full_path, format="PNG", optimize=True)
    return rel_path


SEED_DEVELOPERS = [
    {
        "username": "tiangolo",
        "name": "Sebastián Ramírez",
        "email": "sebastian@fastapi.tiangolo.com",
        "location": "Berlin, Germany",
        "short_intro": "Creator of FastAPI, Typer, and SQLModel. Open-source API architect.",
        "bio": "Building developer-friendly high-performance Python frameworks with type safety and automated OpenAPI schemas.",
        "github_username": "tiangolo",
        "social_github": "https://github.com/tiangolo",
        "social_twitter": "https://twitter.com/tiangolo",
        "social_website": "https://tiangolo.com",
        "color": (16, 135, 117),
        "skills": [
            ("Python", "High-throughput async backend systems, ASGI architecture, and type-driven frameworks."),
            ("FastAPI", "Creator & core maintainer focusing on OpenAPI schemas and developer ergonomics."),
            ("Docker", "Production container pipelines and distributed cloud deployments."),
        ],
        "experience": {
            "title": "Principal OSS Architect",
            "company": "FastAPI Labs",
            "location": "Berlin / Remote",
            "start_date": "2019-01-01",
            "is_current": True,
            "description": "Leading development of FastAPI, SQLModel, and Asyncer ecosystems used across millions of production services.",
        },
        "education": {
            "institution": "National University of Colombia",
            "degree": "B.S.",
            "field_of_study": "Computer Engineering",
            "start_year": 2010,
            "end_year": 2015,
        },
    },
    {
        "username": "shadcn",
        "name": "shadcn",
        "email": "hello@ui.shadcn.com",
        "location": "San Francisco, CA",
        "short_intro": "Design engineer building accessible React UI systems and open-source primitives.",
        "bio": "Obsessed with clean typography, composable component primitives, Tailwind CSS systems, and accessible web interfaces.",
        "github_username": "shadcn",
        "social_github": "https://github.com/shadcn",
        "social_twitter": "https://twitter.com/shadcn",
        "social_website": "https://ui.shadcn.com",
        "color": (51, 65, 85),
        "skills": [
            ("React", "Composable headless component systems and custom hooks."),
            ("Tailwind CSS", "Design tokens, dark mode utilities, and accessible motion UI."),
            ("TypeScript", "Strict UI primitive APIs and compiler tooling."),
        ],
        "experience": {
            "title": "Staff Design Engineer",
            "company": "Vercel",
            "location": "San Francisco, CA",
            "start_date": "2023-03-01",
            "is_current": True,
            "description": "Designing next-generation web primitives, UI libraries, and Next.js application starters.",
        },
        "education": {
            "institution": "University of Waterloo",
            "degree": "B.C.S.",
            "field_of_study": "Computer Science",
            "start_year": 2014,
            "end_year": 2018,
        },
    },
    {
        "username": "tannerlinsley",
        "name": "Tanner Linsley",
        "email": "tanner@tanstack.com",
        "location": "Salt Lake City, UT",
        "short_intro": "Creator of TanStack Query, Router & Table. Full-stack TypeScript engineer.",
        "bio": "Open-source creator focused on deterministic server-state caching, type-safe routing, and virtualized data grids.",
        "github_username": "tannerlinsley",
        "social_github": "https://github.com/tannerlinsley",
        "social_twitter": "https://twitter.com/tannerlinsley",
        "social_website": "https://tanstack.com",
        "color": (217, 119, 6),
        "skills": [
            ("TypeScript", "End-to-end type inference and library API design."),
            ("React", "Async state synchronization, caching architectures, and performance profiling."),
            ("GraphQL", "Typed client queries and optimistic mutations."),
        ],
        "experience": {
            "title": "Co-Founder & Lead Maintainer",
            "company": "TanStack",
            "location": "Utah",
            "start_date": "2020-05-01",
            "is_current": True,
            "description": "Building framework-agnostic client state and routing tools powering enterprise frontends.",
        },
        "education": {
            "institution": "Brigham Young University",
            "degree": "B.S.",
            "field_of_study": "Information Systems",
            "start_year": 2012,
            "end_year": 2016,
        },
    },
    {
        "username": "charliermarsh",
        "name": "Charlie Marsh",
        "email": "charlie@astral.sh",
        "location": "Brooklyn, NY",
        "short_intro": "Founder at Astral. Building Ruff, uv, and Rust-powered Python developer tooling.",
        "bio": "Replacing legacy slow developer tools with high-parallelism Rust compilers, AST linters, and package resolvers.",
        "github_username": "charliermarsh",
        "social_github": "https://github.com/charliermarsh",
        "social_twitter": "https://twitter.com/charliermarsh",
        "social_website": "https://astral.sh",
        "color": (124, 58, 237),
        "skills": [
            ("Rust", "Zero-copy AST parsers, parallel task runners, and systems CLI utilities."),
            ("Python", "Static analysis rules, dependency resolution, and packaging internals."),
            ("Compilers", "Lexing, formatting engines, and incremental caching."),
        ],
        "experience": {
            "title": "Founder & CEO",
            "company": "Astral",
            "location": "New York",
            "start_date": "2022-08-01",
            "is_current": True,
            "description": "Architecting Ruff and uv to make Python tooling 10-100x faster.",
        },
        "education": {
            "institution": "Princeton University",
            "degree": "B.S.E.",
            "field_of_study": "Computer Science",
            "start_year": 2012,
            "end_year": 2016,
        },
    },
    {
        "username": "yyx990803",
        "name": "Evan You",
        "email": "evan@vitejs.dev",
        "location": "Singapore",
        "short_intro": "Creator of Vue.js and Vite. Focusing on instant frontend build tooling.",
        "bio": "Author of Vue and Vite, working on Rolldown, VoidZero, and modern ESM web bundler architecture.",
        "github_username": "yyx990803",
        "social_github": "https://github.com/yyx990803",
        "social_twitter": "https://twitter.com/youyuxi",
        "social_website": "https://vitejs.dev",
        "color": (79, 70, 229),
        "skills": [
            ("Vite", "Native ESM dev server and lightning-fast HMR pipelines."),
            ("Node.js", "Bundler plugins, Rollup optimization, and compiler toolchains."),
            ("TypeScript", "Typed reactive runtimes and compiler SFC transforms."),
        ],
        "experience": {
            "title": "Creator & Project Lead",
            "company": "VoidZero / Vite",
            "location": "Singapore",
            "start_date": "2016-02-01",
            "is_current": True,
            "description": "Maintaining Vite and Vue open-source ecosystems used by millions of web engineers.",
        },
        "education": {
            "institution": "Parsons School of Design",
            "degree": "M.F.A.",
            "field_of_study": "Design & Technology",
            "start_year": 2010,
            "end_year": 2012,
        },
    },
    {
        "username": "mitchellh",
        "name": "Mitchell Hashimoto",
        "email": "mitchell@cloudlabs.dev",
        "location": "Los Angeles, CA",
        "short_intro": "Systems programmer & infrastructure engineer (Terraform, Vagrant, Ghostty).",
        "bio": "Passionate about infrastructure automation, container orchestration, Zig terminal emulators, and developer experience.",
        "github_username": "mitchellh",
        "social_github": "https://github.com/mitchellh",
        "social_twitter": "https://twitter.com/mitchellh",
        "social_website": "https://mitchellh.com",
        "color": (109, 40, 217),
        "skills": [
            ("Go", "Distributed state graphs, Terraform providers, and cloud schedulers."),
            ("Kubernetes", "Multi-cluster orchestration, Ingress controllers, and observability."),
            ("Docker", "Container isolation and immutable builds."),
        ],
        "experience": {
            "title": "Systems Engineer",
            "company": "Independent / Ghostty",
            "location": "Los Angeles, CA",
            "start_date": "2021-01-01",
            "is_current": True,
            "description": "Designing GPU-accelerated terminal tooling and infrastructure primitives.",
        },
        "education": {
            "institution": "University of Washington",
            "degree": "B.S.",
            "field_of_study": "Computer Science",
            "start_year": 2007,
            "end_year": 2011,
        },
    },
    {
        "username": "rrousselgit",
        "name": "Remi Rousselet",
        "email": "remi@riverpod.dev",
        "location": "Paris, France",
        "short_intro": "Mobile & cross-platform engineer. Creator of Riverpod & Freezed.",
        "bio": "Building declarative state management libraries, code generators, and native performance tools for mobile apps.",
        "github_username": "rrousselGit",
        "social_github": "https://github.com/rrousselGit",
        "social_twitter": "https://twitter.com/remi_rousselet",
        "social_website": "https://riverpod.dev",
        "color": (225, 29, 72),
        "skills": [
            ("Flutter", "Cross-platform rendering, reactive providers, and animations."),
            ("React Native", "Bridge architecture, native modules, and iOS/Android builds."),
            ("Dart", "Static code generation and compile-time safety."),
        ],
        "experience": {
            "title": "Mobile Framework Maintainer",
            "company": "Invertase",
            "location": "Paris / Remote",
            "start_date": "2020-01-01",
            "is_current": True,
            "description": "Leading mobile developer tooling and reactive state libraries.",
        },
        "education": {
            "institution": "EPITECH Paris",
            "degree": "M.Sc.",
            "field_of_study": "Software Engineering",
            "start_year": 2013,
            "end_year": 2018,
        },
    },
    {
        "username": "hwchase17",
        "name": "Harrison Chase",
        "email": "harrison@langchain.dev",
        "location": "San Francisco, CA",
        "short_intro": "AI systems architect working on multi-agent orchestration and LLM tooling.",
        "bio": "Building stateful agent graphs, RAG evaluation harnesses, and production LLM observability pipelines.",
        "github_username": "hwchase17",
        "social_github": "https://github.com/hwchase17",
        "social_twitter": "https://twitter.com/hwchase17",
        "social_website": "https://langchain.com",
        "color": (5, 150, 105),
        "skills": [
            ("LLM", "Agentic reasoning graphs, tool calling, and memory persistence."),
            ("PyTorch", "High-throughput inference serving and quantization pipelines."),
            ("RAG", "Hybrid vector retrieval and evaluation benchmarks."),
        ],
        "experience": {
            "title": "Co-Founder & AI Architect",
            "company": "LangChain",
            "location": "San Francisco, CA",
            "start_date": "2022-10-01",
            "is_current": True,
            "description": "Architecting LangChain and LangGraph for stateful multi-actor LLM workflows.",
        },
        "education": {
            "institution": "Harvard University",
            "degree": "B.A.",
            "field_of_study": "Statistics & Computer Science",
            "start_year": 2013,
            "end_year": 2017,
        },
    },
    {
        "username": "tomchristie",
        "name": "Tom Christie",
        "email": "tom@encode.io",
        "location": "Brighton, UK",
        "short_intro": "Creator of Django REST Framework, Starlette, Uvicorn & HTTPX.",
        "bio": "Building foundational Python and Django web frameworks, serializers, ASGI servers, and async HTTP clients.",
        "github_username": "tomchristie",
        "social_github": "https://github.com/tomchristie",
        "social_twitter": "https://twitter.com/_tomchristie",
        "social_website": "https://www.django-rest-framework.org",
        "color": (15, 118, 110),
        "skills": [
            ("Django", "DRF serializers, ORM query optimization, permissions, and ASGI architecture."),
            ("Python", "Async I/O, HTTP/2 protocol parsers, and type-annotated APIs."),
            ("PostgreSQL", "Schema modeling, indexing, and multi-tenant API backends."),
        ],
        "experience": {
            "title": "Founder & OSS Maintainer",
            "company": "Encode OSS",
            "location": "Brighton, UK",
            "start_date": "2017-01-01",
            "is_current": True,
            "description": "Leading development of Django REST Framework, Starlette, Uvicorn, and HTTPX.",
        },
        "education": {
            "institution": "University of Sussex",
            "degree": "B.Sc.",
            "field_of_study": "Computer Science",
            "start_year": 2002,
            "end_year": 2005,
        },
    },
    {
        "username": "thomwolf",
        "name": "Thomas Wolf",
        "email": "thomas@huggingface.co",
        "location": "Paris, France",
        "short_intro": "Co-founder & Chief Science Officer at Hugging Face — Open AI Models & Transformers.",
        "bio": "Democratizing open-source machine learning models, PyTorch transformers, tokenizers, and reproducible AI research.",
        "github_username": "thomwolf",
        "social_github": "https://github.com/thomwolf",
        "social_twitter": "https://twitter.com/Thom_Wolf",
        "social_website": "https://huggingface.co",
        "color": (202, 138, 4),
        "skills": [
            ("Transformers", "Pretrained foundation models, LoRA fine-tuning, and model hubs."),
            ("PyTorch", "Distributed tensor training, mixed-precision, and Safetensors."),
            ("AI Models", "Multimodal vision-language models and open weights evaluation."),
        ],
        "experience": {
            "title": "Co-Founder & CSO",
            "company": "Hugging Face",
            "location": "Paris / Brooklyn",
            "start_date": "2016-06-01",
            "is_current": True,
            "description": "Leading open-source ML research, Transformers, Datasets, and the global AI Model Hub.",
        },
        "education": {
            "institution": "Sorbonne University",
            "degree": "Ph.D.",
            "field_of_study": "Physics & Machine Learning",
            "start_year": 2007,
            "end_year": 2011,
        },
    },
    {
        "username": "kiwicopple",
        "name": "Paul Copplestone",
        "email": "paul@supabase.io",
        "location": "Singapore",
        "short_intro": "Co-founder & CEO at Supabase — The Open-Source Postgres Developer Platform.",
        "bio": "Building PostgreSQL developer infrastructure, Row-Level Security, pgvector semantic search, and real-time sync.",
        "github_username": "kiwicopple",
        "social_github": "https://github.com/kiwicopple",
        "social_twitter": "https://twitter.com/kiwicopple",
        "social_website": "https://supabase.com",
        "color": (22, 163, 74),
        "skills": [
            ("PostgreSQL", "Row-Level Security, replication slots, and pgvector embeddings."),
            ("TypeScript", "Database SDKs, Edge Functions, and real-time WebSocket clients."),
            ("Prisma", "Schema migrations, connection pooling, and relational data modeling."),
        ],
        "experience": {
            "title": "Co-Founder & CEO",
            "company": "Supabase",
            "location": "Singapore",
            "start_date": "2020-01-01",
            "is_current": True,
            "description": "Scaling open-source PostgreSQL cloud infrastructure and developer tooling worldwide.",
        },
        "education": {
            "institution": "University of Canterbury",
            "degree": "B.E.",
            "field_of_study": "Computer Engineering",
            "start_year": 2006,
            "end_year": 2010,
        },
    },
    {
        "username": "rich_harris",
        "name": "Rich Harris",
        "email": "rich@svelte.dev",
        "location": "New York, NY",
        "short_intro": "Creator of Svelte, SvelteKit, and Rollup. Staff Software Engineer at Vercel.",
        "bio": "Building compiler-driven reactive web frameworks, Rollup bundlers, and zero-overhead interactive graphics.",
        "github_username": "Rich-Harris",
        "social_github": "https://github.com/Rich-Harris",
        "social_twitter": "https://twitter.com/Rich_Harris",
        "social_website": "https://svelte.dev",
        "color": (234, 88, 12),
        "skills": [
            ("Svelte", "Runes reactivity, fine-grained DOM compilation, and SSR transitions."),
            ("TypeScript", "AST compilers, bundler treeshaking, and full-stack types."),
            ("Vite", "SSR streaming adapters and edge deployment pipelines."),
        ],
        "experience": {
            "title": "Principal Software Engineer",
            "company": "Vercel",
            "location": "New York, NY",
            "start_date": "2021-11-01",
            "is_current": True,
            "description": "Architecting Svelte 5 Runes and SvelteKit full-stack web platform.",
        },
        "education": {
            "institution": "City, University of London",
            "degree": "M.A.",
            "field_of_study": "Interactive Journalism",
            "start_year": 2008,
            "end_year": 2009,
        },
    },
]


REAL_REPOS = [
    # AI & Machine Learning
    {
        "title": "LangGraph Multi-Agent Studio",
        "repo_slug": "langchain-ai/langgraph",
        "owner": "hwchase17",
        "category": "AI & Machine Learning",
        "stars_label": "14.2k",
        "is_featured": True,
        "source_link": "https://github.com/langchain-ai/langgraph",
        "demo_link": "https://langchain-ai.github.io/langgraph/",
        "tags": ["Python", "LangChain", "LLM", "AsyncIO", "AI Agents"],
        "description": "Build resilient, stateful, multi-actor applications with LLMs as cyclical computational graphs featuring human-in-the-loop checkpoints and streaming.",
        "documentation": "# LangGraph Architecture\n\nLangGraph models agent steps as nodes and conditional transitions as edges backed by durable state persistence.\n\n## Quickstart\n```bash\npip install -U langgraph\npython agent_graph.py\n```\n\n## Capabilities\n- Cyclical agent execution loops\n- Time-travel debugging checkpoints\n- Token-by-token WebSocket streaming",
    },
    {
        "title": "vLLM High-Throughput Inference Engine",
        "repo_slug": "vllm-project/vllm",
        "owner": "hwchase17",
        "category": "AI & Machine Learning",
        "stars_label": "42.8k",
        "is_featured": True,
        "source_link": "https://github.com/vllm-project/vllm",
        "demo_link": "https://docs.vllm.ai",
        "tags": ["Python", "CUDA", "PyTorch", "LLM", "Inference"],
        "description": "Easy, fast, and cheap LLM serving engine powered by PagedAttention, continuous batching, and OpenAI-compatible REST streaming endpoints.",
        "documentation": "# vLLM Serving Architecture\n\nvLLM eliminates KV-cache GPU memory fragmentation using PagedAttention virtual memory blocks.\n\n## Quickstart\n```bash\npip install vllm\nvllm serve meta-llama/Llama-3.1-8B-Instruct\n```\n\n## Benchmarks\n- Up to 24x higher throughput than naive HuggingFace generation\n- Native FP8 and AWQ quantization",
    },
    {
        "title": "Ollama Local Model Runner",
        "repo_slug": "ollama/ollama",
        "owner": "mitchellh",
        "category": "AI & Machine Learning",
        "stars_label": "118k",
        "is_featured": False,
        "source_link": "https://github.com/ollama/ollama",
        "demo_link": "https://ollama.com",
        "tags": ["Go", "C++", "LLM", "Docker", "GGUF"],
        "description": "Get up and running with Llama 3.3, DeepSeek, Mistral, and Gemma models locally with zero-config GPU acceleration and a clean REST daemon.",
        "documentation": "# Ollama Runtime\n\nSingle-binary local LLM daemon wrapping llama.cpp with Modelfile configuration and automatic VRAM offloading.\n\n## Quickstart\n```bash\nollama run llama3.2\n```",
    },
    {
        "title": "Open WebUI Extensible Chat Platform",
        "repo_slug": "open-webui/open-webui",
        "owner": "tiangolo",
        "category": "AI & Machine Learning",
        "stars_label": "68.5k",
        "is_featured": False,
        "source_link": "https://github.com/open-webui/open-webui",
        "demo_link": "https://openwebui.com",
        "tags": ["Svelte", "Python", "FastAPI", "RAG", "Docker"],
        "description": "User-friendly self-hosted AI workspace supporting Ollama, OpenAI-compatible APIs, local document RAG pipelines, and RBAC team workspaces.",
        "documentation": "# Open WebUI Stack\n\nBuilt on FastAPI + SvelteKit + WebSockets for offline-first AI productivity.\n\n## Deployment\n```bash\ndocker run -d -p 3000:8080 ghcr.io/open-webui/open-webui:main\n```",
    },

    # Backend & APIs
    {
        "title": "FastAPI Production Core",
        "repo_slug": "tiangolo/fastapi",
        "owner": "tiangolo",
        "category": "Backend & APIs",
        "stars_label": "82.4k",
        "is_featured": True,
        "source_link": "https://github.com/tiangolo/fastapi",
        "demo_link": "https://fastapi.tiangolo.com",
        "tags": ["Python", "FastAPI", "Pydantic", "OpenAPI", "AsyncIO"],
        "description": "Modern, high-performance Python web framework for building typed REST APIs with automatic Swagger UI, ReDoc schemas, and ASGI concurrency.",
        "documentation": "# FastAPI Framework\n\nBuilt atop Starlette and Pydantic v2 for zero-boilerplate validation and ASGI throughput.\n\n## Quickstart\n```bash\npip install fastapi[standard]\nfastapi dev main.py\n```",
    },
    {
        "title": "Django Ninja REST Toolkit",
        "repo_slug": "vitalik/django-ninja",
        "owner": "tiangolo",
        "category": "Backend & APIs",
        "stars_label": "8.1k",
        "is_featured": False,
        "source_link": "https://github.com/vitalik/django-ninja",
        "demo_link": "https://django-ninja.dev",
        "tags": ["Python", "Django", "Pydantic", "REST API", "PostgreSQL"],
        "description": "Fast Django REST framework inspired by FastAPI using Python type hints, Pydantic schemas, async views, and built-in OpenAPI generation.",
        "documentation": "# Django Ninja\n\nCombines Django ORM, Admin, and Migrations with typed Pydantic validation.\n\n## Quickstart\n```bash\npip install django-ninja\n```",
    },
    {
        "title": "tRPC End-to-End Type-Safe APIs",
        "repo_slug": "trpc/trpc",
        "owner": "tannerlinsley",
        "category": "Backend & APIs",
        "stars_label": "36.4k",
        "is_featured": False,
        "source_link": "https://github.com/trpc/trpc",
        "demo_link": "https://trpc.io",
        "tags": ["TypeScript", "Node.js", "React", "Zod", "GraphQL"],
        "description": "Move fast and break nothing. Build fully type-safe APIs between TypeScript backends and React clients with zero schema code generation.",
        "documentation": "# tRPC v11\n\nShare backend router types directly with your frontend via TypeScript inference and React Query integration.",
    },
    {
        "title": "Go Fiber High-Speed Web Framework",
        "repo_slug": "gofiber/fiber",
        "owner": "mitchellh",
        "category": "Backend & APIs",
        "stars_label": "35.1k",
        "is_featured": False,
        "source_link": "https://github.com/gofiber/fiber",
        "demo_link": "https://gofiber.io",
        "tags": ["Go", "REST API", "Microservices", "Redis", "HTTP"],
        "description": "Express-inspired Go web framework built on top of Fasthttp, designed for zero memory allocation and extreme microservice throughput.",
        "documentation": "# Fiber Engine\n\n```go\napp := fiber.New()\napp.Get(\"/health\", func(c *fiber.Ctx) error { return c.SendString(\"ok\") })\napp.Listen(\":3000\")\n```",
    },

    # Web Application
    {
        "title": "shadcn/ui Accessible Component System",
        "repo_slug": "shadcn-ui/ui",
        "owner": "shadcn",
        "category": "Web Application",
        "stars_label": "83.9k",
        "is_featured": True,
        "source_link": "https://github.com/shadcn-ui/ui",
        "demo_link": "https://ui.shadcn.com",
        "tags": ["React", "TypeScript", "Tailwind CSS", "Radix UI", "Accessibility"],
        "description": "Beautifully designed, accessible, copy-and-paste UI component primitives built with Radix UI and Tailwind CSS that you fully own.",
        "documentation": "# shadcn/ui Architecture\n\nComponents are installed directly into your repository via CLI so teams retain complete ownership over tokens and markup.\n\n## Quickstart\n```bash\nnpx shadcn@latest init\nnpx shadcn@latest add button dialog\n```",
    },
    {
        "title": "Next.js Commerce Full-Stack Storefront",
        "repo_slug": "vercel/commerce",
        "owner": "shadcn",
        "category": "Web Application",
        "stars_label": "12.6k",
        "is_featured": False,
        "source_link": "https://github.com/vercel/commerce",
        "demo_link": "https://demo.vercel.store",
        "tags": ["Next.js", "React", "TypeScript", "Tailwind CSS", "Edge"],
        "description": "Production App Router ecommerce starter featuring React Server Components, edge caching, cart drawer mutations, and instant search.",
        "documentation": "# Next.js Commerce\n\nUses React Server Actions, Suspense streaming, and ISR revalidation for sub-50ms storefront loads.",
    },
    {
        "title": "TanStack Query Async State Manager",
        "repo_slug": "TanStack/query",
        "owner": "tannerlinsley",
        "category": "Web Application",
        "stars_label": "44.2k",
        "is_featured": False,
        "source_link": "https://github.com/TanStack/query",
        "demo_link": "https://tanstack.com/query",
        "tags": ["TypeScript", "React", "Caching", "Hooks", "Frontend"],
        "description": "Powerful asynchronous state management, background synchronization, optimistic updates, and infinite scroll queries for TS/JS, React, and Vue.",
        "documentation": "# TanStack Query\n\nEliminates manual loading boilerplate with stale-while-revalidate caching and request deduplication.",
    },
    {
        "title": "Cal.com Open Scheduling Infrastructure",
        "repo_slug": "calcom/cal.com",
        "owner": "shadcn",
        "category": "Web Application",
        "stars_label": "34.8k",
        "is_featured": False,
        "source_link": "https://github.com/calcom/cal.com",
        "demo_link": "https://cal.com",
        "tags": ["Next.js", "TypeScript", "Prisma", "PostgreSQL", "OAuth"],
        "description": "Open-source scheduling infrastructure for everyone. Embeddable booking flows, team round-robin availability, Google/Outlook calendar sync, and webhooks.",
        "documentation": "# Cal.com Monorepo\n\nTurborepo architecture combining Next.js frontend, Prisma ORM, PostgreSQL, and tRPC endpoints.",
    },
    {
        "title": "Excalidraw Virtual Whiteboard Engine",
        "repo_slug": "excalidraw/excalidraw",
        "owner": "tannerlinsley",
        "category": "Web Application",
        "stars_label": "94.7k",
        "is_featured": False,
        "source_link": "https://github.com/excalidraw/excalidraw",
        "demo_link": "https://excalidraw.com",
        "tags": ["React", "TypeScript", "Canvas", "WebRTC", "Collaboration"],
        "description": "Virtual hand-drawn style whiteboard for sketching system architecture diagrams with end-to-end encrypted real-time peer collaboration.",
        "documentation": "# Excalidraw Architecture\n\nHTML5 Canvas roughjs rendering engine synchronized via WebSockets and end-to-end WebCrypto keys.",
    },

    # Developer Tools
    {
        "title": "Ruff Ultra-Fast Python Linter & Formatter",
        "repo_slug": "astral-sh/ruff",
        "owner": "charliermarsh",
        "category": "Developer Tools",
        "stars_label": "36.9k",
        "is_featured": True,
        "source_link": "https://github.com/astral-sh/ruff",
        "demo_link": "https://docs.astral.sh/ruff/",
        "tags": ["Rust", "Python", "AST", "CLI", "DX"],
        "description": "An extremely fast Python linter and code formatter written in Rust, executing 800+ rules with zero-config caching 10-100x faster than Flake8 and Black.",
        "documentation": "# Ruff Internals\n\nWritten in Rust with a custom Python 3.13 hand-rolled parser.\n\n## Quickstart\n```bash\npip install ruff\nruff check .\nruff format .\n```",
    },
    {
        "title": "Vite Next-Gen Frontend Build Tool",
        "repo_slug": "vitejs/vite",
        "owner": "yyx990803",
        "category": "Developer Tools",
        "stars_label": "71.8k",
        "is_featured": True,
        "source_link": "https://github.com/vitejs/vite",
        "demo_link": "https://vitejs.dev",
        "tags": ["TypeScript", "Rollup", "ESBuild", "HMR", "Node.js"],
        "description": "Instant server start, lightning-fast Hot Module Replacement (HMR), pre-bundled dependencies via esbuild, and optimized Rollup production builds.",
        "documentation": "# Vite Engine\n\nServes native ES modules directly during development and compiles optimized tree-shaken bundles for production.",
    },
    {
        "title": "Biome Web Toolchain Formatter & Linter",
        "repo_slug": "biomejs/biome",
        "owner": "charliermarsh",
        "category": "Developer Tools",
        "stars_label": "17.9k",
        "is_featured": False,
        "source_link": "https://github.com/biomejs/biome",
        "demo_link": "https://biomejs.dev",
        "tags": ["Rust", "TypeScript", "JavaScript", "CSS", "Linter"],
        "description": "One toolchain for your web project. High-speed formatter and linter for JS, TS, JSX, JSON, and CSS built in Rust.",
        "documentation": "# Biome CLI\n\n```bash\nnpx @biomejs/biome check --write .\n```",
    },
    {
        "title": "Lazygit Terminal UI for Git Workflows",
        "repo_slug": "jesseduffield/lazygit",
        "owner": "yyx990803",
        "category": "Developer Tools",
        "stars_label": "57.6k",
        "is_featured": False,
        "source_link": "https://github.com/jesseduffield/lazygit",
        "demo_link": "https://github.com/jesseduffield/lazygit",
        "tags": ["Go", "Git", "Terminal UI", "CLI", "Productivity"],
        "description": "Simple, fast terminal UI for git commands allowing interactive rebasing, cherry-picking, hunk staging, and branch graph navigation.",
        "documentation": "# Lazygit Shortcuts\n\nInteractive Go TUI wrapping git plumbing commands for seamless conflict resolution.",
    },

    # Cloud & DevOps
    {
        "title": "Coolify Self-Hosted PaaS Platform",
        "repo_slug": "coollabsio/coolify",
        "owner": "mitchellh",
        "category": "Cloud & DevOps",
        "stars_label": "39.1k",
        "is_featured": True,
        "source_link": "https://github.com/coollabsio/coolify",
        "demo_link": "https://coolify.io",
        "tags": ["Docker", "DevOps", "CI/CD", "Kubernetes", "PostgreSQL"],
        "description": "An open-source & self-hostable Heroku / Netlify / Vercel alternative supporting Git push deployments, automatic SSL certificates, and managed databases.",
        "documentation": "# Coolify Architecture\n\nOrchestrates Docker Compose stacks, Traefik reverse proxies, and Let's Encrypt TLS automation on any VPS.",
    },
    {
        "title": "Traefik Cloud-Native Edge Router",
        "repo_slug": "traefik/traefik",
        "owner": "mitchellh",
        "category": "Cloud & DevOps",
        "stars_label": "53.7k",
        "is_featured": False,
        "source_link": "https://github.com/traefik/traefik",
        "demo_link": "https://traefik.io",
        "tags": ["Go", "Docker", "Kubernetes", "Load Balancer", "TLS"],
        "description": "Modern reverse proxy and load balancer that auto-discovers Docker containers and Kubernetes services to route traffic with zero restarts.",
        "documentation": "# Traefik Dynamic Discovery\n\nWatches Docker/K8s APIs in real time to configure HTTP, gRPC, and WebSocket routes.",
    },
    {
        "title": "Prometheus Cloud Metrics & Alerting",
        "repo_slug": "prometheus/prometheus",
        "owner": "charliermarsh",
        "category": "Cloud & DevOps",
        "stars_label": "57.2k",
        "is_featured": False,
        "source_link": "https://github.com/prometheus/prometheus",
        "demo_link": "https://prometheus.io",
        "tags": ["Go", "Kubernetes", "Monitoring", "Time-Series", "Observability"],
        "description": "Open-source systems monitoring and alerting toolkit featuring a dimensional time-series database and PromQL analytics engine.",
        "documentation": "# Prometheus Engine\n\nPull-based metrics scraper and PromQL evaluator powering Kubernetes observability.",
    },
    {
        "title": "Terraform Infrastructure as Code CLI",
        "repo_slug": "hashicorp/terraform",
        "owner": "mitchellh",
        "category": "Cloud & DevOps",
        "stars_label": "44.1k",
        "is_featured": False,
        "source_link": "https://github.com/hashicorp/terraform",
        "demo_link": "https://www.terraform.io",
        "tags": ["Go", "AWS", "GCP", "IaC", "Cloud"],
        "description": "Build, change, and version cloud and on-prem infrastructure safely and efficiently using declarative HCL configuration graphs.",
        "documentation": "# Terraform Workflow\n\n```bash\nterraform init\nterraform plan\nterraform apply\n```",
    },

    # Mobile App
    {
        "title": "Expo Universal React Native Platform",
        "repo_slug": "expo/expo",
        "owner": "rrousselgit",
        "category": "Mobile App",
        "stars_label": "38.6k",
        "is_featured": True,
        "source_link": "https://github.com/expo/expo",
        "demo_link": "https://expo.dev",
        "tags": ["React Native", "TypeScript", "iOS", "Android", "Mobile"],
        "description": "An open-source framework for making universal native apps for Android, iOS, and web with file-based Expo Router and over-the-air updates.",
        "documentation": "# Expo Ecosystem\n\n```bash\nnpx create-expo-app@latest\nnpx expo start\n```",
    },
    {
        "title": "Tamagui Cross-Platform UI Compiler",
        "repo_slug": "tamagui/tamagui",
        "owner": "rrousselgit",
        "category": "Mobile App",
        "stars_label": "11.2k",
        "is_featured": False,
        "source_link": "https://github.com/tamagui/tamagui",
        "demo_link": "https://tamagui.dev",
        "tags": ["React Native", "React", "TypeScript", "Design System", "UI"],
        "description": "Optimizing React UI compiler and cross-platform component kit delivering atomic CSS on web and native Views on iOS/Android.",
        "documentation": "# Tamagui Compiler\n\nFlattens nested style trees at compile time into atomic stylesheets and native Views.",
    },
    {
        "title": "Flutter Riverpod Reactive State Kit",
        "repo_slug": "rrousselGit/riverpod",
        "owner": "rrousselgit",
        "category": "Mobile App",
        "stars_label": "6.8k",
        "is_featured": False,
        "source_link": "https://github.com/rrousselGit/riverpod",
        "demo_link": "https://riverpod.dev",
        "tags": ["Dart", "Flutter", "Mobile", "State Management", "Cross-Platform"],
        "description": "Compile-safe, testable reactive caching and data-binding framework for Flutter and Dart mobile applications.",
        "documentation": "# Riverpod Architecture\n\nDeclarative provider graph eliminating runtime BuildContext exceptions.",
    },
    {
        "title": "Capacitor Native Web Runtime Bridge",
        "repo_slug": "ionic-team/capacitor",
        "owner": "yyx990803",
        "category": "Mobile App",
        "stars_label": "13.1k",
        "is_featured": False,
        "source_link": "https://github.com/ionic-team/capacitor",
        "demo_link": "https://capacitorjs.com",
        "tags": ["TypeScript", "Swift", "Kotlin", "iOS", "Android"],
        "description": "Build cross-platform native Progressive Web Apps for iOS, Android, and desktop using React, Vite, and native Swift/Kotlin plugins.",
        "documentation": "# Capacitor Bridge\n\n```bash\nnpx cap add ios\nnpx cap sync\n```",
    },

    # Django Ecosystem
    {
        "title": "Django REST Framework Production Toolkit",
        "repo_slug": "encode/django-rest-framework",
        "owner": "tomchristie",
        "category": "Django Ecosystem",
        "stars_label": "28.9k",
        "is_featured": True,
        "source_link": "https://github.com/encode/django-rest-framework",
        "demo_link": "https://www.django-rest-framework.org",
        "tags": ["Django", "Python", "REST API", "PostgreSQL", "OpenAPI"],
        "description": "Powerful, flexible toolkit for building production Web APIs with Django ORM serialization, browsable API views, JWT/OAuth auth, and custom permissions.",
        "documentation": "# Django REST Framework\n\n```python\nclass ProjectViewSet(viewsets.ModelViewSet):\n    queryset = Project.objects.select_related('owner')\n    serializer_class = ProjectSerializer\n```\n\n## Core Features\n- ORM-backed ModelSerializers & ViewSets\n- Throttling, pagination & OpenAPI schemas\n- Pluggable authentication backends",
    },
    {
        "title": "Wagtail Headless Django CMS",
        "repo_slug": "wagtail/wagtail",
        "owner": "tomchristie",
        "category": "Django Ecosystem",
        "stars_label": "18.6k",
        "is_featured": False,
        "source_link": "https://github.com/wagtail/wagtail",
        "demo_link": "https://wagtail.org",
        "tags": ["Django", "Python", "CMS", "GraphQL", "React"],
        "description": "Enterprise Django content management system featuring StreamField block editors, multi-site editorial workflows, and headless REST/GraphQL APIs.",
        "documentation": "# Wagtail CMS\n\nPowering NASA, Google, and NHS content workflows built cleanly on Django models and migrations.",
    },
    {
        "title": "Saleor Django GraphQL Commerce Engine",
        "repo_slug": "saleor/saleor",
        "owner": "tomchristie",
        "category": "Django Ecosystem",
        "stars_label": "21.2k",
        "is_featured": True,
        "source_link": "https://github.com/saleor/saleor",
        "demo_link": "https://saleor.io",
        "tags": ["Django", "GraphQL", "Python", "Stripe", "PostgreSQL"],
        "description": "Modular, high-performance headless e-commerce core built with Django, GraphQL, Celery workers, and multi-currency Stripe/Adyen checkout webhooks.",
        "documentation": "# Saleor Architecture\n\nGraphQL-first Django backend with pluggable tax/payment apps, warehouse routing, and multi-channel pricing.",
    },
    {
        "title": "Django Allauth Authentication & MFA Suite",
        "repo_slug": "pennersr/django-allauth",
        "owner": "tomchristie",
        "category": "Django Ecosystem",
        "stars_label": "9.6k",
        "is_featured": False,
        "source_link": "https://github.com/pennersr/django-allauth",
        "demo_link": "https://docs.allauth.org",
        "tags": ["Django", "Python", "OAuth2", "MFA", "Security"],
        "description": "Integrated set of Django applications addressing user registration, TOTP multi-factor authentication, WebAuthn passkeys, and 90+ OAuth/OIDC providers.",
        "documentation": "# Django Allauth\n\nComplete account lifecycle: email verification, TOTP MFA, recovery codes, passkeys, and headless SPA API flows.",
    },
    {
        "title": "Django Unfold Modern Admin Studio",
        "repo_slug": "unfoldadmin/django-unfold",
        "owner": "tomchristie",
        "category": "Web Application",
        "stars_label": "3.2k",
        "is_featured": False,
        "source_link": "https://github.com/unfoldadmin/django-unfold",
        "demo_link": "https://unfoldadmin.com",
        "tags": ["Django", "Tailwind CSS", "Python", "HTMX", "Admin UI"],
        "description": "Modern dark/light Tailwind CSS theme and command-palette dashboard built natively on top of Django's built-in admin framework.",
        "documentation": "# Django Unfold\n\nDrop-in `ModelAdmin` upgrade bringing dark mode, KPI cards, inline charts, and HTMX tabs to Django Admin.",
    },
    {
        "title": "Celery Distributed Django Task Queue",
        "repo_slug": "celery/celery",
        "owner": "tomchristie",
        "category": "Backend & APIs",
        "stars_label": "25.4k",
        "is_featured": False,
        "source_link": "https://github.com/celery/celery",
        "demo_link": "https://docs.celeryq.dev",
        "tags": ["Python", "Django", "Celery", "Redis", "Async"],
        "description": "Asynchronous task queue and distributed job scheduler handling millions of background tasks per minute with Redis and RabbitMQ brokers.",
        "documentation": "# Celery Worker Pipelines\n\n```python\n@shared_task(bind=True, max_retries=3)\ndef sync_github_repos(self, profile_id):\n    ...\n```",
    },

    # AI & ML Models & Inference
    {
        "title": "Hugging Face Transformers Model Hub",
        "repo_slug": "huggingface/transformers",
        "owner": "thomwolf",
        "category": "AI & Machine Learning",
        "stars_label": "140.5k",
        "is_featured": True,
        "source_link": "https://github.com/huggingface/transformers",
        "demo_link": "https://huggingface.co/models",
        "tags": ["PyTorch", "Transformers", "AI Models", "LLM", "Python"],
        "description": "Unified model architecture library providing 500,000+ pretrained multimodal, vision, audio, and LLM weights with PyTorch, JAX, and Safetensors support.",
        "documentation": "# Transformers Model Pipeline\n\n```python\nfrom transformers import pipeline\ngen = pipeline('text-generation', model='Qwen/Qwen2.5-7B-Instruct')\n```",
    },
    {
        "title": "PyTorch Deep Learning Tensor Engine",
        "repo_slug": "pytorch/pytorch",
        "owner": "thomwolf",
        "category": "AI & Machine Learning",
        "stars_label": "87.2k",
        "is_featured": True,
        "source_link": "https://github.com/pytorch/pytorch",
        "demo_link": "https://pytorch.org",
        "tags": ["PyTorch", "CUDA", "AI Models", "Python", "Deep Learning"],
        "description": "Production deep learning framework offering dynamic autograd tensors, torch.compile JIT kernel fusion, and distributed FSDP model training.",
        "documentation": "# PyTorch 2.x\n\nCompiled neural architectures with FlashAttention, CUDA Graphs, and FSDP multi-node training.",
    },
    {
        "title": "llama.cpp Quantized GGUF Model Engine",
        "repo_slug": "ggerganov/llama.cpp",
        "owner": "thomwolf",
        "category": "AI & Machine Learning",
        "stars_label": "74.8k",
        "is_featured": False,
        "source_link": "https://github.com/ggerganov/llama.cpp",
        "demo_link": "https://github.com/ggerganov/llama.cpp",
        "tags": ["C++", "LLM", "GGUF", "AI Models", "CUDA"],
        "description": "Dependency-free C/C++ inference engine running quantized Llama, Qwen, Mistral, and DeepSeek models across Apple Metal, Vulkan, and CUDA GPUs.",
        "documentation": "# llama.cpp Quantization & Serving\n\n4-bit to 8-bit K-quant inference with OpenAI-compatible HTTP server and speculative decoding.",
    },

    # Data & Databases (ORMs, Typed Models, Postgres)
    {
        "title": "Supabase Open-Source Postgres Platform",
        "repo_slug": "supabase/supabase",
        "owner": "kiwicopple",
        "category": "Data & Databases",
        "stars_label": "78.9k",
        "is_featured": True,
        "source_link": "https://github.com/supabase/supabase",
        "demo_link": "https://supabase.com",
        "tags": ["PostgreSQL", "TypeScript", "pgvector", "Auth", "Realtime"],
        "description": "Open-source Postgres developer platform with instant PostgREST APIs, Row-Level Security, pgvector AI embeddings, Edge Functions, and Realtime CDC.",
        "documentation": "# Supabase Postgres Stack\n\nSelf-hostable Docker Compose suite combining Postgres, GoTrue Auth, PostgREST, Realtime, and Studio.",
    },
    {
        "title": "Pydantic v2 Typed Data Models",
        "repo_slug": "pydantic/pydantic",
        "owner": "tiangolo",
        "category": "Data & Databases",
        "stars_label": "22.7k",
        "is_featured": False,
        "source_link": "https://github.com/pydantic/pydantic",
        "demo_link": "https://docs.pydantic.dev",
        "tags": ["Python", "Pydantic", "Rust", "Data Models", "JSON Schema"],
        "description": "High-speed Python data model validation and schema serialization powered by pydantic-core in Rust with automatic JSON Schema generation.",
        "documentation": "# Pydantic v2 Core\n\n5x–50x faster validation implemented in Rust for typed Python models, configs, and LLM structured outputs.",
    },
    {
        "title": "Prisma Type-Safe ORM & Schema Models",
        "repo_slug": "prisma/prisma",
        "owner": "kiwicopple",
        "category": "Data & Databases",
        "stars_label": "41.3k",
        "is_featured": False,
        "source_link": "https://github.com/prisma/prisma",
        "demo_link": "https://www.prisma.io",
        "tags": ["Prisma", "TypeScript", "PostgreSQL", "ORM", "Data Models"],
        "description": "Declarative database schema modeling, automated SQL migrations, and auto-generated type-safe TypeScript query client for Postgres, MySQL & SQLite.",
        "documentation": "# Prisma ORM\n\nIntuitive relational schema modeling with generated TypeScript autocomplete across joins and transactions.",
    },
    {
        "title": "Grafana Observability & Telemetry Dashboards",
        "repo_slug": "grafana/grafana",
        "owner": "mitchellh",
        "category": "Data & Databases",
        "stars_label": "66.7k",
        "is_featured": False,
        "source_link": "https://github.com/grafana/grafana",
        "demo_link": "https://grafana.com",
        "tags": ["Go", "TypeScript", "Prometheus", "OpenTelemetry", "PostgreSQL"],
        "description": "Open-source analytics and interactive telemetry platform unifying Prometheus metrics, Loki logs, Tempo traces, and SQL data sources.",
        "documentation": "# Grafana Telemetry\n\nAlerting rules, PromQL query builders, and unified traces/metrics correlation.",
    },

    # Modern Frontend Frameworks
    {
        "title": "Svelte 5 Runes Compiler Framework",
        "repo_slug": "sveltejs/svelte",
        "owner": "rich_harris",
        "category": "Web Application",
        "stars_label": "81.4k",
        "is_featured": True,
        "source_link": "https://github.com/sveltejs/svelte",
        "demo_link": "https://svelte.dev",
        "tags": ["Svelte", "TypeScript", "Compiler", "Vite", "SSR"],
        "description": "Cybernetically enhanced web compiler introducing universal Runes ($state, $derived, $effect) and surgical DOM updates with tiny runtime bundles.",
        "documentation": "# Svelte 5 Runes\n\nFine-grained compiler reactivity with universal `.svelte.ts` state modules and seamless SSR hydration.",
    },
    {
        "title": "Astro Content-Driven Islands Engine",
        "repo_slug": "withastro/astro",
        "owner": "rich_harris",
        "category": "Web Application",
        "stars_label": "49.1k",
        "is_featured": False,
        "source_link": "https://github.com/withastro/astro",
        "demo_link": "https://astro.build",
        "tags": ["Astro", "TypeScript", "React", "Svelte", "Tailwind CSS"],
        "description": "Multi-framework web builder shipping zero JavaScript by default with partial Islands hydration across React, Vue, and Svelte components.",
        "documentation": "# Astro Islands Architecture\n\nMix React, Svelte, and Vue interactive islands on edge-rendered content pages.",
    },
]


SEED_COLLABORATIONS = [
    {
        "repo_title": "LangGraph Multi-Agent Studio",
        "owner": "hwchase17",
        "title": "Visual Graph Trace Debugger & State Time-Travel UI",
        "role": "frontend",
        "skills_required": "React, TypeScript, Tailwind CSS, WebSockets",
        "description": "Looking for a frontend engineer to build an interactive node-graph visualizer displaying agent reasoning traces and checkpoint rewind controls.",
    },
    {
        "repo_title": "FastAPI Production Core",
        "owner": "tiangolo",
        "title": "Pydantic v2 OpenAPI 3.1 Schema Benchmark Suite",
        "role": "backend",
        "skills_required": "Python, FastAPI, Pydantic, Pytest",
        "description": "Seeking backend contributors to automate OpenAPI 3.1 JSON schema validation benchmarks and async request throughput profiling.",
    },
    {
        "repo_title": "shadcn/ui Accessible Component System",
        "owner": "shadcn",
        "title": "WCAG AAA Keyboard Accessibility Audit & Combobox Primitives",
        "role": "designer",
        "skills_required": "React, Radix UI, ARIA, Tailwind CSS",
        "description": "Need UI/UX accessibility engineers to audit screen-reader announcements and build responsive multi-select combobox components.",
    },
    {
        "repo_title": "Ruff Ultra-Fast Python Linter & Formatter",
        "owner": "charliermarsh",
        "title": "Implement Django & FastAPI Best-Practice AST Rules in Rust",
        "role": "backend",
        "skills_required": "Rust, Python AST, Compilers",
        "description": "Collaborate on translating popular Python framework lint rules into native zero-copy Rust AST visitors.",
    },
    {
        "repo_title": "Coolify Self-Hosted PaaS Platform",
        "owner": "mitchellh",
        "title": "Zero-Downtime Kubernetes Helm Chart & S3 Backup Operator",
        "role": "devops",
        "skills_required": "Docker, Kubernetes, Go, Traefik",
        "description": "Help automate automated multi-region database snapshots and zero-downtime blue/green container rollouts.",
    },
    {
        "repo_title": "Expo Universal React Native Platform",
        "owner": "rrousselgit",
        "title": "Offline SQLite Sync Engine for Expo Router",
        "role": "mobile",
        "skills_required": "React Native, TypeScript, SQLite, Swift",
        "description": "Building offline-first background sync primitives with conflict resolution for universal iOS/Android Expo apps.",
    },
    {
        "repo_title": "Excalidraw Virtual Whiteboard Engine",
        "owner": "tannerlinsley",
        "title": "WebRTC Peer-to-Peer Voice & Live Cursor Presence",
        "role": "fullstack",
        "skills_required": "TypeScript, WebRTC, Canvas, Node.js",
        "description": "Add low-latency encrypted cursor rooms and diagram snapshot history for remote engineering architecture sessions.",
    },
    {
        "repo_title": "vLLM High-Throughput Inference Engine",
        "owner": "hwchase17",
        "title": "Speculative Decoding Kernel Tuning for Multi-GPU Nodes",
        "role": "ai_ml",
        "skills_required": "Python, CUDA, PyTorch, Triton",
        "description": "Benchmark and optimize speculative decoding kernels across H100 and RTX inference clusters.",
    },
    {
        "repo_title": "Vite Next-Gen Frontend Build Tool",
        "owner": "yyx990803",
        "title": "CSS LightningCSS Plugin Diagnostics & Source Map Tests",
        "role": "fullstack",
        "skills_required": "TypeScript, Vite, Node.js, Vitest",
        "description": "Expand cross-platform source-map accuracy tests and HMR error overlay diagnostics.",
    },
    {
        "repo_title": "Cal.com Open Scheduling Infrastructure",
        "owner": "shadcn",
        "title": "Stripe Connect Payouts & Webhook Retry Queue",
        "role": "fullstack",
        "skills_required": "Next.js, TypeScript, Prisma, PostgreSQL",
        "description": "Build idempotent webhook retry handlers and multi-currency paid consultation booking flows.",
    },
    {
        "repo_title": "Django REST Framework Production Toolkit",
        "owner": "tomchristie",
        "title": "Async Django ORM Streaming & OpenAPI 3.1 Generator",
        "role": "backend",
        "skills_required": "Django, Python, PostgreSQL, OpenAPI",
        "description": "Extend DRF generics for async database streaming responses and richer drf-spectacular OpenAPI schema typing.",
    },
    {
        "repo_title": "Hugging Face Transformers Model Hub",
        "owner": "thomwolf",
        "title": "Quantized Vision-Language Multimodal Inference Pipeline",
        "role": "ai_ml",
        "skills_required": "PyTorch, Transformers, Python, CUDA",
        "description": "Optimize 4-bit bitsandbytes/AWQ multimodal model loading and batch KV-cache benchmarks.",
    },
    {
        "repo_title": "Supabase Open-Source Postgres Platform",
        "owner": "kiwicopple",
        "title": "pgvector HNSW Hybrid Search & Edge Webhook Triggers",
        "role": "backend",
        "skills_required": "PostgreSQL, pgvector, TypeScript, Docker",
        "description": "Build high-recall hybrid BM25 + semantic vector indexes and reliable webhook delivery logs in Postgres.",
    },
    {
        "repo_title": "Svelte 5 Runes Compiler Framework",
        "owner": "rich_harris",
        "title": "Interactive Svelte 5 Migration Codemod & Playground",
        "role": "frontend",
        "skills_required": "Svelte, TypeScript, AST, Vite",
        "description": "Improve automated AST migration from Svelte 4 stores to Svelte 5 universal Runes.",
    },
    {
        "repo_title": "Saleor Django GraphQL Commerce Engine",
        "owner": "tomchristie",
        "title": "Multi-Warehouse Inventory Locks & Celery Order Webhooks",
        "role": "fullstack",
        "skills_required": "Django, Celery, GraphQL, PostgreSQL, React",
        "description": "Implement race-safe inventory allocation locks and storefront webhook replay tooling.",
    },
]


SAMPLE_COMMENTS = [
    (
        "The architecture documentation here is super clean. Have you benchmarked memory usage under high concurrency?",
        "Yes! Under continuous load tests, connection pooling and zero-copy serialization cut p99 latency by over 40%."
    ),
    (
        "Integrated this into our production stack last week — developer ergonomics and TypeScript/OpenAPI hints saved days of boilerplate.",
        None
    ),
    (
        "Love the clean modular layout. Would welcome a contributor PR for automated GitHub Actions release workflows!",
        "Feel free to check our open role in the Collaboration Hub and drop a proposal."
    ),
]


class Command(BaseCommand):
    help = "Seed 40 real open-source repositories across Django, AI Models, Databases, Cloud, and Web with custom visual banners and rich developer profiles."

    def handle(self, *args, **options):
        self.stdout.write("Seeding DevSearch 2.0 real repositories ecosystem...")

        # 1. Ensure all categories exist
        category_meta = {
            "Django Ecosystem": ("Django, DRF, Wagtail, Saleor, and Python web platforms", "layers"),
            "Data & Databases": ("PostgreSQL, ORM schemas, typed data models, and telemetry", "database"),
        }
        for cat_name in CATEGORY_PALETTES:
            desc, icon = category_meta.get(cat_name, (f"{cat_name} open-source projects", "code"))
            Category.objects.get_or_create(name=cat_name, defaults={"description": desc, "icon": icon})
        categories = {c.name: c for c in Category.objects.all()}

        # 1b. Enrich legacy sample profiles (remove Lorem Ipsum, add covers/career history)
        legacy_defaults = {
            "dennisivy": {
                "short_intro": "Full-Stack Django & React Instructor, Creator of Mumble Social Network",
                "github_username": "divanov11",
                "social_github": "https://github.com/divanov11",
                "color": (37, 99, 235),
                "exp": ("Full-Stack Educator & Developer", "Dennis Ivy Media", "Florida, USA", "2020-01-01", True, "Teaching Django, DRF, React, and scalable web architectures to hundreds of thousands of engineers."),
                "edu": ("Florida State University", "B.S.", "Software Engineering", 2013, 2017),
            },
            "shuvo": {
                "short_intro": "Python, Django & Full-Stack Web Application Developer",
                "bio": "Building robust Django backends, responsive e-commerce storefronts, and REST APIs with PostgreSQL and React.",
                "github_username": "shuvo",
                "color": (14, 116, 144),
                "exp": ("Backend Django Engineer", "CloudCart Solutions", "Remote", "2021-05-01", True, "Designing Django REST endpoints, Stripe payment flows, and background workers."),
                "edu": ("University of Alaska", "B.S.", "Computer Science", 2015, 2019),
            },
            "praveen": {
                "short_intro": "Backend Developer specializing in Python, Django, Vue.js & Modern Web Tooling",
                "bio": "Crafting interactive developer tools, code snippet search utilities, and Vue + Django microservices.",
                "github_username": "praveen",
                "color": (124, 58, 237),
                "replace_avatar": True,
                "exp": ("Software Engineer", "CodeCraft Labs", "India", "2021-02-01", True, "Developing developer productivity platforms using Django REST Framework and Vue.js."),
                "edu": ("NIT India", "B.Tech", "Computer Science & Engineering", 2016, 2020),
            },
        }
        for uname, ldata in legacy_defaults.items():
            lprof = Profile.objects.filter(username=uname).first()
            if lprof:
                if not lprof.cover_image:
                    lprof.cover_image = _generate_profile_cover(f"profiles/covers/cover_{uname}.png", ldata["color"], ldata["github_username"])
                if not lprof.bio or "Lorem Ipsum" in lprof.bio:
                    if "bio" in ldata:
                        lprof.bio = ldata["bio"]
                if ldata.get("replace_avatar") and str(lprof.profile_image).endswith("Window.png"):
                    initials = "".join([w[0].upper() for w in (lprof.name or uname).split()[:2]])
                    lprof.profile_image = _generate_avatar(f"profiles/dev_{uname}.png", initials, ldata["color"])
                if not lprof.github_username:
                    lprof.github_username = ldata["github_username"]
                if ldata.get("social_github") and not lprof.social_github:
                    lprof.social_github = ldata["social_github"]
                if ldata.get("short_intro") and (not lprof.short_intro or len(lprof.short_intro) < 25):
                    lprof.short_intro = ldata["short_intro"]
                lprof.is_email_verified = True
                lprof.save()
                if not lprof.experiences.exists():
                    t, c, loc, sd, curr, desc = ldata["exp"]
                    Experience.objects.get_or_create(
                        owner=lprof, title=t, company=c,
                        defaults={"location": loc, "start_date": sd, "is_current": curr, "description": desc},
                    )
                if not lprof.educations.exists():
                    inst, deg, fos, sy, ey = ldata["edu"]
                    Education.objects.get_or_create(
                        owner=lprof, institution=inst, degree=deg,
                        defaults={"field_of_study": fos, "start_year": sy, "end_year": ey},
                    )

        # 2. Seed developer profiles + avatars + skills + experience + education
        profile_map = {}
        created_devs = 0
        for dev in SEED_DEVELOPERS:
            user, u_created = User.objects.get_or_create(
                username=dev["username"],
                defaults={
                    "email": dev["email"],
                    "first_name": dev["name"],
                    "is_active": True,
                },
            )
            if u_created:
                user.set_password("DevSearch2026!")
                user.save()

            profile = Profile.objects.filter(user=user).first()
            if not profile:
                profile = Profile.objects.create(
                    user=user,
                    username=dev["username"],
                    email=dev["email"],
                    name=dev["name"],
                )

            initials = "".join([w[0].upper() for w in dev["name"].split()[:2]]) or dev["username"][:2].upper()
            avatar_rel = _generate_avatar(f"profiles/dev_{dev['username']}.png", initials, dev["color"])
            cover_rel = _generate_profile_cover(f"profiles/covers/cover_{dev['username']}.png", dev["color"], dev["username"])

            profile.name = dev["name"]
            profile.email = dev["email"]
            profile.location = dev["location"]
            profile.short_intro = dev["short_intro"]
            profile.bio = dev["bio"]
            profile.github_username = dev["github_username"]
            profile.social_github = dev["social_github"]
            profile.social_twitter = dev["social_twitter"]
            profile.social_website = dev["social_website"]
            profile.profile_image = avatar_rel
            profile.cover_image = cover_rel
            profile.is_email_verified = True
            profile.open_to_collaborate = True
            profile.save()

            for s_name, s_desc in dev["skills"]:
                Skill.objects.get_or_create(owner=profile, name=s_name, defaults={"description": s_desc})

            exp = dev["experience"]
            Experience.objects.get_or_create(
                owner=profile,
                title=exp["title"],
                company=exp["company"],
                defaults={
                    "location": exp["location"],
                    "start_date": exp["start_date"],
                    "is_current": exp["is_current"],
                    "description": exp["description"],
                },
            )

            edu = dev["education"]
            Education.objects.get_or_create(
                owner=profile,
                institution=edu["institution"],
                degree=edu["degree"],
                defaults={
                    "field_of_study": edu["field_of_study"],
                    "start_year": edu["start_year"],
                    "end_year": edu["end_year"],
                },
            )

            profile_map[dev["username"]] = profile
            if u_created:
                created_devs += 1

        # 3. Create follower graph among developers
        all_dev_profiles = list(profile_map.values())
        for idx, p in enumerate(all_dev_profiles):
            for offset in (1, 2, 3):
                target = all_dev_profiles[(idx + offset) % len(all_dev_profiles)]
                if p != target:
                    Follow.objects.get_or_create(follower=p, following=target)

        # 4. Seed 25 Real Repositories
        created_repos = 0
        repo_map = {}
        for idx, item in enumerate(REAL_REPOS):
            owner_profile = profile_map[item["owner"]]
            category_obj = categories.get(item["category"])
            slug_file = slugify(item["title"])[:45]
            banner_rel = _generate_repo_banner(
                f"repos/{slug_file}.png",
                item["repo_slug"],
                item["title"],
                item["category"],
                item["tags"],
                item["stars_label"],
            )

            proj, p_created = Project.objects.get_or_create(
                title=item["title"],
                defaults={
                    "owner": owner_profile,
                    "category": category_obj,
                    "description": item["description"],
                    "documentation": item["documentation"],
                    "source_link": item["source_link"],
                    "demo_link": item["demo_link"],
                    "is_featured": item["is_featured"],
                    "featured_image": banner_rel,
                },
            )

            # Ensure fields & banner are always synchronized even on re-run
            if not p_created:
                proj.owner = owner_profile
                proj.category = category_obj
                proj.description = item["description"]
                proj.documentation = item["documentation"]
                proj.source_link = item["source_link"]
                proj.demo_link = item["demo_link"]
                proj.is_featured = item["is_featured"]
                proj.featured_image = banner_rel
                proj.save()
            else:
                created_repos += 1

            for tag_name in item["tags"]:
                tag_obj, _ = Tag.objects.get_or_create(name=tag_name)
                proj.tags.add(tag_obj)

            # Realistic reviews from fellow maintainers (computes genuine vote_total & vote_ratio)
            reviewers = [p for p in all_dev_profiles if p != owner_profile]
            review_sample = reviewers[:4] if idx % 2 == 0 else reviewers[1:5]
            for r_idx, reviewer in enumerate(review_sample):
                val = "down" if (idx % 5 == 4 and r_idx == 3) else "up"
                Review.objects.get_or_create(
                    owner=reviewer,
                    project=proj,
                    defaults={
                        "value": val,
                        "body": f"Impressive repository architecture and clean code structure in {item['repo_slug']}.",
                    },
                )
            proj.getVoteCount

            # Likes & Bookmarks
            for lk_user in reviewers[:3]:
                ProjectLike.objects.get_or_create(user=lk_user, project=proj)
            for bm_user in reviewers[:2]:
                ProjectBookmark.objects.get_or_create(user=bm_user, project=proj)

            # Threaded comments
            if not proj.comments.exists():
                comment_pair = SAMPLE_COMMENTS[idx % len(SAMPLE_COMMENTS)]
                commenter = reviewers[0]
                top_comment = ProjectComment.objects.create(
                    project=proj,
                    author=commenter,
                    body=comment_pair[0],
                )
                if comment_pair[1]:
                    ProjectComment.objects.create(
                        project=proj,
                        author=owner_profile,
                        parent=top_comment,
                        body=comment_pair[1],
                    )

            repo_map[item["title"]] = proj

        # 5. Seed Collaboration Opportunities
        created_collabs = 0
        for col in SEED_COLLABORATIONS:
            project_obj = repo_map.get(col["repo_title"])
            creator_profile = profile_map.get(col["owner"])
            _, c_created = CollaborationOpportunity.objects.get_or_create(
                title=col["title"],
                creator=creator_profile,
                defaults={
                    "project": project_obj,
                    "role": col["role"],
                    "skills_required": col["skills_required"],
                    "description": col["description"],
                    "status": "open",
                },
            )
            if c_created:
                created_collabs += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Done! Created {created_devs} developers, {created_repos} real repositories "
                f"(total projects: {Project.objects.count()}), and {created_collabs} collaboration openings "
                f"(total collaborations: {CollaborationOpportunity.objects.count()})."
            )
        )
