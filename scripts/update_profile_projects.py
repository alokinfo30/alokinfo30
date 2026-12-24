#!/usr/bin/env python3

import html
import json
import os
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


README = Path(__file__).resolve().parents[1] / "README.md"
ENTERPRISE_PROJECTS = Path(__file__).resolve().parents[1] / "public" / "data" / "enterprise-projects.json"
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
            break
        page += 1

    repositories.extend(load_enterprise_repositories())
    repositories_by_url = {}
    repositories_without_url = []
    for repository in repositories:
        repository_url = repository.get("html_url")
        if repository_url:
            key = repository_url.lower()
            existing = repositories_by_url.get(key)
            if existing is None:
                repositories_by_url[key] = repository
            elif repository.get("enterprise_list"):
                existing["enterprise_list"] = True
                existing["private"] = repository.get("private", existing.get("private", False))
        else:
            repositories_without_url.append(repository)
    return list(repositories_by_url.values()) + repositories_without_url


def load_enterprise_repositories():
    if not ENTERPRISE_PROJECTS.exists():
        return []

    with ENTERPRISE_PROJECTS.open(encoding="utf-8") as source:
        projects = json.load(source)
    if not isinstance(projects, list):
        raise ValueError("Enterprise project data must be a JSON array.")

    repositories = []
    for project in projects:
        name_with_owner = project.get("nameWithOwner") or ""
        owner, separator, name = name_with_owner.partition("/")
        if not separator or not name:
            continue
        repositories.append(
            {
                "id": project.get("id"),
                "name": name,
                "full_name": name_with_owner,
                "owner": {"login": owner},
                "description": project.get("description"),
                "homepage": project.get("demoUrl"),
                "html_url": project.get("url"),
                "language": project.get("language"),
                "topics": [],
                "stargazers_count": project.get("stars", 0),
                "updated_at": project.get("updatedAt"),
                "pushed_at": project.get("updatedAt"),
                "private": project.get("visibility") == "private",
                "enterprise_list": True,
            }
        )
    return repositories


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


def is_profile_repository(repository):
    owner = repository.get("owner", {}).get("login", "")
    name = repository.get("name", "")
    return (
        owner.lower() == "alokinfo30"
        and name.lower() == "alokinfo30"
    )


def render_projects(repositories):
    projects = sorted(
        (repo for repo in repositories if not is_profile_repository(repo)),
        key=lambda repo: repo.get("pushed_at") or "",
        reverse=True,
    )
    if not projects:
        return "<p>No GitHub projects are currently listed.</p>"

    rows = []
    for project in projects:
        name = html.escape(project.get("name") or "Untitled project")
        if has_live_demo(project):
            project_url = html.escape(project["homepage"], quote=True)
            link_label = "Live demo"
        else:
            project_url = html.escape(project.get("html_url") or f"https://github.com/alokinfo30/{project.get('name', '')}", quote=True)
            link_label = "GitHub repository"
        language = html.escape(project.get("language") or "Not specified")
        visibility = "Private" if project.get("private") else "Public"
        membership = " · Enterprise list" if project.get("enterprise_list") else ""
        description = html.escape(project.get("description") or ("Explore this live demo." if has_live_demo(project) else "View the project repository for implementation details."))
        rows.append(
            "    <tr>\n"
            f'      <td><a href="{project_url}" target="_blank" rel="noopener noreferrer"><b>{name}</b></a><br/><sub>{link_label} · {visibility}{membership}</sub></td>\n'
            f"      <td>{language}</td>\n"
            f"      <td>{description}</td>\n"
            "    </tr>"
        )

    return (
        '<table width="100%">\n'
        "  <thead>\n"
        "    <tr><th align=\"left\">Project</th><th align=\"left\">Language</th><th align=\"left\">Description</th></tr>\n"
        "  </thead>\n"
        "  <tbody>\n"
        + "\n".join(rows)
        + "\n  </tbody>\n</table>\n\n"
        "<p><sub>Updated hourly from public and private GitHub repositories. Repositories without a configured demo URL link to GitHub.</sub></p>"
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
