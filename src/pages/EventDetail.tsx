import {christmasId} from "@/content/winners";
import { EventGuide } from "@/components/EventGuide";
import { unstopKey } from "@/content/registration";
import Art from "@/components/Art";
import { config as eventConfig, artwork } from "@/content";
import { Link, useParams } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Calendar,
  MapPin,
  Clock,
  ArrowLeft,
  Globe,
  ExternalLink,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getEvent } from "@/services/events";
import { Seo } from "@/components/seo/Seo";
import { Reveal } from "@/components/shared/Reveal";
import {
  useOrganizationJsonLd,
  eventJsonLd,
  breadcrumbJsonLd,
} from "@/components/seo/JsonLd";
import { SITE_URL, withSuffix } from "@/features/seo/seoConfig";
import { isPast, format } from "date-fns";
import { Helmet } from "react-helmet-async";
import ContestEvent from "./ContestEvent";

import { connected } from "@/integrations/supabase/client";
import NotFound from "./NotFound";
import { theme, club, accents } from "@/content";
import { Certificates } from "@/components/Certificates";
const EventDetail = () => {
  const { id } = useParams<{ id: string }>();

  const {
    data: event,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["event", id],
    queryFn: () => getEvent(id!),
    enabled: !!id,
  });

  const orgJsonLd = useOrganizationJsonLd();

  // Only the club website showcase uses local submission and rating tools.
  const isContestEvent =
    event?.id === "ac95b9a5-9101-4677-b4c0-3e61dabbdc53" ||
    (event?.eventType === "contest" &&
      !unstopKey(event.unstopRegistrationLink));

  if (!isLoading && event && isContestEvent) {
    return (
      <Layout>
        <ContestEvent />
      </Layout>
    );
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <div className="mx-auto max-w-4xl animate-pulse space-y-8">
            <div className="h-8 w-32 rounded bg-muted" />
            <div className="h-64 rounded-2xl bg-muted" />
            <div className="space-y-4">
              <div className="h-10 w-3/4 rounded bg-muted" />
              <div className="h-20 rounded bg-muted" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (error)
    return (
      <Layout>
        <p role="alert" className="p-16">
          Unable to load this event. Please try again later.
        </p>
      </Layout>
    );
  if (!event) return <NotFound />;
  const style = theme(event.id);
  const isEventPast = isPast(new Date(event.endDate || event.eventDate));

  const isRegistrationClosed = event.registrationDeadline
    ? Date.parse(event.registrationDeadline) < Date.now()
    : !event.isUpcoming;
  const registrationLink =
    style.link ?? event.unstopRegistrationLink ?? event.externalRegistrationUrl;

  const siteUrl = SITE_URL;
  const seoTitle = withSuffix(event.title);

  return (
    <Layout>
      <Helmet>
        <title>{seoTitle}</title>
        <meta
          name="description"
          content={
            event.shortDescription ||
            event.description ||
            `Details for ${event.title}`
          }
        />
      </Helmet>
      <Seo
        title={seoTitle}
        description={
          event.shortDescription ||
          event.description ||
          `Details for ${event.title}`
        }
        path={`/events/${event.slug || event.id}`}
        type="article"
        image={event.bannerImage || undefined}
        jsonLd={[
          orgJsonLd,
          eventJsonLd(event),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Events", path: "/events" },
            { name: event.title, path: `/events/${event.slug || event.id}` },
          ]),
        ]}
      />

      <div className="container mx-auto px-4 py-8">
        <div className="mx-auto max-w-4xl">
          {/* Back Button */}
          <Link
            to="/events"
            className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>

          {/* Event Image */}
          <Reveal>
            <div
              className={
                "relative mb-8 overflow-hidden rounded-2xl " +
                (style.layout === "compact" ? "h-44" : "h-64 md:h-80")
              }
            >
              {event.bannerImage && (
                <Art
                  fallback={
                    eventConfig(event.id)
                      ? artwork("event", event.id)
                      : "/images/generated/event.svg"
                  }
                  src={style.hero || event.bannerImage}
                  alt={event.title}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute left-4 top-4 flex gap-2">
                {event.category && (
                  <Badge
                    className="text-sm"
                    style={{
                      backgroundColor: event.category.color || undefined,
                    }}
                  >
                    {event.category.name}
                  </Badge>
                )}
                {isEventPast && <Badge variant="secondary">Past Event</Badge>}
                {event.isOnline && (
                  <Badge className="bg-secondary">Online</Badge>
                )}
              </div>
            </div>
          </Reveal>

          <div className="grid gap-8 lg:grid-cols-3">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <Reveal>
                <h1
                  style={{
                    borderLeft: "5px solid " + accents[style.accent],
                    paddingLeft: 16,
                  }}
                  className="mb-4 text-3xl font-bold md:text-4xl"
                >
                  {event.title}
                </h1>

                {event.shortDescription && (
                  <p className="mb-6 text-lg text-muted-foreground">
                    {event.shortDescription}
                  </p>
                )}

                <div className="prose prose-neutral max-w-none dark:prose-invert">
                  {event.description && (
                    <>
                      <h2 className="mb-2 text-xl font-semibold">
                        About this event
                      </h2>
                      <p>{event.description}</p>
                    </>
                  )}
                  {event.id===christmasId && <a className="my-5 block rounded-xl bg-primary px-5 py-4 font-semibold text-primary-foreground no-underline" href="/achievements">Meet the top 5 winners and play their games →</a>}
        <EventGuide event={event} link={registrationLink} />
                  <p>{style.schedule}</p>
                  {style.faq.map((f) => (
                    <details className="mt-4" key={f.question}>
                      <summary>{f.question}</summary>
                      {f.answer}
                    </details>
                  ))}
                  {club.resources
                    .filter((r) => style.resources.includes(r.id))
                    .map((r) => (
                      <a key={r.id} className="block underline" href={r.link}>
                        {r.title}
                      </a>
                    ))}
                  {style.album && (
                    <Link
                      className="underline"
                      to={"/gallery?album=" + encodeURIComponent(style.album)}
                    >
                      View gallery
                    </Link>
                  )}
                  <Certificates event={event.id} />
                </div>
              </Reveal>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              <Reveal delay={0.1}>
                <div className="rounded-2xl border bg-card p-6">
                  <h3 className="mb-4 font-semibold">Event Details</h3>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Calendar className="h-5 w-5 text-primary" aria-hidden />
                      <div>
                        <p className="font-medium">
                          {format(
                            new Date(event.eventDate),
                            "EEEE, MMMM d, yyyy",
                          )}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(event.eventDate), "h:mm a")}
                          {event.endDate &&
                            ` – ${format(new Date(event.endDate), "MMM d, h:mm a")}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      {event.isOnline ? (
                        <Globe className="h-5 w-5 text-primary" aria-hidden />
                      ) : (
                        <MapPin className="h-5 w-5 text-primary" aria-hidden />
                      )}
                      <div>
                        <p className="font-medium">
                          {event.isOnline
                            ? "Online Event"
                            : style.venue || event.venue || "Venue TBA"}
                        </p>
                        {event.location && (
                          <p className="text-sm text-muted-foreground">
                            {event.location}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>

              {/*
                Register / Registration Closed / Event Ended
                - Event already over → "Event Has Ended"
                - Deadline (or upcoming status) passed → "Registration Closed"
                - Open with a link → "Register Now"
                - Open but no link yet → "Register Now" disabled w/ tooltip
              */}
              <Reveal delay={0.15}>
                {isEventPast ? (
                  <Button size="lg" className="w-full" disabled>
                    Event Has Ended
                  </Button>
                ) : isRegistrationClosed ? (
                  <Button
                    size="lg"
                    className="w-full gap-2 bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                    disabled
                  >
                    Registration Closed
                  </Button>
                ) : registrationLink ? (
                  <Button
                    asChild
                    size="lg"
                    className="w-full gap-2 bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                  >
                    <a
                      href={registrationLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <ExternalLink className="h-5 w-5" />
                      {style.cta}
                    </a>
                  </Button>
                ) : (
                  <p>Registration details are not yet available.</p>
                )}

                {/* Mark My Attendance Button */}
                {connected && !isEventPast && (
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="w-full"
                  >
                    <Link
                      to={`/attendance?event=${event.id}`}
                      className="block mt-4"
                    >
                      Mark My Attendance
                    </Link>
                  </Button>
                )}
              </Reveal>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default EventDetail;
