import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const corsConfig = `@Configuration
public class CorsConfig {

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("https://app.example.com"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }
}

// Then, in SecurityFilterChain:
// http.cors(Customizer.withDefaults())`

const csrfForStatelessApi = `http
    .csrf(csrf -> csrf.disable())   // safe for a stateless, JWT-authenticated API
    .sessionManagement(session ->
        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
    );`

export default function CorsCsrfLesson() {
  return (
    <>
      <p>
        These two get confused constantly because they sound similar and both live in the security layer — but they
        protect against genuinely different problems, enforced by genuinely different mechanisms. Mixing them up is
        how endpoints end up either broken for legitimate clients or exposed to real attacks.
      </p>

      <h2>CORS: a browser restriction, not a server one</h2>
      <p>
        <strong>Cross-Origin Resource Sharing</strong> is enforced entirely by the <em>browser</em>. When JavaScript
        running on <code>https://app.example.com</code> tries to call an API on{" "}
        <code>https://api.example.com</code>, the browser blocks the response unless the server's response headers
        explicitly say that origin is allowed. A non-browser client — <code>curl</code>, a mobile app, another
        server — is never subject to CORS at all.
      </p>
      <CodeBlock filename="CorsConfig.java" code={corsConfig} />

      <AnalogyCard title="CORS is a doorman checking the guest list; CSRF is a signature verifying the request is really yours.">
        The doorman (CORS) only checks who's allowed in the building at all, based on where they say they're coming
        from. Once inside, a forged form (CSRF) is a different problem entirely — it's not about whether you're
        allowed in, it's about whether the specific instruction you're carrying was genuinely written by you, or
        planted by someone else while you were already logged in elsewhere.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>CORS controls which websites are allowed to call your API from the browser. CSRF protects against a malicious site tricking your browser into making a request on your behalf.</p>}
        developer={
          <p>
            CORS is configured via a <code>CorsConfigurationSource</code>, specifying allowed origins, methods, and
            headers — Spring Security's <code>.cors()</code> hooks into it. CSRF protection is relevant specifically
            to cookie-based session authentication; a stateless API authenticated via a bearer token in a header
            (like the JWT from two lessons ago) is not vulnerable to CSRF in the way a cookie-authenticated one is,
            since an attacker's page can't read or attach that header on the victim's behalf.
          </p>
        }
        interview={
          <p>
            CSRF specifically exploits the browser's automatic attachment of cookies to every request to a given
            domain, regardless of which site initiated the request — a malicious page can trigger a request to your
            API, and the browser happily attaches the victim's session cookie without the malicious page ever seeing
            it. A bearer token in an <code>Authorization</code> header isn't attached automatically by the browser
            the same way — the attacking page would have to read it via JavaScript first, which same-origin policy
            (a separate, unrelated browser protection) already prevents. This is precisely why disabling CSRF
            protection for a stateless, token-authenticated API is standard practice, not a shortcut.
          </p>
        }
      />

      <h2>CSRF: forged requests riding on an existing session</h2>
      <p>
        Cross-Site Request Forgery exploits the fact that a browser attaches cookies to a request automatically,
        based purely on the target domain — regardless of which page actually triggered the request. If you're
        logged into your bank in one tab, a malicious page in another tab can silently submit a form to your bank's
        transfer endpoint, and your browser attaches your real session cookie without asking.
      </p>

      <Callout variant="info">
        Spring Security enables CSRF protection by default for any application using cookie-based session
        authentication — for good reason. It requires a matching CSRF token, unknown to the attacking page, to be
        submitted alongside any state-changing request.
      </Callout>

      <h2>When it's genuinely safe to disable</h2>
      <p>
        For a stateless API authenticated entirely via a bearer token — no session cookie in play at all — CSRF
        protection is defending against an attack that structurally can't happen. Disabling it here isn't cutting a
        corner; it's removing a protection that has nothing left to protect.
      </p>
      <CodeBlock filename="SecurityConfig.java (excerpt)" code={csrfForStatelessApi} />

      <Callout variant="warning" title="Only disable CSRF alongside stateless, token-based auth">
        Disabling CSRF protection on an API that still authenticates via session cookies removes a real protection
        against a real attack. The two decisions — how you authenticate, and whether CSRF applies — are directly
        linked; don't make one without the other.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="allowing any origin while also allowing credentials"
        wrong={`config.setAllowedOrigins(List.of("*"));\nconfig.setAllowCredentials(true);  // browsers reject this combination anyway`}
        right={`config.setAllowedOrigins(List.of("https://app.example.com"));\nconfig.setAllowCredentials(true);`}
        explanation={
          <p>
            Browsers specifically forbid combining a wildcard origin with{" "}
            <code>Access-Control-Allow-Credentials: true</code> — it would defeat the entire purpose of an origin
            allowlist. If you need credentials (cookies, or an <code>Authorization</code> header) sent
            cross-origin, the allowed origins must be listed explicitly.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Which of these clients is CORS relevant to?"
        options={[
          { id: "a", text: "A curl command run from a terminal" },
          { id: "b", text: "A server-to-server call from another backend service" },
          { id: "c", text: "JavaScript running in a browser, calling a different origin" },
          { id: "d", text: "A native mobile app making an HTTP request" },
        ]}
        correctId="c"
        explanation="CORS is a browser-enforced restriction on cross-origin JavaScript requests specifically — it has no bearing on curl, server-to-server calls, or native app HTTP clients, none of which are browsers."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Diagnose the failure"
        hint={<p>Check whether the API's CORS configuration explicitly allows the frontend's actual origin — a missing or mismatched entry is the most common cause.</p>}
      >
        A frontend at <code>https://app.example.com</code> calls an API at{" "}
        <code>https://api.example.com</code>, and every request fails in the browser console with a CORS error, even
        though <code>curl</code> against the same endpoint works fine. What's the most likely cause?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why doesn't disabling CSRF protection make a JWT-authenticated API vulnerable to the same forged-request attack?"
        answer={
          <p>
            CSRF works specifically because browsers attach cookies automatically to any request targeting a given
            domain, regardless of which page initiated it — the attacker never needs to know or touch the victim's
            session cookie, just trigger a request and let the browser do the rest. A JWT sent via an{" "}
            <code>Authorization</code> header isn't attached automatically by the browser at all; the calling
            JavaScript has to explicitly set that header on every request. An attacker's page has no way to read the
            victim's stored token (same-origin policy blocks that) and therefore no way to attach it to a forged
            request — the entire mechanism CSRF relies on simply doesn't apply to header-based, non-cookie
            authentication.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "CORS is a browser-enforced restriction on cross-origin JavaScript requests — server-to-server calls are unaffected.",
          "CSRF exploits automatic cookie attachment to forge state-changing requests using an existing session.",
          "A stateless, bearer-token-authenticated API is structurally not vulnerable to CSRF the way cookie auth is.",
          "Never combine a wildcard CORS origin with allowCredentials — browsers reject the combination outright.",
          "Disable CSRF protection only alongside stateless token auth, never as a blanket default for a cookie-based app.",
        ]}
      />
    </>
  )
}
