import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { winnerPlace, WINNER_PLACES } from "@/lib/certificateRoles";

// Namespace directory rows separately from manually created UUIDv4 profiles.
const prefix = "a7a4d500-";
async function directoryId(id: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("UIC student directory:" + id),
  );
  const hex = Array.from(new Uint8Array(bytes), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
  return (
    prefix +
    hex.slice(0, 4) +
    "-8" +
    hex.slice(4, 7) +
    "-a" +
    hex.slice(7, 10) +
    "-" +
    hex.slice(10, 22)
  );
}
type Source = {
  id: string;
  recipient_name: string;
  recipient_category: string | null;
  certificate_type: string;
  role: string | null;
  status: string;
  events: { title: string; is_published: boolean | null } | null;
};
export async function directoryRow(row: Source) {
  const name = row.recipient_name.trim();
  const event = row.events?.title.trim();
  if (
    row.status !== "issued" ||
    !row.events?.is_published ||
    !event ||
    !name ||
    !["participant", "winner"].includes(row.recipient_category ?? "")
  )
    return null;
  const winner = row.recipient_category === "winner";
  const place = winner ? winnerPlace(row.role) : undefined;
  return {
    id: await directoryId(row.id),
    name,
    event,
    achievement: row.certificate_type || "Certificate",
    position: place?.name || (winner ? "Winner" : "Participant"),
    display_order: place ? WINNER_PLACES.indexOf(place) + 1 : 100,
    is_active: true,
  };
}
async function reconcile(id?: string) {
  const desired = new Map<
    string,
    NonNullable<Awaited<ReturnType<typeof directoryRow>>>
  >();
  const page = 250;
  for (let start = 0; ; start += page) {
    let q = supabase
      .from("certificates")
      .select(
        "id,recipient_name,recipient_category,certificate_type,role,status,events(title,is_published)",
        { count: "exact" },
      )
      .in("recipient_category", ["winner", "participant"])
      .eq("status", "issued")
      .order("id");
    if (id) q = q.eq("id", id);
    const { data, error, count } = await q.range(start, start + page - 1);
    if (error || count === null || !data)
      throw error || Error("Incomplete certificate read");
    for (const row of await Promise.all(data.map(directoryRow)))
      if (row) desired.set(row.id, row);
    if (start + data.length >= count) break;
    if (data.length !== page) throw Error("Partial certificate page");
  }
  const stale: string[] = [];
  const target = id ? await directoryId(id) : null;
  for (let start = 0; ; start += page) {
    let q = supabase
      .from("certified_students")
      .select("id,name,event,achievement,position,display_order,is_active", {
        count: "exact",
      })
      .order("id");
    if (target) q = q.eq("id", target);
    const { data, error, count } = await q.range(start, start + page - 1);
    if (error || count === null || !data)
      throw error || Error("Incomplete directory read");
    for (const old of data) {
      if (!/^a7a4d500-\w{4}-8\w{3}-a/.test(old.id)) continue;
      const next = desired.get(old.id);
      if (!next) {
        if (old.is_active) stale.push(old.id);
        continue;
      }
      if (
        Object.entries(next).every(([k, v]) => old[k as keyof typeof old] === v)
      )
        desired.delete(old.id);
    }
    if (start + data.length >= count) break;
    if (data.length !== page) throw Error("Partial directory page");
  }
  while (stale.length) {
    const { error } = await supabase
      .from("certified_students")
      .update({ is_active: false })
      .in("id", stale.splice(0, 100));
    if (error) throw error;
  }
  const changes = [...desired.values()];
  while (changes.length) {
    const { error } = await supabase
      .from("certified_students")
      .upsert(changes.splice(0, 100));
    if (error) throw error;
  }
  window.dispatchEvent(new Event("uic-directory-updated"));
}
let queue = Promise.resolve();
// A directory write failure must never cause a second certificate issuance.
export function syncDirectory(id?: string) {
  queue = queue
    .then(() => reconcile(id))
    .catch(() => {
      toast.error("Achievements sync failed. Reopen Admin to retry.", {
        id: "directory-sync",
      });
    });
  return queue;
}
