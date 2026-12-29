import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { listAchievements } from "@/services/achievements";
import { ProjectCard } from "./ProjectCard";

export function FeaturedProjects() {
  const { data = [] } = useQuery({ queryKey: ["achievements"], queryFn: () => listAchievements() });
  const featured = [...data].sort((a, b) => (a.rank ?? 9) - (b.rank ?? 9)).slice(0, 5);
  if (!featured.length) return null;
  return (
    <section className="container mx-auto px-4 py-16">
      <h2 className="text-3xl font-bold">Built by UIC students</h2>
      <p className="mb-8 mt-2 text-muted-foreground">Explore projects created by our student community.</p>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {featured.map((a) => <ProjectCard key={a.id} item={a} />)}
      </div>
      <Button asChild variant="outline" className="mt-8"><Link to="/achievements">Explore all achievements</Link></Button>
    </section>
  );
}
