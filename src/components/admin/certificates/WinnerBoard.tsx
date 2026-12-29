import { Trophy, CheckCircle2, Plus, ArrowUpRight } from "lucide-react";
import { WINNER_PLACES, winnerPlace } from "@/lib/certificateRoles";
import type { Certificate } from "@/types";

type Props = {
  eventName: string;
  certificates: Certificate[];
  selection?: string;
  onChoose: (role: string) => void;
  onView: (record: Certificate) => void;
};

export function WinnerBoard({eventName,certificates,selection,onChoose,onView}:Props){
  const places = WINNER_PLACES.map(p=>({
    ...p,
    records:certificates.filter(c=>c.status==="issued" && c.recipientCategory==="winner" && winnerPlace(c.role)?.id===p.id),
  }));
  const filled=places.filter(p=>p.records.length).length;
  return <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6" aria-label="Top five placements">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-primary/10 p-3 text-primary"><Trophy size={22}/></div>
        <div><h3 className="font-bold">Top 5 winners</h3><p className="text-sm text-muted-foreground">{eventName}</p></div>
      </div>
      <div><p className="mb-2 text-xs font-semibold">{filled} of 5 places issued</p>
        <progress aria-label="Places issued" value={filled} max={5} className="block h-1.5 w-36 accent-primary"/></div>
    </div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {places.map((place,i)=>{
        const record=place.records[0];
        const selected=selection===place.id;
        const label=place.name.split(" /")[0];
        return <button key={place.id} type="button" aria-pressed={selected}
          onClick={()=>record?onView(record):onChoose(place.id)}
          className={"min-w-0 rounded-xl border p-4 text-left transition hover:border-primary focus-visible:ring-2 "+(selected?"border-primary bg-primary/5 ring-1 ring-primary":"bg-background")}>
          <span className="flex items-center justify-between gap-2">
            <span className={"rounded-lg px-2.5 py-1 text-sm font-bold "+["bg-amber-100 text-amber-900","bg-slate-200 text-slate-800","bg-orange-100 text-orange-900","bg-indigo-100 text-indigo-900","bg-violet-100 text-violet-900"][i]}>{label}</span>
            {record?<ArrowUpRight size={16}/>:<Plus size={16}/>}
          </span>
          <span className="mt-3 block truncate text-sm font-semibold">{record?.recipientName || (selected?"Selected":"Prepare award")}</span>
          <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">{record?<><CheckCircle2 size={14} className="text-emerald-600"/> {place.records.length>1?place.records.length+" records":"View certificate"}</>:"Not issued"}</span>
        </button>
      })}
    </div>
    <p className="mt-4 text-xs text-muted-foreground">Choose a place to prepare a draft. Confirm the result against the official standings before issuing.</p>
  </section>
}
