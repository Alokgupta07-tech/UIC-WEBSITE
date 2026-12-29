import raw from "./club.json";
import { catalog, appearance, url } from "./schema";
import type { ClubEvent } from "@/types";
export const contact = "club.igniter@srmap.edu.in";
export const club = catalog.parse(raw);
export const safeUrl = (s: unknown) => url.safeParse(s).data ?? null;
export const config = (id: string) => club.events.find((e) => e.id === id);
export const artwork = (kind: string, id: string) =>
  "/images/generated/" + kind + "-" + id + ".svg";
export function localEvents(): ClubEvent[] {
  return club.events
    .filter((e) => e.status === "published")
    .map((e) => ({
      id: e.id,
      slug: e.slug,
      title: e.title,
      description: e.description,
      shortDescription: null,
      bannerImage: e.design.card || e.image || artwork("event", e.id),
      eventDate: e.start,
      endDate: e.end,
      venue: e.location,
      location: null,
      isOnline: false,
      meetingLink: null,
      maxParticipants: null,
      registrationDeadline: null,
      isPublished: true,
      isUpcoming: Date.parse(e.end || e.start) >= Date.now(),
      status: "published" as const,
      unstopRegistrationLink: e.registration,
      category: { id: e.category, name: e.category, color: null },
      createdAt: null,
      featured: e.featured,
    }))
    .sort((a, b) => Date.parse(a.eventDate) - Date.parse(b.eventDate));
}
export const theme = (id: string) => appearance(config(id)?.design);
export const accents = { blue: "#204cb5", purple: "#6732c7", teal: "#006a66" };
