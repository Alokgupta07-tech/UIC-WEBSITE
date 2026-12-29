import { google } from "../src/lib/clubOAuth.mjs";
import { gmailMessage } from "../src/lib/gmailMessage.mjs";
import { createClient } from "@supabase/supabase-js";
import { compose, manual, sender, eligible } from "../src/lib/clubMail.mjs";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const fail = (code, error) => res.status(code).json({ error });
  const key = process.env.RESEND_API_KEY;
  if (req.method === "GET") return res.json({ configured: !!key });
  if (req.method !== "POST") return fail(405, "POST required");
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return fail(401, "Sign in again.");
  let gmail = req.headers["x-club-gmail"];

  const db = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    {
      global: { headers: { Authorization: auth } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  const {
    data: { user },
  } = await db.auth.getUser(auth.slice(7));
  if (!user) return fail(401, "Sign in again.");
  const { data: roles } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .in("role", ["admin", "super_admin"]);
  if (!roles?.length) return fail(403, "Admin access required.");
  const action = req.body?.gmailAction;
  if (action) {
    if (!["status", "forget", "link"].includes(action))
      return fail(400, "Invalid action.");
    try {
      const result = await google(user, action, req.body.code);
      return result.error ? fail(400, result.error) : res.json(result);
    } catch {
      return fail(
        503,
        "Could not update Gmail. Check the server configuration.",
      );
    }
  }
  const {
    id,
    number,
    pdf,
    test,
    note = "",
    project = "",
    recipient,
    name,
    event,
    role,
  } = req.body || {};
  if (
    typeof id !== "string" ||
    typeof pdf !== "string" ||
    !pdf.startsWith("JVBERi0") ||
    pdf.length > 4100000 ||
    typeof note !== "string" ||
    note.length > 800 ||
    typeof project !== "string" ||
    project.length > 200
  )
    return fail(400, "Invalid message or PDF.");
  if (test && test !== sender && test !== user.email)
    return fail(403, "Tests can only go to the club or your signed-in email.");
  const { data: c } = await db
    .from("certificates")
    .select(
      "id,status,certificate_number,recipient_email,recipient_name,recipient_category,role,certificate_type,verification_token,events(title)",
    )
    .eq("id", id)
    .single();
  if (
    !c ||
    c.status !== "issued" ||
    c.certificate_number !== number ||
    c.recipient_email !== recipient ||
    name !== c.recipient_name ||
    event !== c.events?.title ||
    role !== c.role
  )
    return fail(409, "Certificate changed. Refresh before sending.");
  if (
    !test &&
    !eligible({
      status: c.status,
      certificateNumber: number,
      recipientEmail: recipient,
      emailStatus: "pending",
    })
  )
    return fail(
      409,
      manual(number) ? "Already emailed manually." : "Invalid recipient.",
    );
  if (!gmail && user.app_metadata?.club_gmail) {
    try {
      const result = await google(user, "refresh");
      if (!result.access) return fail(503, result.error);
      gmail = result.access;
    } catch {
      return fail(503, "Cannot renew Gmail access. Reconnect Gmail.");
    }
  }
  if (!gmail && !key) return fail(503, "Connect Gmail in Personalized email.");
  const googleHeaders = {
    Authorization: "Bearer " + gmail,
    "Content-Type": "application/json",
  };
  if (gmail) {
    try {
      const info = await fetch(
        "https://openidconnect.googleapis.com/v1/userinfo",
        { headers: googleHeaders, signal: AbortSignal.timeout(7000) },
      ).then((r) => r.json());
      if (info.email !== sender || !info.email_verified)
        return fail(403, "Reconnect the club Gmail account.");
    } catch {
      return fail(503, "Cannot check Gmail. Try again.");
    }
  }
  const mail = compose({
    name,
    event,
    role,
    category: c.recipient_category,
    type: c.certificate_type,
    number,
    token: c.verification_token,
    note,
    project,
  });
  let raw;
  if (gmail) {
    try {
      raw = gmailMessage(
        { ...mail, subject: (test ? "[Test] " : "") + mail.subject },
        test || recipient,
        number,
        pdf,
      );
    } catch {
      return fail(400, "Invalid attachment or address.");
    }
  }
  if (!test) {
    const { data, error } = await db
      .from("certificates")
      .update({ email_status: "sending", email_error: null })
      .eq("id", id)
      .eq("status", "issued")
      .eq("recipient_email", recipient)
      .or("email_status.is.null,email_status.in.(pending,failed)")
      .select("id");
    if (error || data?.length !== 1)
      return fail(
        409,
        "Could not reserve this certificate. Refresh and check its email status.",
      );
  }
  const uncertain =
    "Check Gmail Sent or the provider log before retrying. Delivery status is unknown.";
  try {
    const response = gmail
      ? await fetch(
          "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
          {
            method: "POST",
            headers: googleHeaders,
            body: JSON.stringify({ raw }),
            signal: AbortSignal.timeout(18000),
          },
        )
      : await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + key,
            "Idempotency-Key": test
              ? "test-" + crypto.randomUUID()
              : "uic-cert-" + id,
          },
          body: JSON.stringify({
            ...mail,
            subject: (test ? "[Test] " : "") + mail.subject,
            from: "Team Unstop Igniters Club <" + sender + ">",
            to: [test || recipient],
            attachments: [{ filename: number + ".pdf", content: pdf }],
          }),
          signal: AbortSignal.timeout(18000),
        });
    const result = await response.json();
    if (
      response.status >= 500 ||
      response.status === 409 ||
      response.status === 408 ||
      (response.ok && !result.id)
    )
      return fail(502, uncertain);
    const reason =
      result?.error?.details?.find?.((item) => item?.reason)?.reason ||
      result?.error?.errors?.[0]?.reason ||
      result?.error?.status;
    const hints = new Map([
      [
        "SERVICE_DISABLED",
        "Enable Gmail API in project 189617303537 and allow a few minutes for activation.",
      ],
      [
        "accessNotConfigured",
        "Check Gmail API activation in project 189617303537.",
      ],
      ["ACCESS_TOKEN_SCOPE_INSUFFICIENT", "Reconnect Gmail and allow sending."],
      ["insufficientPermissions", "Reconnect Gmail and allow sending."],
      ["domainPolicy", "Ask Workspace IT to check Gmail API restrictions."],
      ["dailyLimitExceeded", "Wait for the daily sending quota to reset."],
      ["userRateLimitExceeded", "Wait before sending again."],
    ]);
    const diagnostic =
      typeof reason === "string" && /^[A-Za-z_]{2,64}$/.test(reason)
        ? " / " + reason
        : "";
    const error = response.ok
      ? null
      : gmail
        ? "Gmail rejected the message (" +
          response.status +
          diagnostic +
          "). " +
          (hints.get(reason) ||
            "Check Gmail API access, consent and sending limits.")
        : "Resend rejected this message (" +
          response.status +
          "). Check the verified domain, API key and sending limits.";
    if (!test) {
      const update = await db
        .from("certificates")
        .update({
          email_status: error ? "failed" : "sent",
          email_sent_at: error ? null : new Date().toISOString(),
          email_error: error,
        })
        .eq("id", id)
        .eq("email_status", "sending")
        .select("id");
      if (update.error || !update.data?.length)
        return fail(
          502,
          response.ok
            ? "Provider accepted. Registry update failed. Do not resend."
            : uncertain,
        );
    }
    if (error) return fail(422, error);
    return res.json({ success: true, messageId: result.id });
  } catch {
    return fail(502, uncertain);
  }
}
