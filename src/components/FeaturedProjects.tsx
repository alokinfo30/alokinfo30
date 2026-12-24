import React, { useEffect, useState } from 'react';
import { ArrowUpRight, ExternalLink, Sparkles } from 'lucide-react';

interface GitHubRepository {
  id: number;
  name: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  topics: string[];
  stargazers_count: number;
  updated_at: string;
  fork: boolean;
  archived: boolean;
}

type LiveProject = GitHubRepository & { homepage: string };

const isWebDemo = (homepage: string | null): homepage is string => {
  if (!homepage) return false;
  try {
    const url = new URL(homepage);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

const hasLiveDemo = (repo: GitHubRepository): repo is LiveProject =>
  !repo.fork && !repo.archived && isWebDemo(repo.homepage);

export const FeaturedProjects: React.FC = () => {
  const [projects, setProjects] = useState<LiveProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const loadProjects = async () => {
      try {
        const response = await fetch(
          'https://api.github.com/users/alokinfo30/repos?per_page=100&sort=updated',
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error(`GitHub repository request failed (${response.status})`);

        const repositories: GitHubRepository[] = await response.json();
        setProjects(repositories.filter(hasLiveDemo));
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
                Public projects with live demos · refreshed from GitHub every 5 minutes
              </p>
            </div>
          </div>

          <span className="text-xs font-mono text-slate-400">{projects.length} live demos</span>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map((project) => (
            <a
              key={project.id}
              id={`project-demo-${project.id}`}
              href={project.homepage}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${project.name} live demo in a new tab`}
              className="rounded-2xl border border-slate-800 bg-[#0d1117]/90 p-6 flex flex-col justify-between hover:border-slate-700 transition-all group shadow-xl relative overflow-hidden"
            >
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
                    Live demo <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed mb-4">
                  {project.description || 'Explore this live project demo.'}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-5">
                  {[project.language, ...project.topics].filter((tech): tech is string => Boolean(tech)).map((tech) => (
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
                  Open demo <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </a>
          ))}
        </div>
        {isLoading && <p className="py-8 text-center text-sm text-slate-400">Loading live demo projects…</p>}
        {!isLoading && projects.length === 0 && !error && (
          <p className="py-8 text-center text-sm text-slate-400">No public repositories currently list a live demo.</p>
        )}
        {error && <p role="alert" className="py-4 text-center text-sm text-rose-400">Projects could not be refreshed: {error}</p>}

      </div>
    </section>
  );
};
