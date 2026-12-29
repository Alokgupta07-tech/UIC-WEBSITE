import Art from "@/components/Art";
import { club, theme, config, accents } from "@/content";
export function Certificates({ event }: { event?: string }) {
  return (
    <>
      {club.certificates
        .filter(
          (c) => (!event || event === c.event) && theme(c.event).certificates,
        )
        .map((c) => {
          const look = theme(c.event);
          return (
            <article
              className="credential"
              key={c.id}
              style={{ borderColor: accents[look.accent] }}
            >
              <Art
                className="object-cover"
                fallback="/images/generated/certificate.svg"
                alt=""
                src={look.template || "/images/generated/certificate.svg"}
              />
              <strong className="text-xs uppercase tracking-widest">
                Unstop Igniters Club
              </strong>
              <h2 className="font-serif text-2xl sm:text-4xl">Certificate</h2>
              <p
                className="text-xl font-semibold sm:text-3xl"
                style={{ color: accents[look.accent] }}
              >
                {c.recipient}
              </p>
              <p>{config(c.event).title}</p>
              <time>{c.date}</time>
              <a className="underline" href={c.verification}>
                Verify · {c.id}
              </a>
            </article>
          );
        })}
    </>
  );
}
