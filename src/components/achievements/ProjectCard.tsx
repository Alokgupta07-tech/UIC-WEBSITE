import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { Achievement } from "@/services/achievements";

const ring = ["border-t-amber-500", "border-t-slate-400", "border-t-orange-700","border-t-blue-600","border-t-purple-600"];
const safe = (u: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);

export function ProjectCard({ item }: { item: Achievement }) {
  const initials = item.student_name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const live = safe(item.live_url);
  const repo = safe(item.repo_url);
  return (
    <article className={`flex flex-col overflow-hidden rounded-2xl border border-t-4 bg-card transition-shadow hover:shadow-lg ${(item.rank && ring[item.rank - 1]) || "border-t-primary"}`}>
      {safe(item.thumbnail_url) && (
        <img src={item.thumbnail_url!} alt={`Screenshot of ${item.project_name}`} loading="lazy" className="aspect-video w-full object-cover" />
      )}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12">
            <AvatarImage src={item.avatar_url ?? undefined} alt={item.student_name} className="object-cover" />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="break-words font-semibold">{item.student_name}</p>
            <p className="truncate text-sm text-muted-foreground">{item.events?.title}</p>
          </div>
          {item.rank && <span className="text-2xl font-bold" aria-label={`Rank ${item.rank}`}>#{item.rank}</span>}
        </div>
        <h3 className="text-xl font-bold">{item.project_name}</h3>
        <p className="text-sm text-muted-foreground">{item.description}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          {live && <Button asChild><a href={live} target="_blank" rel="noopener noreferrer">Open project</a></Button>}
          {repo && <Button asChild variant="outline"><a href={repo} target="_blank" rel="noopener noreferrer">View source code</a></Button>}
        </div>
      </div>
    </article>
  );
}
