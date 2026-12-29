import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { sender } from "./clubMail.mjs";

export const ready = () =>
  !!(
    process.env.GMAIL_CLIENT_SECRET?.trim() &&
    /^[a-f0-9]{64}$/i.test(process.env.GMAIL_STORAGE_KEY || "") &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
const key = () => Buffer.from(process.env.GMAIL_STORAGE_KEY, "hex");
function seal(id, value) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(id));
  const body = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}
function open(id, encoded) {
  const b = Buffer.from(encoded, "base64url");
  const cipher = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
  cipher.setAAD(Buffer.from(id));
  cipher.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([
    cipher.update(b.subarray(28)),
    cipher.final(),
  ]).toString();
}
async function save(user, value) {
  const db = createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await db.auth.admin.updateUserById(user.id, {
    app_metadata: { club_gmail: value ? seal(user.id, value) : null },
  });
  if (error) throw Error("Storage unavailable");
}
export async function google(user, action, code) {
  const saved = user.app_metadata?.club_gmail;
  if (action === "status")
    return {
      available: ready(),
      linked: !!saved && ready(),
      configured: !!process.env.RESEND_API_KEY,
    };
  if (action === "forget") {
    await save(user, null);
    return { success: true };
  }
  if (!ready()) return { error: "Gmail server setup is incomplete." };
  if (
    action === "link" &&
    (!code || typeof code !== "string" || code.length > 4096)
  )
    return { error: "Missing Google approval." };
  const params =
    action === "link"
      ? {
          grant_type: "authorization_code",
          code,
          redirect_uri: "https://uic-website-seven.vercel.app",
        }
      : { grant_type: "refresh_token", refresh_token: open(user.id, saved) };
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    signal: AbortSignal.timeout(9000),
    body: new URLSearchParams({
      client_id:
        "189617303537-4dgjkf95d6hh13mt4h88in4u0pl7igfl.apps.googleusercontent.com",
      client_secret: process.env.GMAIL_CLIENT_SECRET.trim(),
      ...params,
    }),
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) {
    if (action === "refresh" && data.error === "invalid_grant")
      await save(user, null);
    return {
      error:
        data.error === "invalid_client"
          ? "Check the Gmail web client secret in Vercel."
          : "Google could not renew access. Connect Gmail again.",
    };
  }
  if (action === "refresh") return { access: data.access_token };
  if (
    !data.scope
      ?.split(" ")
      .includes("https://www.googleapis.com/auth/gmail.send")
  )
    return { error: "Allow Gmail sending permission." };
  const info = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: "Bearer " + data.access_token },
    signal: AbortSignal.timeout(7000),
  }).then((r) => r.json());
  if (info.email !== sender || info.email_verified !== true)
    return { error: "Choose " + sender + "." };
  if (!data.refresh_token)
    return {
      error:
        "Google did not grant offline access. Remove the club app in Google Account connections and reconnect.",
    };
  await save(user, data.refresh_token);
  return { success: true };
}
