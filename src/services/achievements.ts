import { winners, christmasId } from "@/content/winners";
import type { SupabaseClient } from "@supabase/supabase-js";
import { connected, supabase } from "@/integrations/supabase/client";

const db = supabase as unknown as SupabaseClient;

export interface AchievementInput {
  event_id: string;
  rank: number | null;
  student_name: string;
  avatar_url: string | null;
  project_name: string;
  description: string;
  thumbnail_url: string | null;
  live_url: string | null;
  repo_url: string | null;
  published: boolean;
}
export interface Achievement extends AchievementInput {
  id: string;
  events: { title: string } | null;
}

export async function listAchievements(publishedOnly = true): Promise<Achievement[]> {
  if (!connected) return publishedOnly ? winners : [];
  let q = db.from("achievements").select("*, events(title)").order("event_id").order("rank", { nullsFirst: false });
  if (publishedOnly) q = q.eq("published", true);
  const { data, error } = await q;
  if (error) throw error;
  const rows = data as Achievement[];
  if (!publishedOnly) return rows;
  const results = rows.filter(row=>row.event_id===christmasId);
  // Published admin entries replace the matching bundled place.
  return [...winners.filter(w=>!results.some(r=>r.rank===w.rank || r.live_url===w.live_url)), ...results]
    .sort((a,b)=>(a.rank??99)-(b.rank??99))
    .concat(rows.filter(row=>row.event_id!==christmasId));
}

export async function saveAchievement(input: Partial<AchievementInput>, id?: string) {
  const t = db.from("achievements");
  const { error } = await (id ? t.update(input).eq("id", id) : t.insert(input)).select("id").single();
  if (error) throw error;
}

export async function deleteAchievement(id: string) {
  const { error } = await db.from("achievements").delete().eq("id", id);
  if (error) throw error;
}

export async function listEventOptions() {
  if (!connected) return [];
  const { data, error } = await db.from("events").select("id, title").order("title");
  if (error) throw error;
  return data as { id: string; title: string }[];
}

export async function listSubmissions(eventId: string) {
  const { data, error } = await db
    .from("contest_submissions")
    .select("id, project_name, project_description, live_url, repo_url, profiles(full_name, avatar_url)")
    .eq("event_id", eventId)
    .eq("status", "approved");
  if (error) throw error;
  return data as unknown as {
    id: string; project_name: string; project_description: string; live_url: string; repo_url: string | null;
    profiles: { full_name: string | null; avatar_url: string | null } | null;
  }[];
}
