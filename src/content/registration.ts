export function unstopKey(link?: string | null) {
  if (!link) return null;
  try {
    const url = new URL(link);
    if (
      url.protocol !== "https:" ||
      !["unstop.com", "www.unstop.com"].includes(url.hostname) ||
      url.username ||
      url.password ||
      url.port
    )
      return null;
    return (
      url.pathname.match(/^\/o\/([a-zA-Z0-9_-]{3,64})\/?$/)?.[1] ??
      url.pathname.match(/-(\d{3,})\/?$/)?.[1] ??
      null
    );
  } catch {
    return null;
  }
}
export function christmas(key: string | null) {
  return key === "ef6ScNY" || key === "1868053";
}
export const christmasRounds = [
  {
    title: "Christmas tech quiz",
    start: "2026-12-26T12:00:00+05:30",
    end: "2026-12-26T18:00:00+05:30",
    note: "A 20-minute quiz on programming, data structures, algorithms, logic and tech trivia. Top scorers advanced to the sprint.",
  },
  {
    title: "Project building sprint",
    start: "2026-12-27T08:00:00+05:30",
    end: "2026-12-27T20:00:00+05:30",
    note: "Build original code and assets after the theme announcement. Shortlisted participants received a Google Form by email for their live game link, GitHub repository and project description.",
  },
];
