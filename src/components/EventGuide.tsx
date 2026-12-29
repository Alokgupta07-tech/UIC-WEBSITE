import { ExternalLink } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { christmas, christmasRounds, unstopKey } from "@/content/registration";
import type { ClubEvent } from "@/types";
type Schedule = {
  rounds: { title: string; start: string; end: string; note?: string }[];
  min?: number;
  max?: number;
  deadline?: string;
};
const ist = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
export function EventGuide({
  event,
  link,
}: {
  event: ClubEvent;
  link?: string | null;
}) {
  const key = unstopKey(link);
  const { data } = useQuery<Schedule | null>({
    queryKey: ["unstop", key],
    enabled: !!key && !christmas(key),
    retry: false,
    staleTime: 900000,
    queryFn: async () => {
      const r = await fetch("/api/unstop?key=" + encodeURIComponent(key));
      if (!r.ok || !r.headers.get("content-type")?.includes("application/json"))
        return null;
      return r.json();
    },
  });
  if (!key) return null;
  const schedule: Schedule = christmas(key)
    ? { rounds: christmasRounds, min: 1, max: 1 }
    : (data ?? { rounds: [] });
  const deadline = schedule.deadline || event.registrationDeadline;
  return (
    <section className="my-6 rounded-2xl border bg-card p-5 sm:p-7">
      <h2 className="text-xl font-bold">
        {schedule.rounds.length ? "Competition rounds" : "Event registration"}
      </h2>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        {schedule.max > 0 && (
          <span className="rounded-full bg-accent px-3 py-1 font-medium text-accent-foreground">
            {schedule.max === 1
              ? "Individual entry"
              : schedule.min && schedule.min !== schedule.max
                ? "Teams of " + schedule.min + "–" + schedule.max
                : "Team size up to " + schedule.max}
          </span>
        )}
        {event.isOnline && (
          <span className="rounded-full bg-muted px-3 py-1">Online</span>
        )}
      </div>
      {christmas(key) && (
        <p className="mt-3">
          Open to students and tech enthusiasts across India.
        </p>
      )}
      <ol className="my-4 divide-y">
        {schedule.rounds.map((round, i) => (
          <li key={i} className="flex gap-4 py-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
              {i + 1}
            </span>
            <div>
              <h3 className="font-semibold">{round.title}</h3>
              <p className="mt-1 text-sm font-medium text-primary">
                {ist.formatRange(new Date(round.start), new Date(round.end))}{" "}
                IST
              </p>
              {round.note && (
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {round.note}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
      {deadline && Number.isFinite(Date.parse(deadline)) && (
        <p className="mb-2 text-sm text-muted-foreground">
          Registration deadline · {ist.format(new Date(deadline))} IST
        </p>
      )}
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 font-semibold text-primary hover:underline"
      >
        View the official Unstop listing <ExternalLink size={16} />
      </a>
    </section>
  );
}
