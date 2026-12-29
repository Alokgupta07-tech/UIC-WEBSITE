export const sender = "club.igniter@srmap.edu.in";
export const manual = (number) => /^UIC-2026-0002[3-7]$/.test(number);
export const eligible = (c) =>
  c.status === "issued" &&
  ["pending", "failed"].includes(c.emailStatus) &&
  !manual(c.certificateNumber) &&
  /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(c.recipientEmail || "");
const escape = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function compose({
  name,
  event,
  role,
  category,
  number,
  type,
  token,
  project = "",
  note = "",
}) {
  const site = "https://uic-website-seven.vercel.app";
  const rank = category === "winner" && role ? role.split(" /")[0] : "";
  const subject = [event, rank || type, project]
    .filter(Boolean)
    .join(" | ")
    .replace(/[\r\n]/g, " ")
    .slice(0, 240);
  const intro =
    category === "winner"
      ? (rank && /^[1-5](st|nd|rd|th) Place$/i.test(rank)
          ? "Congratulations on taking " + rank.toLowerCase() + " in " + event
          : "Congratulations on your award in " + event) +
        (project ? " for " + project : "") +
        "."
      : "Thank you for " +
        (category === "participant" ? "taking part in " : "contributing to ") +
        event +
        (role && category !== "participant" ? " as " + role : "") +
        ".";
  const paragraphs = [
    "Dear " + name + ",",
    intro,
    note.trim(),
    "Your " +
      type +
      " (" +
      number +
      ") is attached. You can verify it using the QR code on the PDF or the link below.",
    "If you share your certificate on LinkedIn or Instagram, we’d love to hear " +
      (project
        ? "how you built " + project
        : "what you took away from the event") +
      ". Tag us so we can celebrate with you.",
  ].filter(Boolean);
  const links = [
    [
      "Verify certificate",
      site + "/verify/certificate/" + encodeURIComponent(token),
    ],
    ["Club achievements", site + "/achievements"],
    [
      "LinkedIn · Unstop Igniters Club",
      "https://www.linkedin.com/company/unstop-igniter-s-club-srm-ap-019/",
    ],
    [
      "Instagram · @unstopignitersclub",
      "https://www.instagram.com/unstopignitersclub/",
    ],
  ];
  const signature = [
    "Warm regards,",
    "Team Unstop Igniters Club",
    "SRM University-AP",
    sender,
  ];
  const text = [
    ...paragraphs,
    links.map((l) => l.join(" — ")).join("\n"),
    signature.join("\n"),
  ].join("\n\n");
  const html =
    '<div style="max-width:620px;margin:auto;color:#252435;background:white;font:16px/1.6 Arial,sans-serif"><div style="background:#26174e;color:white;padding:20px 24px;font-size:13px;letter-spacing:1px">UNSTOP IGNITERS CLUB &nbsp; · &nbsp; SRM UNIVERSITY-AP</div><div style="padding:8px 24px 20px;border-bottom:4px solid #6746b5">' +
    paragraphs
      .map((p) => "<p>" + escape(p).replaceAll("\n", "<br>") + "</p>")
      .join("") +
    links
      .map(
        ([label, url]) =>
          '<a style="color:#5236a4" href="' + url + '">' + label + "</a><br>",
      )
      .join("") +
    "<p>" +
    signature
      .map((s, i) => (i === 1 ? "<strong>" + s + "</strong>" : s))
      .join("<br>") +
    "</p></div></div>";
  return { subject, html, text };
}
