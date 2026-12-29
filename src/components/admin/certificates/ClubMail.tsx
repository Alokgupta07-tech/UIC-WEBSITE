import {
  connect,
  gmailAction,
  rememberGmail,
  disconnect,
  gmailExpiry,
  loadGoogle,
  gmailHeaders,
} from "@/lib/gmail";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compose, eligible, manual, sender } from "@/lib/clubMail.mjs";
import { sendCertificateEmail } from "@/services/certificates";
import type { Certificate } from "@/types";
import type { Achievement } from "@/services/achievements";

type Props = {
  eventId: string;
  changeEvent: (id: string) => void;
  events: { id: string; title: string }[];
  certificates: Certificate[];
  results: Achievement[];
  onComplete: () => void;
};
export function ClubMail({
  eventId,
  changeEvent,
  events,
  certificates,
  results,
  onComplete,
}: Props) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [focus, setFocus] = useState("");
  const [busy, setBusy] = useState(false);
  const [winnersOnly, setWinnersOnly] = useState(false);
  const [report, setReport] = useState<string[]>([]);
  const [sent, setSent] = useState<Set<string>>(new Set());
  const stop = useRef(false);
  const config = useQuery({
    queryKey: ["club-mail-status"],
    queryFn: () => gmailAction("status"),
    gcTime: 0,
    retry: false,
  });
  const [until, setUntil] = useState(() => gmailExpiry());
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    loadGoogle()
      .then(() => setLoaded(true))
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (until) {
      const timer = setTimeout(() => {
        disconnect();
        setUntil(0);
      }, until - Date.now());
      return () => clearTimeout(timer);
    }
  }, [until]);
  const connected =
    config.data?.linked ||
    config.data?.configured ||
    !!gmailHeaders()["X-Club-Gmail"];
  const all = eventId
    ? certificates.filter(
        (c) =>
          c.eventId === eventId &&
          (!winnersOnly || c.recipientCategory === "winner"),
      )
    : [];
  const ready = all.filter(
    (c) => eligible(c) && !sent.has(c.id) && c.eventTitle,
  );
  const previews = ready.length
    ? ready
    : all.filter((c) => c.status === "issued" && c.eventTitle);
  const current = previews.find((c) => c.id === focus) || previews[0];
  const project = (c: Certificate) =>
    results.find(
      (r) =>
        r.event_id === eventId &&
        r.student_name.trim().toLowerCase() ===
          c.recipientName.trim().toLowerCase(),
    )?.project_name || "";
  const draft =
    current &&
    compose({
      name: current.recipientName,
      event: current.eventTitle,
      role: current.role,
      category: current.recipientCategory,
      number: current.certificateNumber,
      type: current.certificateType,
      token: current.verificationToken,
      project: project(current),
      note: notes[current.id] || "",
    });
  async function send(test: boolean) {
    if (busy || !current || !connected || (!test && !ready.length)) return;
    setBusy(true);
    stop.current = false;
    setReport([]);
    try {
      for (const c of test ? [current] : ready) {
        if (stop.current) break;
        try {
          await sendCertificateEmail(c, {
            testRecipientEmail: test ? sender : undefined,
            note: notes[c.id],
            project: project(c),
          });
          if (!test) setSent((prev) => new Set([...prev, c.id]));
          setReport((prev) => [
            ...prev,
            (test ? "Test to club" : c.recipientName) +
              " · accepted by provider",
          ]);
        } catch (e) {
          setReport((prev) => [
            ...prev,
            c.recipientName +
              " · " +
              (e instanceof Error ? e.message : "Sending failed") +
              " Batch paused.",
          ]);
          break;
        }
        if (!test) await new Promise((resolve) => setTimeout(resolve, 600));
      }
    } finally {
      setBusy(false);
      onComplete();
    }
  }
  return (
    <section className="rounded-2xl border p-5 bg-card space-y-4">
      <h3 className="flex items-center gap-2 font-semibold text-xl">
        <Mail className="text-primary" />
        Personalized certificate emails
      </h3>
      <p className="text-sm">
        From {sender} · One private message and signed PDF per certificate
      </p>
      <div
        className="rounded-xl bg-primary/5 p-4 text-sm space-y-2"
        role="status"
      >
        <p>
          {until
            ? "Gmail connected until " + new Date(until).toLocaleTimeString()
            : config.data?.linked
              ? "Gmail saved for your admin account. Access renews automatically."
              : config.data?.configured
                ? "Server sender configured."
                : config.data?.available
                  ? "Save Gmail once to send certificates across admin sessions."
                  : "Connect the club Google account for this session. Allow sending, then use Test to club before sending the batch."}
        </p>
        {!until && config.data?.available && (
          <Button
            type="button"
            disabled={busy || (!loaded && !config.data.linked)}
            onClick={async () => {
              setError("");
              setBusy(true);
              try {
                if (config.data?.linked) await gmailAction("forget");
                else await rememberGmail();
                await config.refetch();
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {config.data.linked
              ? "Forget saved Gmail"
              : "Save Gmail connection"}
          </Button>
        )}
        {!config.data?.linked && (
          <>
            {" "}
            <Button
              type="button"
              variant="outline"
              disabled={busy || !loaded}
              onClick={async () => {
                setError("");
                if (until) {
                  disconnect();
                  setUntil(0);
                  return;
                }
                try {
                  setUntil(await connect());
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              {until
                ? "Disconnect Gmail"
                : config.data?.available
                  ? "Use for this session"
                  : "Connect Gmail"}
            </Button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Email event"
          className="rounded-lg border bg-background p-2 max-w-full"
          disabled={busy}
          value={eventId}
          onChange={(e) => {
            changeEvent(e.target.value);
            setReport([]);
          }}
        >
          <option value="">Choose an event</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Recipients"
          className="rounded-lg border bg-background p-2"
          disabled={busy}
          value={winnersOnly ? "winners" : "all"}
          onChange={(e) => setWinnersOnly(e.target.value === "winners")}
        >
          <option value="all">All certificate recipients</option>
          <option value="winners">Winners only</option>
        </select>
      </div>
      {eventId && (
        <p className="text-sm font-semibold">
          {ready.length} ready · {all.length - ready.length} excluded ·{" "}
          {all.filter((c) => manual(c.certificateNumber)).length} already
          emailed manually
        </p>
      )}
      {current && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3 min-w-0">
            <label className="block text-sm font-medium">
              Review a recipient
              <select
                disabled={busy}
                className="mt-2 w-full rounded-lg border bg-background p-2"
                value={current.id}
                onChange={(e) => setFocus(e.target.value)}
              >
                {previews.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.recipientName} · {c.recipientEmail} ·{" "}
                    {c.certificateNumber}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Personal note for {current.recipientName} (optional)
              <textarea
                disabled={busy}
                className="mt-2 rounded-lg border bg-background p-3 w-full"
                rows={4}
                maxLength={800}
                value={notes[current.id] || ""}
                placeholder="Mention a detail you appreciated about their work."
                onChange={(e) =>
                  setNotes({ ...notes, [current.id]: e.target.value })
                }
              />
            </label>
            <p className="text-sm break-all">
              Attachment · {current.certificateNumber}.pdf
            </p>
            <p className="text-xs text-muted-foreground">
              Notes last until you leave this tab. Keep the page open until
              sending finishes. The send button includes every ready recipient
              in the selected group.
            </p>
            <div className="flex gap-2 flex-wrap">
              <Button
                variant="outline"
                disabled={busy || !connected}
                onClick={() => send(true)}
              >
                Test to club
              </Button>
              <Button
                disabled={busy || !connected || !ready.length}
                onClick={() => send(false)}
              >
                <Send size={15} className="mr-2" />
                Send {ready.length} personalized emails
              </Button>
            </div>
          </div>
          <div className="min-w-0">
            <p className="mb-2 text-sm font-semibold break-words">
              {draft.subject}
            </p>
            <iframe
              title="Personalized message preview"
              sandbox=""
              className="h-96 w-full rounded-xl border bg-white"
              srcDoc={draft.html}
            />
          </div>
        </div>
      )}
      {busy && (
        <Button variant="outline" onClick={() => (stop.current = true)}>
          Stop after current email
        </Button>
      )}
      <div aria-live="polite" className="text-sm max-h-48 overflow-auto">
        {report.map((r, i) => (
          <p key={i}>{r}</p>
        ))}
      </div>
    </section>
  );
}
