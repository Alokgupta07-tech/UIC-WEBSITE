import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/contexts/SettingsContext";

export function HeroSection() {
  const { settings } = useSettings();
  const members = settings?.communityMemberCount;
  return (
    <section className="border-b">
      <div className="container mx-auto px-4 py-16 md:py-28">
        <h1 className="max-w-4xl text-5xl font-extrabold leading-[1.02] tracking-tight md:text-7xl lg:text-8xl">
          Where ideas ignite, innovators rise.
        </h1>
        <div className="mt-10 grid gap-8 border-t-4 border-primary pt-8 md:grid-cols-2">
          <p className="max-w-xl text-lg text-muted-foreground">
            Unstop Igniters Club is a student community at SRM University-AP. We bring developers and innovators together through hackathons, workshops, competitions and collaborative learning.
          </p>
          <div className="md:text-right">
            <div className="flex flex-col gap-3 sm:flex-row md:justify-end">
              <Button asChild size="lg"><Link to="/events">Explore events</Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/achievements">Discover achievements</Link></Button>
            </div>
            {!!members && <p className="mt-4 text-sm text-muted-foreground">{members}+ community members</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
