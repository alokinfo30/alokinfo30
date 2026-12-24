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
GRAPHQL_API_URL = "https://api.github.com/graphql"
GRAPHQL_QUERY = """
query($after: String) {
  viewer {
    lists(first: 20) {
      nodes {
        name
        items(first: 100, after: $after) {
          nodes {
            ... on Repository {
              databaseId
              name
              nameWithOwner
              url
              description
              stargazerCount
              homepageUrl
              isPrivate
              updatedAt
              primaryLanguage { name }
              languages(first: 100) {
                nodes { name }
              }
              repositoryTopics(first: 20) {
                nodes {
                  topic { name }
                }
              }
            }
          }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  }
}
"""


def fetch_repositories():
    token = os.environ.get("ENTERPRISE_PROJECTS_TOKEN") or os.environ.get("GITHUB_TOKEN")
    if token:
        repositories = fetch_enterprise_repositories(token)
        save_enterprise_repository_snapshot(repositories)
    else:
        repositories = load_enterprise_repositories()
    repositories_by_url = {}
    for repository in repositories:
        key = (
            repository.get("html_url")
            or repository.get("full_name")
            or repository.get("name")
            or ""
        ).lower()
        if key:
            repositories_by_url.setdefault(key, repository)
    return list(repositories_by_url.values())


def save_enterprise_repository_snapshot(repositories):
    projects = []
    for repository in repositories:
        projects.append(
            {
                "id": repository.get("id"),
                "nameWithOwner": repository.get("full_name"),
                "description": repository.get("description") or "",
                "language": repository.get("language"),
                "stars": repository.get("stargazers_count", 0),
                "demoUrl": repository.get("homepage"),
                "url": None if repository.get("private") else repository.get("html_url"),
                "visibility": "private" if repository.get("private") else "public",
                "updatedAt": repository.get("updated_at"),
                "languages": repository.get("languages") or (
                    [repository["language"]] if repository.get("language") else []
                ),
                "topics": repository.get("topics") or [],
            }
        )

    ENTERPRISE_PROJECTS.parent.mkdir(parents=True, exist_ok=True)
    ENTERPRISE_PROJECTS.write_text(
        json.dumps(projects, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def fetch_enterprise_repositories(token):
    repositories = []
    after = None
    has_next_page = True

    while has_next_page:
        payload = json.dumps(
            {"query": GRAPHQL_QUERY, "variables": {"after": after}}
        ).encode("utf-8")
        request = Request(
            GRAPHQL_API_URL,
            data=payload,
            headers={
                "Authorization": f"Bearer {token}",
                "Accept": "application/vnd.github+json",
                "Content-Type": "application/json",
                "User-Agent": "alokinfo30-profile-project-list",
            },
            method="POST",
        )
        with urlopen(request, timeout=30) as response:
            result = json.load(response)
        if result.get("errors"):
            raise ValueError(f"GitHub GraphQL error: {json.dumps(result['errors'])}")

        lists = result.get("data", {}).get("viewer", {}).get("lists", {}).get("nodes") or []
        normalized_name = lambda item: (item.get("name") or "").strip().lower()
        enterprise_list = next(
            (item for item in lists if normalized_name(item) == "enterprise"),
            None,
        ) or next(
            (item for item in lists if normalized_name(item).startswith("enterprise ")),
            None,
        )
        if not enterprise_list:
            available = ", ".join(item.get("name", "") for item in lists) or "(none)"
            raise ValueError(f"Enterprise repository list not found. Available lists: {available}")

        items = enterprise_list.get("items") or {}
        for repository in items.get("nodes") or []:
            full_name = (repository or {}).get("nameWithOwner")
            if not full_name:
                continue
            owner, separator, name = full_name.partition("/")
            if not separator or not name:
                continue
            topics = [
                topic_node["topic"]["name"]
                for topic_node in (repository.get("repositoryTopics") or {}).get("nodes") or []
                if topic_node and topic_node.get("topic")
            ]
            repositories.append(
                {
                    "id": repository.get("databaseId"),
                    "name": name,
                    "full_name": full_name,
                    "owner": {"login": owner},
                    "description": repository.get("description"),
                    "homepage": repository.get("homepageUrl"),
                    "html_url": repository.get("url"),
                    "language": (repository.get("primaryLanguage") or {}).get("name"),
                    "languages": [
                        language["name"]
                        for language in (repository.get("languages") or {}).get("nodes") or []
                        if language and language.get("name")
                    ],
                    "topics": topics,
                    "stargazers_count": repository.get("stargazerCount", 0),
                    "updated_at": repository.get("updatedAt"),
                    "pushed_at": repository.get("updatedAt"),
                    "private": bool(repository.get("isPrivate")),
                    "enterprise_list": True,
                }
            )

        page_info = items.get("pageInfo") or {}
        has_next_page = bool(page_info.get("hasNextPage"))
        next_cursor = page_info.get("endCursor")
        if has_next_page and (not next_cursor or next_cursor == after):
            raise ValueError("GitHub enterprise list pagination did not advance.")
        after = next_cursor

    return repositories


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
                "languages": project.get("languages") or (
                    [project["language"]] if project.get("language") else []
                ),
                "topics": project.get("topics") or [],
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
    for project in projects[:10]:
        name = html.escape(project.get("name") or "Untitled project")
        if has_live_demo(project):
            project_url = html.escape(project["homepage"], quote=True)
            link_label = "Live demo"
        elif project.get("private"):
            project_url = None
            link_label = "Source link hidden"
        else:
            project_url = html.escape(project.get("html_url") or f"https://github.com/alokinfo30/{project.get('name', '')}", quote=True)
            link_label = "GitHub repository"
        languages = project.get("languages") or (
            [project["language"]] if project.get("language") else []
        )
        language = html.escape(", ".join(languages) or "Not specified")
        visibility = "Private" if project.get("private") else "Public"
        membership = " · Enterprise list" if project.get("enterprise_list") else ""
        description = html.escape(project.get("description") or ("Explore this live demo." if has_live_demo(project) else "View the project repository for implementation details."))
        project_name = (
            f'<a href="{project_url}" target="_blank" rel="noopener noreferrer"><b>{name}</b></a>'
            if project_url
            else f"<b>{name}</b>"
        )
        rows.append(
            "    <tr>\n"
            f"      <td>{project_name}<br/><sub>{link_label} · {visibility}{membership}</sub></td>\n"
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
        f'<p><sub>Showing the 10 most recently updated projects. <a href="https://alokinfo30.github.io/alokinfo30/#projects">Browse all {len(projects)} projects with pagination</a>.</sub></p>\n\n'
        "<p><sub>Updated every 5 minutes from the curated Enterprise list. Private repository source links are hidden; public repositories without a demo URL link to GitHub.</sub></p>"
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
