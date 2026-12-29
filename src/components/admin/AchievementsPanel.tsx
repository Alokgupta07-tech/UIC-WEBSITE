import {winners,christmasId} from "@/content/winners";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteAchievement, listAchievements, listEventOptions, listSubmissions, saveAchievement, type AchievementInput } from "@/services/achievements";

const blank: AchievementInput = { event_id: "", rank: null, student_name: "", avatar_url: null, project_name: "", description: "", thumbnail_url: null, live_url: null, repo_url: null, published: false };
const fields = [["student_name", "Student name"], ["avatar_url", "Photo URL"], ["project_name", "Project name"], ["description", "Short description"], ["thumbnail_url", "Thumbnail URL"], ["live_url", "Live game or project URL"], ["repo_url", "GitHub URL"]] as const;
const select = "h-10 w-full rounded-md border bg-background px-3 text-sm";

export function AchievementsPanel() {
  const qc = useQueryClient();
  const [form, setForm] = useState(blank);
  const [id, setId] = useState<string>();
  const events = useQuery({ queryKey: ["event-options"], queryFn: listEventOptions });
  const list = useQuery({ queryKey: ["achievements-admin"], queryFn: () => listAchievements(false) });
  const subs = useQuery({ queryKey: ["achievement-subs", form.event_id], queryFn: () => listSubmissions(form.event_id), enabled: !!form.event_id });
  const reset = () => { setForm(blank); setId(undefined); };
  const run = useMutation({
    mutationFn: (job: () => Promise<void>) => job(),
    onSuccess: () => { toast.success("Saved"); qc.invalidateQueries({ queryKey: ["achievements-admin"] }); qc.invalidateQueries({ queryKey: ["achievements"] }); },
    onError: (e: { message: string }) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <details className="rounded-lg border p-4"><summary className="cursor-pointer font-semibold">Coding in Christmas · published results</summary><p className="my-3 text-sm">Select a game to edit its listing. Publishing replaces the original for that rank. Unpublishing the edit restores the original.</p><div className="flex flex-wrap gap-2">{winners.map(w=><Button key={w.id} variant="outline" size="sm" onClick={()=>{const row=list.data?.find(a=>a.event_id===christmasId && a.rank===w.rank && a.published);const {id:rowId,events:_events,...input}=row??w;setForm(input);setId(row?rowId:undefined)}}>#{w.rank} {(list.data?.find(a=>a.event_id===christmasId && a.rank===w.rank && a.published)??w).student_name}</Button>)}</div></details>
      <form className="grid gap-3 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run.mutate(async () => { await saveAchievement(form, id); reset(); }); }}>
        <select aria-label="Event" required className={select} value={form.event_id} onChange={(e) => setForm({ ...form, event_id: e.target.value })}>
          <option value="">Choose an event</option>
          {events.data?.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
        </select>
        <select aria-label="Fill from a contest submission" className={select} value="" onChange={(e) => {
          const s = subs.data?.find((x) => x.id === e.target.value);
          if (s) setForm({ ...form, student_name: s.profiles?.full_name ?? "", avatar_url: s.profiles?.avatar_url ?? null, project_name: s.project_name, description: s.project_description, live_url: s.live_url, repo_url: s.repo_url });
        }}>
          <option value="">Fill from a contest submission ({subs.data?.length ?? 0})</option>
          {subs.data?.map((s) => <option key={s.id} value={s.id}>{s.profiles?.full_name} – {s.project_name}</option>)}
        </select>
        {fields.map(([key, label]) => (
          <Input key={key} aria-label={label} placeholder={label} required={key === "student_name" || key === "project_name"}
            type={key.endsWith("url") ? "url" : "text"} value={form[key] ?? ""}
            onChange={(e) => setForm({ ...form, [key]: e.target.value || (key.endsWith("url") ? null : "") })} />
        ))}
        <select aria-label="Rank" className={select} value={form.rank ?? ""} onChange={(e) => setForm({ ...form, rank: Number(e.target.value) || null })}>
          <option value="">No rank (project showcase only)</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Rank {n}</option>)}
        </select>
        <div className="flex gap-2 md:col-span-2">
          <Button type="submit" disabled={run.isPending}>{id ? "Save changes" : "Save draft"}</Button>
          {id && <Button type="button" variant="ghost" onClick={reset}>Cancel</Button>}
        </div>
      </form>
      {list.isError && <p role="alert">Could not load entries. Apply the achievements migration first.</p>}
      <ul className="divide-y rounded-lg border">
        {list.data?.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-2 p-3">
            <span className="flex-1">{a.rank ? `#${a.rank} ` : ""}{a.student_name}: {a.project_name} ({a.events?.title}, {a.published ? "published" : "draft"})</span>
            {a.live_url && <a className="text-sm underline" href={a.live_url} target="_blank" rel="noopener noreferrer">Test link</a>}
            <Button size="sm" variant="outline" onClick={() => { const { id: rowId, events: _e, ...rest } = a; setId(rowId); setForm(rest); }}>Edit</Button>
            <Button size="sm" onClick={() => window.confirm(a.published ? "Unpublish this entry?" : "Publish this entry to the public site?") && run.mutate(() => saveAchievement({ published: !a.published }, a.id))}>{a.published ? "Unpublish" : "Publish"}</Button>
            <Button size="sm" variant="destructive" onClick={() => window.confirm("Delete this entry permanently?") && run.mutate(() => deleteAchievement(a.id))}>Delete</Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
