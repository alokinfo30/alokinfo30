#!/usr/bin/env python3

import json
from pathlib import Path

from update_profile_projects import fetch_repositories, has_live_demo, is_profile_repository


OUTPUT = Path(__file__).resolve().parents[1] / "public" / "projects.json"


def export_projects():
    projects_by_url = {}
    for repository in fetch_repositories():
        if is_profile_repository(repository):
            continue
        is_private = bool(repository.get("private"))
        html_url = repository.get("html_url")
        repository_key = (
            html_url
            or repository.get("full_name")
            or repository.get("name")
            or ""
        ).lower()
        if not repository_key:
            continue
        projects_by_url.setdefault(
            repository_key,
            {
                "id": repository.get("id"),
                "name": repository.get("name") or "Untitled project",
                "description": repository.get("description"),
                "homepage": repository["homepage"] if has_live_demo(repository) else None,
                "html_url": None if is_private else html_url,
                "language": repository.get("language"),
                "languages": repository.get("languages") or (
                    [repository["language"]] if repository.get("language") else []
                ),
                "topics": repository.get("topics") or [],
                "stargazers_count": repository.get("stargazers_count", 0),
                "updated_at": repository.get("updated_at"),
                "visibility": "private" if is_private else "public",
                "enterprise_list": repository.get("enterprise_list", False),
            },
        )

    projects = list(projects_by_url.values())
    projects.sort(key=lambda project: project.get("updated_at") or "", reverse=True)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(projects, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Exported {len(projects)} GitHub projects to {OUTPUT}")


if __name__ == "__main__":
    export_projects()
