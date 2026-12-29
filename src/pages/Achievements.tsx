import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  ArrowUpRight,
  Search,
  Snowflake,
  Code2,
  Trophy,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/seo/Seo";
import { listAchievements, type Achievement } from "@/services/achievements";
import { getCertifiedStudents } from "@/services/certifiedStudents";
import { club, config, theme } from "@/content";
import { winners } from "@/content/winners";
import type { CertifiedStudent } from "@/types";
import "./achievements.css";

const key = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
type Entry = {
  name: string;
  projects: Achievement[];
  students: CertifiedStudent[];
  certs: typeof club.certificates;
};
type Group = { title: string; people: Map<string, Entry> };
const safe = (url?: string | null) => url && /^https?:\/\//i.test(url);
function groupResults(projects: Achievement[], students: CertifiedStudent[]) {
  const groups = new Map<string, Group>();
  function add(title: string, name: string) {
    const group: Group = groups.get(key(title)) ?? { title, people: new Map() };
    groups.set(key(title), group);
    const person: Entry = group.people.get(key(name)) ?? {
      name,
      projects: [],
      students: [],
      certs: [],
    };
    group.people.set(key(name), person);
    return person;
  }
  for (const p of projects)
    add(p.events?.title || p.event_id, p.student_name).projects.push(p);
  for (const s of students) add(s.event, s.name).students.push(s);
  for (const c of club.certificates)
    if (theme(c.event).certificates)
      add(config(c.event).title, c.recipient).certs.push(c);
  return [...groups.values()];
}
function Recognition({ entry, index }: { entry: Entry; index: number }) {
  const { name, projects, students, certs } = entry;
  const rank = projects[0]?.rank;
  const image = students[0]?.imageUrl || projects[0]?.avatar_url;
  return (
    <article
      className="honor"
      style={{ animationDelay: Math.min(index, 8) * 65 + "ms" }}
    >
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-sm font-bold text-primary">
          {image ? (
            <img src={image} alt="" className="size-full object-cover" />
          ) : (
            name
              .split(/\s+/)
              .slice(0, 2)
              .map((n) => n[0])
              .join("")
          )}
        </span>
        <h3 className="flex-1 font-bold text-lg">{name}</h3>
        {rank ? (
          <span className="rank" data-place={rank}>
            <Trophy size={15} />#{rank}
          </span>
        ) : (
          <Award className="text-primary" />
        )}
      </div>
      {projects.map((p) => (
        <div key={p.id} className="flex grow flex-col">
          {safe(p.thumbnail_url) && (
            <img
              className="my-3 rounded-lg"
              src={p.thumbnail_url!}
              alt={p.project_name}
            />
          )}
          <h4 className="mt-4 text-xl font-bold tracking-tight">
            {p.project_name}
          </h4>
          <p className="mt-2 mb-4 text-sm leading-relaxed text-muted-foreground">
            {p.description}
          </p>
          <div className="mt-auto flex flex-wrap gap-4 font-semibold text-primary text-sm">
            {safe(p.live_url) && (
              <a
                className="inline-flex items-center gap-1"
                href={p.live_url!}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open project <ArrowUpRight size={16} />
              </a>
            )}
            {safe(p.repo_url) && (
              <a href={p.repo_url!} target="_blank" rel="noopener noreferrer">
                Source code
              </a>
            )}
          </div>
        </div>
      ))}
      {students.map((s) => (
        <div
          className="mt-4 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-800 dark:text-emerald-200"
          key={s.id}
        >
          <strong className="flex gap-2">
            <Award size={18} />
            {s.achievement}
          </strong>
          <p>
            {[s.position, s.department, s.year].filter(Boolean).join(" · ")}
          </p>
          {safe(s.linkedInUrl) && (
            <a href={s.linkedInUrl} className="underline">
              LinkedIn
            </a>
          )}
        </div>
      ))}
      {certs.map((c) => (
        <a className="mt-3 underline" href={c.verification} key={c.id}>
          Verify {c.id} · {c.date}
        </a>
      ))}
    </article>
  );
}
export default function Achievements() {
  const projects = useQuery({
    queryKey: ["achievements"],
    queryFn: () => listAchievements(),
  });
  const students = useQuery({
    queryKey: ["certified-students"],
    queryFn: getCertifiedStudents,
    refetchInterval: 30000,
    refetchOnWindowFocus: "always",
  });
  const [search, setSearch] = useState("");
  const [event, setEvent] = useState("");
  const groups = groupResults(projects.data ?? winners, students.data ?? []);
  const shown = groups
    .filter((g) => !event || key(g.title) === event)
    .map((g) => ({
      ...g,
      rows: [...g.people.values()].filter((p) =>
        key(
          [
            g.title,
            p.name,
            ...p.projects.map((a) => a.project_name),
            ...p.students.map((s) => s.achievement + " " + (s.position ?? "")),
          ].join(" "),
        ).includes(key(search)),
      ),
    }))
    .filter((g) => g.rows.length);
  return (
    <Layout>
      <Seo
        title="Achievements"
        description="Discover winning projects and certified students by event."
        path="/achievements"
      />
      <div className="container mx-auto px-4 py-12">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
              Achievements
            </h1>
            <p className="mt-3 text-muted-foreground">
              Winning projects and certified students by event
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-3 lg:w-auto">
            <label className="flex min-w-0 flex-auto items-center gap-2 rounded-xl border bg-card px-4 py-3">
              <Search size={18} />
              <input
                type="search"
                aria-label="Search achievements"
                className="min-w-0 flex-1 bg-transparent"
                placeholder="Find a student or project"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            {groups.length > 1 && (
              <select
                className="max-w-full rounded-xl bg-card border px-3 py-2"
                aria-label="Select event"
                value={event}
                onChange={(e) => setEvent(e.target.value)}
              >
                <option value="">All events</option>
                {groups.map((g) => (
                  <option key={g.title} value={key(g.title)}>
                    {g.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
        {projects.isError && (
          <p role="alert">
            Showing saved winners. Other projects couldn’t load.
          </p>
        )}
        {students.isError && <p role="alert">Student records couldn’t load.</p>}
        <div className="event-wall">
          {shown.map(({ title, rows }, i) => {
            const winter = /christmas/i.test(title);
            const Icon = winter ? Snowflake : Code2;
            return (
              <section
                key={title}
                className="event-lane"
                style={{ animationDelay: i * 80 + "ms" }}
              >
                <header className={winter ? "event-art winter" : "event-art"}>
                  <div className="relative z-10">
                    <p className="mb-2 text-xs uppercase tracking-widest font-semibold">
                      {rows.length} {rows.length === 1 ? "student" : "students"}{" "}
                      ·{" "}
                      {
                        rows.filter((r) => r.students.length || r.certs.length)
                          .length
                      }{" "}
                      certified
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-bold">{title}</h2>
                  </div>
                  <Icon
                    aria-hidden
                    className="event-symbol"
                    strokeWidth={1.1}
                  />
                  {Array.from({ length: 18 }, (_, n) => (
                    <i
                      aria-hidden
                      key={n}
                      style={{
                        left: ((n * 37) % 100) + "%",
                        top: ((n * 53) % 100) + "%",
                        animationDelay: -n * 0.32 + "s",
                      }}
                    />
                  ))}
                </header>
                <div className="honors">
                  {rows.map((entry, j) => (
                    <Recognition key={entry.name} entry={entry} index={j} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        {!shown.length && (
          <p role="status">
            {projects.isLoading || students.isLoading
              ? "Loading results…"
              : "No matching achievements."}
          </p>
        )}
      </div>
    </Layout>
  );
}
