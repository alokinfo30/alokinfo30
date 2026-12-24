#!/usr/bin/env python3

import json
from pathlib import Path

from update_profile_projects import fetch_repositories, has_live_demo


OUTPUT = Path(__file__).resolve().parents[1] / "public" / "projects.json"


def export_projects():
    projects = []
    for repository in fetch_repositories():
        if not has_live_demo(repository):
            continue
        projects.append(
            {
                "id": repository["id"],
                "name": repository.get("name") or "Untitled project",
                "description": repository.get("description"),
                "homepage": repository["homepage"],
                "language": repository.get("language"),
                "topics": repository.get("topics") or [],
                "stargazers_count": repository.get("stargazers_count", 0),
                "updated_at": repository.get("updated_at"),
            }
        )

    projects.sort(key=lambda project: project.get("updated_at") or "", reverse=True)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(projects, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Exported {len(projects)} live demo projects to {OUTPUT}")


if __name__ == "__main__":
    export_projects()
