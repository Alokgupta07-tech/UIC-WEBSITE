// Return public scheduling fields only. Never follow a user-provided URL.
export default async function handler(req, res) {
  const key = req.query.key;
  if (typeof key !== "string" || !/^[a-zA-Z0-9_-]{3,64}$/.test(key))
    return res.status(400).json(null);
  try {
    const response = await fetch(
      "https://unstop.com/api/v2/public/competition/" + key,
      { redirect: "error", signal: AbortSignal.timeout(5000) },
    );
    const item = response.ok
      ? (await response.json())?.data?.competition
      : null;
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=900, stale-while-revalidate=3600",
    );
    if (item?.visibility !== "public") return res.json(null);
    const reg = item.regnRequirements;
    const rounds = (item.rounds || [])
      .filter((r) => !r.is_hidden && !r.is_inactive)
      .sort((a, b) => a.round_order - b.round_order)
      .flatMap((r) => r.details || [])
      .filter(
        (r) =>
          typeof r.title === "string" &&
          Date.parse(r.start_date) <= Date.parse(r.end_date),
      )
      .slice(0, 20)
      .map((r) => ({
        title: r.title.slice(0, 140),
        start: r.start_date,
        end: r.end_date,
      }));
    return res.json({
      rounds,
      min: reg?.min_team_size,
      max: reg?.max_team_size,
      deadline: reg?.end_regn_dt,
    });
  } catch {
    return res.json(null);
  }
}
