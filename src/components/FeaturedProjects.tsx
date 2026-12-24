import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ExternalLink, Sparkles } from 'lucide-react';

interface GitHubRepository {
  id: number;
  name: string;
  description: string | null;
  homepage: string | null;
  html_url: string | null;
  language: string | null;
  languages: string[];
  topics: string[];
  stargazers_count: number;
  updated_at: string;
  visibility: 'public' | 'private';
  enterprise_list: boolean;
}

const PROJECTS_PER_PAGE = 10;

export const FeaturedProjects: React.FC = () => {
  const [projects, setProjects] = useState<GitHubRepository[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();

    const loadProjects = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}projects.json?t=${Date.now()}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`Live project data request failed (${response.status})`);

        const repositories: GitHubRepository[] = await response.json();
        setProjects(repositories);
        setError(null);
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name === 'AbortError') return;
        setError(loadError instanceof Error ? loadError.message : 'Unable to load live demo projects.');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadProjects();
    const refreshInterval = window.setInterval(() => void loadProjects(), 5 * 60 * 1000);

    return () => {
      controller.abort();
      window.clearInterval(refreshInterval);
    };
  }, []);

  const pageCount = Math.ceil(projects.length / PROJECTS_PER_PAGE);
  const visibleProjects = useMemo(
    () => projects.slice((currentPage - 1) * PROJECTS_PER_PAGE, currentPage * PROJECTS_PER_PAGE),
    [currentPage, projects],
  );

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, Math.max(pageCount, 1)));
  }, [pageCount]);

  return (
    <section id="projects" className="py-12 border-t border-slate-800/60">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-400 font-bold text-lg">
              🚀
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Featured Projects</h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Public and private GitHub projects · refreshed every 5 minutes
              </p>
            </div>
          </div>

          <span className="text-xs font-mono text-slate-400">{projects.length} GitHub projects</span>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleProjects.map((project) => {
            const projectUrl = project.homepage || (project.visibility === 'public' ? project.html_url : null);
            const linkLabel = project.homepage
              ? 'Live demo'
              : project.visibility === 'private'
                ? 'Private repository'
                : 'GitHub repository';
            const fallbackDescription = project.homepage
              ? 'Explore this live project demo.'
              : 'View this project repository for implementation details.';

            const cardClassName = 'rounded-2xl border border-slate-800 bg-[#0d1117]/90 p-6 flex flex-col justify-between hover:border-slate-700 transition-all group shadow-xl relative overflow-hidden';
            const cardContents = (
              <>
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-pink-500/5 to-purple-600/5 rounded-full blur-2xl pointer-events-none" />

              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-slate-800/90 border border-slate-700/60">
                      <Sparkles className="w-5 h-5 text-pink-400" />
                    </div>
                    <h3 className="text-lg font-bold text-white group-hover:text-pink-400 transition-colors">
                      {project.name}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-pink-400">
                    {linkLabel} {projectUrl && <ExternalLink className="w-3.5 h-3.5" />}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-medium bg-slate-800/90 text-slate-300 border border-slate-700">
                    {project.visibility === 'private' ? 'Private' : 'Public'}
                  </span>
                  {project.enterprise_list && (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-medium bg-purple-500/10 text-purple-300 border border-purple-500/30">
                      Enterprise list
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-300 leading-relaxed mb-4">
                  {project.description || fallbackDescription}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-5">
                  {[...(project.languages || (project.language ? [project.language] : [])), ...project.topics].filter((tech): tech is string => Boolean(tech)).map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-0.5 rounded-md text-xs font-mono font-medium bg-slate-800/90 text-pink-300 border border-pink-500/20"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] font-mono text-slate-500">
                  {project.stargazers_count.toLocaleString()} GitHub stars
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 group-hover:text-pink-400 transition-colors">
                  {project.homepage
                    ? 'Open demo'
                    : project.visibility === 'private'
                      ? 'Source repository private'
                      : 'View repository'}
                  {projectUrl && <ArrowUpRight className="w-3.5 h-3.5" />}
                </span>
              </div>
              </>
            );
            return projectUrl ? (
              <a
                key={project.id}
                id={`project-demo-${project.id}`}
                href={projectUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${project.name} ${linkLabel.toLowerCase()} in a new tab`}
                className={cardClassName}
              >
                {cardContents}
              </a>
            ) : (
              <article
                key={project.id}
                id={`project-demo-${project.id}`}
                className={cardClassName}
              >
                {cardContents}
              </article>
            );
          })}
        </div>
        {isLoading && <p className="py-8 text-center text-sm text-slate-400">Loading GitHub projects…</p>}
        {!isLoading && projects.length === 0 && !error && (
          <p className="py-8 text-center text-sm text-slate-400">No GitHub repositories are currently listed.</p>
        )}
        {error && <p role="alert" className="py-4 text-center text-sm text-rose-400">Projects could not be refreshed: {error}</p>}
        {pageCount > 1 && (
          <nav aria-label="Project pages" className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={currentPage === 1}
              className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-pink-500/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                aria-current={currentPage === page ? 'page' : undefined}
                aria-label={`Page ${page}`}
                className={`h-10 min-w-10 rounded-lg border px-3 text-sm transition-colors ${
                  currentPage === page
                    ? 'border-pink-500 bg-pink-500/15 text-pink-300'
                    : 'border-slate-700 text-slate-300 hover:border-pink-500/50'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}
              disabled={currentPage === pageCount}
              className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition-colors hover:border-pink-500/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
            <span className="basis-full text-center text-xs text-slate-500">
              Showing {(currentPage - 1) * PROJECTS_PER_PAGE + 1}–{Math.min(currentPage * PROJECTS_PER_PAGE, projects.length)} of {projects.length}
            </span>
          </nav>
        )}

      </div>
    </section>
  );
};
