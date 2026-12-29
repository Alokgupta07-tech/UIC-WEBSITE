import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { useEffect, useRef } from "react";
export function HeroSection() {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (
      !el ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      navigator.hardwareConcurrency < 4
    )
      return;
    const observer = new IntersectionObserver(([entry]) =>
      el.classList.toggle("moving", entry.isIntersecting),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <section className="launch">
      <div className="container mx-auto grid items-center px-6 py-12 md:grid-cols-[1.1fr_1fr] md:py-20 xl:px-16">
        <div className="relative z-10">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.14em] text-violet-200">
            <MapPin size={16} />
            SRM University AP
          </p>
          <h1 className="my-6 text-[clamp(2.65rem,6.6vw,6.3rem)] font-bold leading-[.99] tracking-[-.065em]">
            Unstop
            <br />
            <span>Igniters Club</span>
          </h1>
          <p className="max-w-md text-base leading-relaxed text-violet-100 md:text-xl">
            Find your next hackathon, build skills in workshops and meet
            teammates across campus.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5 font-semibold">
            <Link
              className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-indigo-950 hover:bg-violet-100"
              to="/events"
            >
              <CalendarDays size={18} />
              Explore events
            </Link>
            <Link
              className="flex items-center gap-1 hover:underline"
              to="/about"
            >
              Our club <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
        <div aria-hidden ref={stage} className="orbit">
          <div>
            <img
              width="560"
              height="500"
              src="/images/generated/hero.svg"
              alt=""
            />
            <i />
            <i />
            <i />
          </div>
        </div>
      </div>
    </section>
  );
}
