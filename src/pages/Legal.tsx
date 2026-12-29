import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/seo/Seo";
import { contact } from "@/content";
export default function Legal({ privacy = false }) {
  const title = privacy ? "Privacy Policy" : "Terms of Service";
  const sections = privacy
    ? [
        [
          "Information you share",
          "We use your contact details and messages to respond to enquiries. Email drafts are sent only when you send them in your email app. Newsletter addresses are used for club updates.",
        ],
        [
          "Accounts and records",
          "When enabled, Google provides sign-in details and Supabase stores accounts, submissions and participation records. Your browser stores your session and theme. Published photos, achievements and verification details may be publicly visible.",
        ],
        [
          "Your choices",
          "Sign out on shared devices. Contact us to unsubscribe, request a copy or correction, or ask for removal. We retain records for club administration and certificate verification. External sites apply their own privacy policies.",
        ],
      ]
    : [
        [
          "Participation",
          "Use this site for lawful learning and club activities. Follow each event’s eligibility, deadlines and conduct rules. Registration does not guarantee a place.",
        ],
        [
          "Accounts and submissions",
          "Protect your account, respect other participants and submit only work you have permission to share. We may restrict access for harassment, impersonation or misuse.",
        ],
        [
          "Events and certificates",
          "Schedules may change. Certificates reflect verified participation or results. Do not alter credentials. External opportunities are managed by their providers.",
        ],
      ];
  return (
    <Layout>
      <Seo
        title={title}
        description={sections[0][1]}
        path={privacy ? "/privacy" : "/terms"}
      />
      <article className="mx-auto max-w-2xl px-6 py-16 leading-7">
        <h1 className="text-4xl font-bold">{title}</h1>
        {sections.map(([h, p]) => (
          <section key={h}>
            <h2 className="mt-8 text-xl font-semibold">{h}</h2>
            <p>{p}</p>
          </section>
        ))}
        <a
          className="mt-8 block text-primary underline"
          href={"mailto:" + contact}
        >
          {contact}
        </a>
      </article>
    </Layout>
  );
}
