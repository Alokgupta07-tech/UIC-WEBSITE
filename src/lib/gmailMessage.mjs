import { sender } from "./clubMail.mjs";
const wrap = (s) => s.match(/.{1,76}/g).join("\r\n");
const encoded = (s) => wrap(Buffer.from(s).toString("base64"));
export function gmailMessage(mail, to, number, pdf) {
  if (
    !/^[^\s<>;,]+@[^\s<>;,]+$/.test(to) ||
    !/^[\w-]+$/.test(number) ||
    !/^[A-Za-z0-9+/]+=*$/.test(pdf)
  )
    throw Error("Invalid fields");
  const boundary = crypto.randomUUID(),
    alt = crypto.randomUUID();
  const subject = Array.from(mail.subject)
    .join("")
    .match(/.{1,10}/gu)
    .map((x) => "=?UTF-8?B?" + Buffer.from(x).toString("base64") + "?=")
    .join("\r\n ");
  const body = [
    "From: Team Unstop Igniters Club <" + sender + ">",
    "To: " + to,
    "Subject: " + subject,
    "MIME-Version: 1.0",
    'Content-Type: multipart/mixed; boundary="' + boundary + '"',
    "",
    "--" + boundary,
    'Content-Type: multipart/alternative; boundary="' + alt + '"',
    "",
    ...["plain", "html"].flatMap((t) => [
      "--" + alt,
      "Content-Type: text/" + t + "; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      encoded(t === "plain" ? mail.text : mail.html),
    ]),
    "--" + alt + "--",
    "--" + boundary,
    "Content-Type: application/pdf",
    'Content-Disposition: attachment; filename="' + number + '.pdf"',
    "Content-Transfer-Encoding: base64",
    "",
    wrap(pdf),
    "--" + boundary + "--",
    "",
  ];
  return Buffer.from(body.join("\r\n")).toString("base64url");
}
