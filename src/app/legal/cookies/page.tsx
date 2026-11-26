import type { Metadata } from "next";
import { LegalDoc } from "@/components/legal/legal-doc";
import { BUSINESS } from "@/config/business";

export const metadata: Metadata = { title: "Cookie policy" };

const COOKIES = [
  { name: "authjs.session-token", purpose: "Keeps you signed in", duration: "7 days" },
  { name: "authjs.csrf-token", purpose: "Protects sign-in forms from forgery", duration: "Until you close the browser" },
  { name: "authjs.callback-url", purpose: "Returns you to the page you were on after signing in", duration: "Until you close the browser" },
  { name: "authjs.state, authjs.pkce.code_verifier", purpose: "Secures the Google sign-in redirect (only if you use it)", duration: "15 minutes" },
  { name: "shaakyia_signup_tz", purpose: "Remembers your timezone across the Google sign-up redirect", duration: "10 minutes" },
];

export default function CookiesPage() {
  return (
    <LegalDoc
      title="Cookie policy"
      summary={`${BUSINESS.brand} uses only the cookies it needs to work. No advertising, analytics or tracking cookies.`}
    >
      <h2>Cookies we set</h2>
      <p>All of these are strictly necessary: without them you couldn&apos;t sign in or book safely, so they don&apos;t need your consent.</p>
      <table>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Purpose</th>
            <th scope="col">Lasts</th>
          </tr>
        </thead>
        <tbody>
          {COOKIES.map((c) => (
            <tr key={c.name}>
              <td><code className="font-mono text-[13px]">{c.name}</code></td>
              <td>{c.purpose}</td>
              <td>{c.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>On secure (HTTPS) connections some names carry a <code className="font-mono">__Secure-</code> or <code className="font-mono">__Host-</code> prefix.</p>

      <h2>Other storage</h2>
      <p>
        Your browser&apos;s local storage remembers that you dismissed the cookie notice (<code className="font-mono">shaakyia-cookie-notice</code>).
        It never leaves your device.
      </p>

      <h2>Third parties</h2>
      <p>
        If you choose Google sign-in, Google may set its own cookies on its sign-in pages under Google&apos;s policies. We don&apos;t embed any other
        third-party scripts, ads or trackers.
      </p>

      <h2>Controlling cookies</h2>
      <p>You can block or delete cookies in your browser settings. If you block these ones, you won&apos;t be able to sign in.</p>
      <p>If we ever add optional cookies (such as analytics), we&apos;ll ask for your consent first and you&apos;ll be able to refuse.</p>
    </LegalDoc>
  );
}
