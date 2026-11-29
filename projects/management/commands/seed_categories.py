from django.core.management.base import BaseCommand
from projects.models import Category


DEFAULT_CATEGORIES = [
    {"name": "Web Application", "icon": "globe", "description": "Full-stack web apps, SaaS tools, and portals."},
    {"name": "AI & Machine Learning", "icon": "cpu", "description": "LLM agents, ML pipelines, and data science projects."},
    {"name": "Developer Tools", "icon": "terminal", "description": "CLIs, SDKs, libraries, and productivity utilities."},
    {"name": "Mobile App", "icon": "smartphone", "description": "iOS, Android, and cross-platform mobile applications."},
    {"name": "Backend & APIs", "icon": "server", "description": "Microservices, REST/GraphQL APIs, and distributed systems."},
    {"name": "Cloud & DevOps", "icon": "cloud", "description": "Infrastructure, CI/CD, Kubernetes, and automation."},
]


class Command(BaseCommand):
    help = "Seed default DevSearch 2.0 project categories"

    def handle(self, *args, **options):
        created_count = 0
        for item in DEFAULT_CATEGORIES:
            _, created = Category.objects.get_or_create(
                name=item["name"],
                defaults={
                    "description": item["description"],
                    "icon": item["icon"],
                },
            )
            if created:
                created_count += 1
        self.stdout.write(self.style.SUCCESS(f"Seeded {created_count} categories."))
