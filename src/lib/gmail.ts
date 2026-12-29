import { sender } from "./clubMail.mjs";
let token = "";
let expiry = 0;
export function gmailHeaders(): Record<string, string> {
  return token && Date.now() < expiry ? { "X-Club-Gmail": token } : {};
}
export function disconnect() {
  token = "";
  expiry = 0;
}
export function loadGoogle() {
  return new Promise<void>((resolve, reject) => {
    if ((window as any).google?.accounts?.oauth2) return resolve();
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = () => resolve();
    script.onerror = () =>
      reject(Error("Google could not load. Reload to retry."));
    document.head.append(script);
  });
}
export function connect() {
  return new Promise<number>((resolve, reject) => {
    const client = (window as any).google.accounts.oauth2.initTokenClient({
      client_id:
        "189617303537-4dgjkf95d6hh13mt4h88in4u0pl7igfl.apps.googleusercontent.com",
      scope: "openid email https://www.googleapis.com/auth/gmail.send",
      include_granted_scopes: false,
      hint: sender,
      error_callback: () =>
        reject(Error("Allow the Google popup and try again.")),
      callback: async (r: {
        access_token: string;
        expires_in: number;
        scope: string;
      }) => {
        try {
          if (
            !r.access_token ||
            !r.scope?.includes("https://www.googleapis.com/auth/gmail.send")
          )
            throw Error("Google send permission is required.");
          const account = await fetch(
            "https://openidconnect.googleapis.com/v1/userinfo",
            { headers: { Authorization: "Bearer " + r.access_token } },
          ).then((res) => res.json());
          if (account.email !== sender || !account.email_verified)
            throw Error("Choose " + sender + " in Google.");
          token = r.access_token;
          expiry = Date.now() + (Number(r.expires_in) - 60) * 1000;
          resolve(expiry);
        } catch (e) {
          reject(e);
        }
      },
    });
    client.requestAccessToken({ prompt: "select_account" });
  });
}
export const gmailExpiry = () => (expiry > Date.now() ? expiry : 0);
