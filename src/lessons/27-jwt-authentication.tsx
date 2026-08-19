import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"
import { StepFlowDiagram, type FlowStep } from "@/components/diagram/step-flow-diagram"

const jwtShape = `eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJqYW5lQGV4YW1wbGUuY29tIiwicm9sZSI6IlVTRVIifQ.4f_9K...

// Three base64url segments, separated by dots:
// HEADER.PAYLOAD.SIGNATURE

// Decoded HEADER:  { "alg": "HS256" }
// Decoded PAYLOAD: { "sub": "jane@example.com", "role": "USER", "exp": 1735689600 }
// SIGNATURE: proves the header + payload weren't tampered with`

const issueToken = `@Service
public class TokenService {

    private final SecretKey key;

    public TokenService(@Value("\${app.jwt.secret}") String secret) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String issueToken(UserDetails user) {
        return Jwts.builder()
            .subject(user.getUsername())
            .claim("roles", user.getAuthorities())
            .issuedAt(new Date())
            .expiration(Date.from(Instant.now().plus(1, ChronoUnit.HOURS)))
            .signWith(key)
            .compact();
    }
}`

const validateFilter = `public class JwtAuthFilter extends OncePerRequestFilter {

    private final TokenService tokenService;

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {

        String header = req.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);
            if (tokenService.isValid(token)) {
                Authentication auth = tokenService.toAuthentication(token);
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }
        chain.doFilter(req, res); // always continue — let authorization rules decide
    }
}`

const requestSteps: FlowStep[] = [
  { id: "header", label: "1. Authorization header arrives", detail: "Bearer <token> is read from the incoming request — no server-side session lookup needed.", icon: undefined },
  { id: "verify", label: "2. Signature verified", detail: "The filter recomputes the signature using the server's own secret key and compares it — proving the token wasn't altered since it was issued.", icon: undefined },
  { id: "expiry", label: "3. Expiry checked", detail: "The exp claim is checked against the current time — an expired token is rejected even with a valid signature.", icon: undefined },
  { id: "context", label: "4. SecurityContext populated", detail: "A valid token results in an Authentication object being set — from here, authorization rules apply exactly as they would for any other login method.", icon: undefined, tone: "success" },
]

export default function JwtAuthenticationLesson() {
  return (
    <>
      <p>
        HTTP Basic sends credentials on every single request. A traditional session needs the server to remember who
        you are between requests. JWT threads a middle path: log in once, get a token that proves who you are, and
        never touch a server-side session again.
      </p>

      <h2>What's actually inside a token</h2>
      <p>
        A JSON Web Token is three base64url-encoded segments separated by dots — nothing more mysterious than that.
      </p>
      <CodeBlock filename="A decoded JWT" code={jwtShape} />

      <AnalogyCard title="A JWT is a sealed, signed festival wristband, not a locker key.">
        A locker key (a session ID) is meaningless on its own — the venue has to look up which locker it opens.
        A signed wristband already has your access level printed on it, and a hologram (the signature) proving it's
        genuine and unaltered. Security staff can verify it on the spot, at any gate, without radioing back to a
        central desk to check.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Log in once, get a signed token. Send that token with every request afterward — the server can verify it instantly, without remembering who's logged in.</p>}
        developer={
          <p>
            The payload's claims (subject, roles, expiry) are readable by anyone — base64 is encoding, not
            encryption — but the signature, computed with a secret key only the server knows, proves the token
            wasn't tampered with. A custom <code>OncePerRequestFilter</code>, placed in the security filter chain,
            validates the signature and expiry on every request and populates the{" "}
            <code>SecurityContext</code> accordingly.
          </p>
        }
        interview={
          <p>
            Because the token is self-contained and the server holds no session state, JWT auth scales horizontally
            without any shared session store — any instance behind a load balancer can validate any token
            independently, using only its own copy of the signing secret. The tradeoff is revocation: an issued
            token remains valid until it expires, since there's no server-side session to invalidate on demand.
            Short expiry times plus a refresh-token mechanism (a longer-lived token used only to obtain new short-lived
            access tokens) is the standard way to bound that exposure.
          </p>
        }
      />

      <h2>Issuing a token after login</h2>
      <CodeBlock filename="TokenService.java" code={issueToken} />

      <h2>Validating it on every subsequent request</h2>
      <CodeBlock filename="JwtAuthFilter.java" code={validateFilter} />
      <StepFlowDiagram title="A request carrying a Bearer token" steps={requestSteps} autoPlayMs={1600} />

      <Callout variant="tip">
        This filter always calls <code>chain.doFilter</code>, even when the token is missing or invalid — it
        deliberately doesn't reject the request itself. That's left to the authorization rules from the previous
        lesson (<code>authorizeHttpRequests</code>), which reject an unauthenticated request on their own. Keeping
        authentication and authorization as separate, composable concerns is the same separation covered back in the
        Spring Security Basics lesson.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="never checking token expiry, or issuing tokens that never expire"
        wrong={`Jwts.builder()\n    .subject(user.getUsername())\n    .signWith(key)\n    .compact();  // no .expiration() at all`}
        right={`Jwts.builder()\n    .subject(user.getUsername())\n    .expiration(Date.from(Instant.now().plus(1, ChronoUnit.HOURS)))\n    .signWith(key)\n    .compact();`}
        explanation={
          <p>
            A token with no expiry is valid forever once issued — if it's ever leaked (a logged request, a
            compromised client), there's no way to limit the damage short of rotating the server's signing key
            entirely, which invalidates every other issued token too. Short-lived tokens, refreshed regularly, bound
            that risk dramatically.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Can a client read the claims (like the username or roles) inside a JWT without knowing the server's secret key?"
        options={[
          { id: "a", text: "No — the payload is encrypted" },
          { id: "b", text: "Yes — the payload is only base64-encoded, not encrypted, though it can't be validly altered without the key" },
          { id: "c", text: "Only the server can ever decode it" },
          { id: "d", text: "It depends on the HTTP method used" },
        ]}
        correctId="b"
        explanation="A standard JWT's payload is base64url-encoded, not encrypted — anyone can decode and read it. The secret key is only needed to produce a valid signature, which is what prevents undetected tampering, not reading."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Design the refresh flow"
        hint={<p>Issue two tokens at login: a short-lived access token for API calls, and a longer-lived refresh token used only to request a new access token from a dedicated endpoint.</p>}
      >
        Your access tokens expire after 15 minutes, which is good for security but means users get logged out
        constantly. Sketch, at a high level, how a refresh token would solve this without going back to long-lived
        access tokens.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What's the fundamental tradeoff between JWT-based auth and traditional server-side sessions?"
        answer={
          <p>
            Sessions give you instant, centralized revocation — deleting a session record immediately invalidates it
            — at the cost of needing shared state (a session store) that every server instance must consult,
            complicating horizontal scaling. JWTs invert that tradeoff: they scale horizontally with zero shared
            state, since any instance can validate any token independently using only the signing key, but they
            can't be revoked before their natural expiry without extra infrastructure (a token blocklist, which
            reintroduces the shared-state problem JWTs were meant to avoid). Most production systems end up as a
            hybrid: short-lived, unrevokable JWT access tokens, paired with longer-lived refresh tokens that{" "}
            <em>can</em> be revoked, since they're checked against a database on every use.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "A JWT is three base64url segments — header, payload, signature — not encrypted, but tamper-evident.",
          "The signature, computed with a server-only secret, proves the token's contents haven't been altered.",
          "A custom filter validates the token on every request and populates the SecurityContext — no server-side session.",
          "Always set an expiration — an unexpiring token can't be revoked short of rotating the signing key entirely.",
          "Short-lived access tokens paired with a longer-lived, revocable refresh token bound the risk of a leaked token.",
        ]}
      />
    </>
  )
}
