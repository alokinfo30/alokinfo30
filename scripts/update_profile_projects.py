#!/usr/bin/env python3

import html
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


README = Path(__file__).resolve().parents[1] / "README.md"
START_MARKER = "<!-- START: dynamic-project-demos -->"
END_MARKER = "<!-- END: dynamic-project-demos -->"
PUBLIC_API_URL = "https://api.github.com/users/alokinfo30/repos"
AUTHENTICATED_API_URL = "https://api.github.com/user/repos"


def fetch_repositories():
    repositories = []
    page = 1
    token = os.environ.get("ENTERPRISE_PROJECTS_TOKEN") or os.environ.get("GITHUB_TOKEN")
    api_url = AUTHENTICATED_API_URL if token else PUBLIC_API_URL

    while True:
        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "alokinfo30-profile-project-list",
        }
        if token:
            headers["Authorization"] = f"Bearer {token}"

        query = f"per_page=100&page={page}"
        if token:
            query += "&visibility=all&affiliation=owner"
        else:
            query += "&sort=updated"
        request = Request(f"{api_url}?{query}", headers=headers)
        with urlopen(request, timeout=30) as response:
            batch = json.load(response)
        if not isinstance(batch, list):
            raise ValueError("GitHub repository API returned an unexpected response.")

        page_count = len(batch)
        if token:
            batch = [
                repository
                for repository in batch
                if repository.get("owner", {}).get("login", "").lower() == "alokinfo30"
            ]
        repositories.extend(batch)
        if page_count < 100:
            return repositories
        page += 1


def has_live_demo(repository):
    homepage = repository.get("homepage")
    if not isinstance(homepage, str):
        return False
    try:
        parsed_homepage = urlsplit(homepage)
    except ValueError:
        return False

    return (
        parsed_homepage.scheme in {"https", "http"}
        and bool(parsed_homepage.netloc)
    )


def render_projects(repositories):
    projects = sorted(
        (repo for repo in repositories if has_live_demo(repo)),
        key=lambda repo: repo.get("pushed_at") or "",
        reverse=True,
    )
    if not projects:
        return "<p>No projects with a live demo are currently listed.</p>"

    rows = []
    for project in projects:
        name = html.escape(project.get("name") or "Untitled project")
        homepage = html.escape(project["homepage"], quote=True)
        language = html.escape(project.get("language") or "Not specified")
        description = html.escape(project.get("description") or "Open the live demo to explore this project.")
        rows.append(
            "    <tr>\n"
            f'      <td><a href="{homepage}" target="_blank" rel="noopener noreferrer"><b>{name}</b></a></td>\n'
            f"      <td>{language}</td>\n"
            f"      <td>{description}</td>\n"
            "    </tr>"
        )

    return (
        '<table width="100%">\n'
        "  <thead>\n"
        "    <tr><th align=\"left\">Project demo</th><th align=\"left\">Language</th><th align=\"left\">Description</th></tr>\n"
        "  </thead>\n"
        "  <tbody>\n"
        + "\n".join(rows)
        + "\n  </tbody>\n</table>\n\n"
        "<p><sub>Updated hourly from GitHub repositories with a live demo URL.</sub></p>"
    )


def update_readme(content):
    start = content.find(START_MARKER)
    end = content.find(END_MARKER)
    if start == -1 or end == -1 or end < start:
        raise ValueError("README is missing the dynamic project section markers.")

    body_start = start + len(START_MARKER)
    return content[:body_start] + "\n" + render_projects(fetch_repositories()) + "\n" + content[end:]


if __name__ == "__main__":
    original = README.read_text(encoding="utf-8")
    updated = update_readme(original)
    if updated != original:
        README.write_text(updated, encoding="utf-8")
