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

const flowSteps: FlowStep[] = [
  { id: "redirect", label: "1. Redirect to Google", detail: "Your app sends the user to Google's login page, along with your app's registered client ID.", icon: undefined },
  { id: "consent", label: "2. User logs in and consents", detail: "The user authenticates directly with Google — your app never sees their Google password.", icon: undefined },
  { id: "code", label: "3. Google redirects back with a code", detail: "A short-lived, one-time authorization code is sent to your app's registered redirect URI.", icon: undefined },
  { id: "exchange", label: "4. Your server exchanges the code for a token", detail: "A server-to-server call trades the code (plus your app's client secret) for an access token — the code alone is useless without it.", icon: undefined },
  { id: "userinfo", label: "5. Your app fetches the user's profile", detail: "The access token is used to call Google's userinfo endpoint, returning an email and name.", icon: undefined, tone: "success" },
]

const clientConfig = `spring:
  security:
    oauth2:
      client:
        registration:
          google:
            client-id: \${GOOGLE_CLIENT_ID}
            client-secret: \${GOOGLE_CLIENT_SECRET}
            scope: profile, email`

const userMapping = `@Component
public class AppOAuth2UserService extends DefaultOAuth2UserService {

    private final UserRepository userRepository;

    @Override
    public OAuth2User loadUser(OAuth2UserRequest request) {
        OAuth2User googleUser = super.loadUser(request); // fetches Google's profile

        String email = googleUser.getAttribute("email");
        userRepository.findByEmail(email)
            .orElseGet(() -> userRepository.save(new AppUser(email)));

        return googleUser; // Spring Security uses this for the rest of the session
    }
}`

export default function Oauth2SocialLoginLesson() {
  return (
    <>
      <p>
        Building your own registration, password reset, and email verification flow is a lot of surface area for
        something users mostly want to skip entirely. OAuth2 lets someone else — Google, GitHub — do the identity
        verification, and your app just trusts the result.
      </p>

      <h2>The authorization code flow, in plain terms</h2>
      <p>
        The version used for "Sign in with Google" is the <strong>authorization code flow</strong>. The key idea:
        your app never sees the user's Google password — it only ever sees a temporary code, which it then exchanges
        for a token through a separate, server-to-server call.
      </p>
      <StepFlowDiagram title="Sign in with Google, step by step" steps={flowSteps} autoPlayMs={1700} />

      <AnalogyCard title="OAuth2 is a hotel giving your friend a temporary keycard, not your house key.">
        You (the user) don't hand your friend (your app) the master key to your identity (your Google password).
        Instead, the hotel (Google) issues a limited, temporary keycard (the token) after verifying you directly at
        the front desk. Your friend can open exactly the doors that keycard allows, and the hotel can revoke it at
        any time — without you ever having shared your actual key.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>"Sign in with Google" lets Google verify who you are, and hands your app a token proving it — your app never sees your Google password.</p>}
        developer={
          <p>
            <code>spring-boot-starter-oauth2-client</code> auto-configures the redirect, callback handling, and
            token exchange for any provider registered under{" "}
            <code>spring.security.oauth2.client.registration</code>. A custom{" "}
            <code>OAuth2UserService</code> is where you map the provider's profile data onto your own application's
            user record.
          </p>
        }
        interview={
          <p>
            The authorization code is deliberately short-lived and single-use, and exchanging it for a token requires
            the app's <code>client-secret</code> — a value that must stay server-side and never reach the browser.
            This is what prevents a stolen authorization code (leaked via browser history or a referer header, say)
            from being useful to an attacker on its own: without the secret, the code can't be exchanged for
            anything. This is also why the flow requires a registered <code>redirect-uri</code> per client — Google
            will only send the code to a URL you've pre-registered, preventing it from being redirected somewhere
            else entirely.
          </p>
        }
      />

      <h2>Registering a provider</h2>
      <CodeBlock language="yaml" filename="application.yml" code={clientConfig} />
      <p>
        With this alone, Spring Boot auto-configures working login and callback endpoints — no manual redirect
        handling, no manual token exchange code to write.
      </p>

      <h2>Turning "a Google user" into "one of your users"</h2>
      <p>
        Google's profile has nothing to do with your own <code>AppUser</code> table. Somewhere, the two need to be
        connected — usually the first time a given email signs in.
      </p>
      <CodeBlock filename="AppOAuth2UserService.java" code={userMapping} />

      <Callout variant="info">
        This is the exact same pattern as <code>UserDetailsService</code> from two lessons ago, just for OAuth2
        specifically: Spring Security hands you the provider's data, and your job is translating it into your own
        domain model.
      </Callout>

      <h2>Two different uses of "OAuth2," briefly</h2>
      <p>
        Everything above is about your app acting as an <strong>OAuth2 client</strong> — logging a user in via
        someone else's identity provider. A separate, related use is acting as an{" "}
        <strong>OAuth2 resource server</strong> — protecting your own API using bearer tokens (which might
        themselves be JWTs, tying back to two lessons ago) issued by an authorization server, whether that's your
        own or a third-party identity provider. The two roles often coexist in a larger system but solve different
        problems: one is "let users log in via Google," the other is "protect my API using tokens."
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="treating the authorization code itself as if it were the access token"
        wrong={`// Using the raw "code" query parameter directly\n// to call Google's API — it's not a valid token`}
        right={`// The code must first be exchanged, server-side,\n// for an access token — a separate, authenticated call`}
        explanation={
          <p>
            The authorization code is only good for one thing: being exchanged for a real access token, and only by
            a client that also presents the correct client secret. It's not usable as a bearer token on its own —
            confusing the two is a common early misunderstanding of the flow.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why does the authorization code need to be exchanged for a token through a separate server-to-server call, instead of the browser receiving a usable token directly?"
        options={[
          { id: "a", text: "It's just an arbitrary extra step with no real purpose" },
          { id: "b", text: "It keeps the client secret off the browser, so a leaked code alone can't be used without it" },
          { id: "c", text: "Browsers can't make HTTPS requests" },
          { id: "d", text: "It makes the flow faster" },
        ]}
        correctId="b"
        explanation="The exchange step requires the app's client secret, which must never reach the browser. This means a leaked authorization code (via browser history, logs, or a referer header) is useless to an attacker without that secret."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Design the account-linking edge case"
        hint={<p>Look up an existing AppUser by email first; only create a new one if no match exists — otherwise link the Google login to the existing account.</p>}
      >
        A user already has a password-based account under <code>jane@example.com</code>. They then try "Sign in with
        Google" using the same email. What should <code>AppOAuth2UserService</code> do — create a duplicate account,
        or something else?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What's the difference between an app being an OAuth2 client versus an OAuth2 resource server?"
        answer={
          <p>
            As a <strong>client</strong>, your app is the one initiating the flow to authenticate a user through
            someone else's identity provider — this lesson's entire focus, using{" "}
            <code>spring-boot-starter-oauth2-client</code>. As a <strong>resource server</strong>, your app is on the
            receiving end: it exposes an API that expects callers to present a valid bearer token (via{" "}
            <code>spring-boot-starter-oauth2-resource-server</code>), and its job is purely to validate that token —
            checking its signature and claims — not to issue it. A single system can be both at once: a frontend
            might use your backend as an OAuth2 client to let users sign in with Google, while that same backend
            acts as a resource server validating the JWTs it later issues to its own frontend for subsequent API
            calls.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "The authorization code flow lets your app authenticate a user without ever seeing their provider password.",
          "The authorization code is short-lived and single-use — exchanging it for a token requires the app's client secret.",
          "spring-boot-starter-oauth2-client auto-configures the redirect, callback, and token exchange for a registered provider.",
          "A custom OAuth2UserService maps the provider's profile onto your own application's user record.",
          "\"OAuth2 client\" (logging users in via a provider) and \"OAuth2 resource server\" (protecting your own API) are distinct, complementary roles.",
        ]}
      />
    </>
  )
}
