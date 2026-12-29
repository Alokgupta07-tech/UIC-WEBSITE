import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { ProjectCard } from "@/components/achievements/ProjectCard";
import { listAchievements } from "@/services/achievements";

const Achievements = () => {
  const [event, setEvent] = useState("");
  const { data = [], isLoading, isError } = useQuery({ queryKey: ["achievements"], queryFn: () => listAchievements() });
  const events = [...new Map(data.map((a) => [a.event_id, a.events?.title ?? "Event"]))];
  const shown = events.filter(([id]) => !event || id === event);
  return (
    <Layout>
      <Helmet>
        <title>Student achievements | Unstop Igniters Club</title>
        <meta name="description" content="Projects and games built by students in Unstop Igniters Club events at SRM University-AP." />
      </Helmet>
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold md:text-5xl">See what our students built</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">Open their games and projects, and meet the people who made them.</p>
        <Link to="/certified-students" className="mt-2 inline-block text-primary underline">Browse certified students</Link>
        {events.length > 1 && (
          <div className="mt-8 flex flex-wrap gap-2">
            {[["", "All events"], ...events].map(([id, title]) => (
              <Button key={id} size="sm" variant={event === id ? "default" : "outline"} aria-pressed={event === id} onClick={() => setEvent(id)}>{title}</Button>
            ))}
          </div>
        )}
        {isLoading && <p className="mt-10" role="status">Loading achievements…</p>}
        {isError && <p className="mt-10" role="alert">Achievements could not be loaded. Please refresh the page.</p>}
        {!isLoading && !isError && !data.length && <p className="mt-10 rounded-lg border border-dashed p-8 text-center">Results have not been published yet. Check back soon.</p>}
        {shown.map(([id, title]) => (
          <section key={id} className="mt-12">
            <h2 className="mb-6 text-2xl font-bold">{title}</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.filter((a) => a.event_id === id).map((a) => <ProjectCard key={a.id} item={a} />)}
            </div>
          </section>
        ))}
      </div>
    </Layout>
  );
};
export default Achievements;
