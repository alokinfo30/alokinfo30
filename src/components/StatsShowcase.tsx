import React, { useEffect, useState } from 'react';
import { 
  BarChart3, 
  Trophy, 
  Code2, 
  Activity, 
  Sparkles, 
  Play, 
  Pause, 
  RotateCcw,
  Layers,
  Flame,
  CheckCircle2
} from 'lucide-react';
import { SnakeGame } from './SnakeGame';

interface StatsShowcaseProps {
  darkMode: boolean;
}

interface GitHubProfile {
  public_repos: number;
  followers: number;
}

interface GitHubRepository {
  stargazers_count: number;
  forks_count: number;
  language: string | null;
}

interface GitHubStats {
  publicRepos: number;
  followers: number;
  stars: number;
  forks: number;
  languages: { name: string; repositories: number }[];
  updatedAt: Date;
}

const LANGUAGE_COLORS = [
  '#3178c6',
  '#f1e05a',
  '#3572a5',
  '#e34c26',
  '#563d7c',
  '#00ADD8',
  '#4F5D95',
  '#dea584',
];

export const StatsShowcase: React.FC<StatsShowcaseProps> = ({ darkMode }) => {
  const [showSnakeGame, setShowSnakeGame] = useState(false);
  const [trophyImageLoaded, setTrophyImageLoaded] = useState(false);
  const [activityImageLoaded, setActivityImageLoaded] = useState(false);
  const [activityImageError, setActivityImageError] = useState(false);
  const [stats, setStats] = useState<GitHubStats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const loadStats = async () => {
      try {
        const [profileResponse, repositoriesResponse] = await Promise.all([
          fetch('https://api.github.com/users/alokinfo30', { signal: controller.signal }),
          fetch('https://api.github.com/users/alokinfo30/repos?per_page=100&sort=updated', { signal: controller.signal }),
        ]);

        if (!profileResponse.ok) throw new Error(`Profile request failed (${profileResponse.status})`);
        if (!repositoriesResponse.ok) throw new Error(`Repository request failed (${repositoriesResponse.status})`);

        const [profile, repositories]: [GitHubProfile, GitHubRepository[]] = await Promise.all([
          profileResponse.json(),
          repositoriesResponse.json(),
        ]);
        const languageCounts = new Map<string, number>();
        repositories.forEach(({ language }) => {
          if (language) languageCounts.set(language, (languageCounts.get(language) || 0) + 1);
        });

        setStats({
          publicRepos: profile.public_repos,
          followers: profile.followers,
          stars: repositories.reduce((total, repo) => total + repo.stargazers_count, 0),
          forks: repositories.reduce((total, repo) => total + repo.forks_count, 0),
          languages: [...languageCounts.entries()]
            .map(([name, repositories]) => ({ name, repositories }))
            .sort((a, b) => b.repositories - a.repositories),
          updatedAt: new Date(),
        });
        setStatsError(null);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        setStatsError(error instanceof Error ? error.message : 'Unable to load GitHub statistics.');
      } finally {
        if (!controller.signal.aborted) setIsLoadingStats(false);
      }
    };

    void loadStats();
    const refreshInterval = window.setInterval(() => void loadStats(), 5 * 60 * 1000);

    return () => {
      controller.abort();
      window.clearInterval(refreshInterval);
    };
  }, []);

  const statsNumber = (value: number | undefined) => (
    isLoadingStats && !stats ? '…' : value?.toLocaleString() ?? '—'
  );
  const languageRepositoryCount = stats?.languages.reduce((sum, language) => sum + language.repositories, 0) ?? 0;

  return (
    <section id="stats" className="py-12 border-t border-slate-800/60">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-400 font-bold text-lg">
              📊
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">GitHub Statistics & Activity</h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Live performance metrics, language distribution, awards & contribution cadence
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>High Impact Commits & PRs</span>
          </div>
        </div>

        {/* Stats & Languages Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          
          {/* GitHub Stats Card */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d1117]/90 p-5 flex flex-col justify-between shadow-xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-pink-400" />
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                  Overall Statistics
                </h3>
              </div>
              <span className="text-[11px] font-mono text-emerald-400">Live · @alokinfo30</span>
            </div>

            <div className="grid grid-cols-2 gap-3 py-2">
              {[
                { label: 'Public repositories', value: statsNumber(stats?.publicRepos) },
                { label: 'Total stars', value: statsNumber(stats?.stars) },
                { label: 'Followers', value: statsNumber(stats?.followers) },
                { label: 'Repository forks', value: statsNumber(stats?.forks) },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-xl border border-slate-800 bg-[#090d13] p-4">
                  <div className="text-2xl font-bold text-white">{value}</div>
                  <div className="mt-1 text-xs text-slate-400">{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Languages Breakdown Card */}
          <div className="rounded-2xl border border-slate-800 bg-[#0d1117]/90 p-5 flex flex-col justify-between shadow-xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                  Most Used Languages
                </h3>
              </div>
              <span className="text-[11px] font-mono text-purple-400">Live · primary language per repo</span>
            </div>

            <div className="space-y-3 py-2">
              {stats?.languages.slice(0, 6).map(({ name, repositories }, index) => {
                const percentage = languageRepositoryCount ? (repositories / languageRepositoryCount) * 100 : 0;

                return (
                  <div key={name}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-slate-200">{name}</span>
                      <span className="font-mono text-slate-400">{repositories} repos · {percentage.toFixed(0)}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${percentage}%`, backgroundColor: LANGUAGE_COLORS[index % LANGUAGE_COLORS.length] }}
                      />
                    </div>
                  </div>
                );
              })}
              {isLoadingStats && !stats && <p className="py-8 text-center text-sm text-slate-400">Loading live language data…</p>}
              {!isLoadingStats && stats && stats.languages.length === 0 && (
                <p className="py-8 text-center text-sm text-slate-400">No language data is available yet.</p>
              )}
            </div>
          </div>

        </div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          {statsError && (
            <span role="alert" className="text-rose-400">
              GitHub data could not be refreshed: {statsError}
            </span>
          )}
          {stats && <span>Updated {stats.updatedAt.toLocaleTimeString()}</span>}
          <span>Refreshes every 5 minutes · data from GitHub public API</span>
        </div>

        <img
          src="https://github-profile-trophy.vercel.app/?username=alokinfo30&theme=onedark&no-frame=true&no-bg=true&margin-w=4&column=7"
          alt=""
          aria-hidden="true"
          className="hidden"
          onLoad={() => setTrophyImageLoaded(true)}
        />

        {trophyImageLoaded && (
          /* Trophies Row */
          <div className="rounded-2xl border border-slate-800 bg-[#0d1117]/90 p-5 mb-8 shadow-xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-yellow-400" />
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                  GitHub Awards & Trophies
                </h3>
              </div>
              <span className="text-[11px] font-mono text-yellow-400">Live · @alokinfo30</span>
            </div>

            <div className="flex items-center justify-center py-3 overflow-x-auto">
              <img
                src="https://github-profile-trophy.vercel.app/?username=alokinfo30&theme=onedark&no-frame=true&no-bg=true&margin-w=4&column=7"
                alt="Live GitHub profile trophies for alokinfo30"
                className="w-full max-w-[900px] h-auto object-contain rounded-xl min-w-[500px]"
                loading="lazy"
              />
            </div>
          </div>
        )}

        {/* Contribution Activity Graph */}
        <img
          src="https://github-readme-activity-graph.vercel.app/graph?username=alokinfo30&bg_color=0d1117&color=ff4db8&line=a855f7&point=ffffff&area=true&hide_border=true"
          alt=""
          aria-hidden="true"
          className="hidden"
          onLoad={() => {
            setActivityImageLoaded(true);
            setActivityImageError(false);
          }}
          onError={() => {
            setActivityImageLoaded(false);
            setActivityImageError(true);
          }}
        />

        {!activityImageError && activityImageLoaded && (
          <div className="rounded-2xl border border-slate-800 bg-[#0d1117]/90 p-5 mb-8 shadow-xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-pink-400" />
                <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                  Contribution Activity Graph
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-400">Real-time Cadence</span>
            </div>

            <div className="flex items-center justify-center py-2 overflow-x-auto bg-[#090d13] rounded-xl p-3 border border-slate-800/60">
              <img
                src="https://github-readme-activity-graph.vercel.app/graph?username=alokinfo30&bg_color=0d1117&color=ff4db8&line=a855f7&point=ffffff&area=true&hide_border=true"
                alt="Alok Srivastava contribution activity graph"
                className="w-full max-w-[850px] h-auto object-contain rounded-lg min-w-[550px]"
              />
            </div>
          </div>
        )}

        {/* Contribution Snake Animation & Minigame */}
        <div className="rounded-2xl border border-slate-800 bg-[#0d1117]/90 p-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="text-lg">🐍</span>
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
                Contribution Snake Matrix
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="toggle-snake-game-btn"
                onClick={() => setShowSnakeGame(!showSnakeGame)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-pink-500/10 text-pink-400 hover:bg-pink-500/20 border border-pink-500/30 transition-colors"
              >
                {showSnakeGame ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>View Snake Stream</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Play Interactive Snake</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {showSnakeGame ? (
            <div className="py-2">
              <SnakeGame />
            </div>
          ) : (
            <div className="flex items-center justify-center py-4 bg-[#090d13] rounded-xl p-3 border border-slate-800/60 overflow-x-auto">
              <picture>
                <source
                  media="(prefers-color-scheme: dark)"
                  srcSet="https://raw.githubusercontent.com/alokinfo30/alokinfo30/output/github-snake-dark.svg?v=1"
                />
                <source
                  media="(prefers-color-scheme: light)"
                  srcSet="https://raw.githubusercontent.com/alokinfo30/alokinfo30/output/github-snake.svg?v=1"
                />
                <img
                  src={darkMode 
                    ? "https://raw.githubusercontent.com/alokinfo30/alokinfo30/output/github-snake-dark.svg?v=1" 
                    : "https://raw.githubusercontent.com/alokinfo30/alokinfo30/output/github-snake.svg?v=1"
                  }
                  alt="GitHub contribution snake animation"
                  className="w-full max-w-[850px] h-auto object-contain min-w-[500px]"
                />
              </picture>
            </div>
          )}

          <div className="mt-3 text-center text-xs text-slate-500 font-mono">
            Automated daily via GitHub Actions (.github/workflows/github-snake.yml)
          </div>
        </div>

      </div>
    </section>
  );
};
