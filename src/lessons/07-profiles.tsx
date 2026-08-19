import { Laptop, TestTube2, Rocket, FileCog } from "lucide-react"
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

const devProps = `# application-dev.properties
spring.datasource.url=jdbc:h2:mem:devdb
logging.level.com.example.shop=DEBUG`

const prodProps = `# application-prod.properties
spring.datasource.url=jdbc:postgresql://prod-db:5432/shop
logging.level.com.example.shop=WARN`

const profileBean = `@Service
@Profile("dev")
public class FakePaymentClient implements PaymentClient {
    public void charge(BigDecimal amount) {
        System.out.println("Pretending to charge $" + amount);
    }
}

@Service
@Profile("prod")
public class StripePaymentClient implements PaymentClient {
    public void charge(BigDecimal amount) {
        // real API call to Stripe
    }
}`

const activationSteps: FlowStep[] = [
  { id: "set", label: "1. Set the active profile", detail: "SPRING_PROFILES_ACTIVE=prod as an environment variable, usually set by your deploy pipeline.", icon: FileCog },
  { id: "load-base", label: "2. Load application.properties", detail: "The base file is always loaded first, regardless of which profile is active.", icon: Laptop },
  { id: "load-profile", label: "3. Load application-prod.properties", detail: "Because prod is active, its file loads next and overrides any matching keys from the base file.", icon: Rocket },
  { id: "filter-beans", label: "4. Filter @Profile beans", detail: "Any bean marked @Profile(\"dev\") is skipped entirely; only @Profile(\"prod\") (and unprofiled) beans are registered.", icon: TestTube2, tone: "success" },
]

export default function ProfilesLesson() {
  return (
    <>
      <p>
        Your laptop shouldn't talk to the production database. Your CI pipeline shouldn't need real API keys. And
        your production app shouldn't spam debug logs. <strong>Profiles</strong> let one codebase behave correctly in
        all three situations, without an if/else in sight.
      </p>

      <h2>What a profile actually changes</h2>
      <p>
        A profile is a named label — commonly <code>dev</code>, <code>test</code>, and <code>prod</code>, though the
        names are entirely up to you. Activating one does two things: it loads an extra{" "}
        <code>application-{"{profile}"}.properties</code> file on top of the base one, and it filters which{" "}
        <code>@Profile</code>-annotated beans get registered.
      </p>

      <AnalogyCard title="Profiles are outfits for the same person, not different people.">
        The application is the same person underneath — same code, same logic. A profile is just what it's wearing
        for the occasion: casual clothes and an in-memory database for a day at the (dev) desk, a formal suit and a
        real Postgres connection for the (prod) boardroom. Swap the outfit; the person hasn't changed.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Profiles let the same app run with different settings depending on where it's deployed — your laptop, a test server, or production.</p>}
        developer={
          <p>
            An active profile (or profiles — more than one can be active at once) causes Spring Boot to additionally
            load <code>application-{"{profile}"}.properties</code>, overriding matching keys from the base file, and
            restricts <code>@Profile</code>-annotated beans to only those matching an active profile.
          </p>
        }
        interview={
          <p>
            The active profile is resolved from the <code>spring.profiles.active</code> property, which itself
            follows the normal property-source precedence — most commonly set as the{" "}
            <code>SPRING_PROFILES_ACTIVE</code> environment variable in a deployment pipeline, rather than hardcoded
            anywhere in the repository. Multiple profiles can be active simultaneously, comma-separated, and their
            property files are merged in the order listed.
          </p>
        }
      />

      <h2>Different config per environment</h2>
      <CodeBlock language="properties" filename="application-dev.properties" code={devProps} />
      <CodeBlock language="properties" filename="application-prod.properties" code={prodProps} />

      <h2>Different beans per environment</h2>
      <p>
        <code>@Profile</code> can also gate an entire bean — useful for swapping a real external integration for a
        harmless fake during local development.
      </p>
      <CodeBlock filename="PaymentClient implementations" code={profileBean} />

      <Callout variant="tip">
        This is the same <code>PaymentClient</code> interface from the Inversion of Control lesson — profiles are
        just another way the container decides <em>which</em> implementation to hand over, on top of{" "}
        <code>@Qualifier</code> and <code>@Primary</code>.
      </Callout>

      <h2>How the active profile is chosen</h2>
      <StepFlowDiagram title="Startup with SPRING_PROFILES_ACTIVE=prod" steps={activationSteps} autoPlayMs={1600} />

      <Callout variant="info">
        Nothing in the codebase itself says "this is production." The profile is chosen entirely from outside — an
        environment variable set by whatever's deploying the app — which is exactly what keeps environment-specific
        detail out of version control.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="letting the base file quietly point at production"
        wrong={`# application.properties (base, no profile suffix)\nspring.datasource.url=jdbc:postgresql://prod-db:5432/shop`}
        right={`# application.properties — safe local defaults only\nspring.datasource.url=jdbc:h2:mem:devdb\n\n# application-prod.properties — real values, profile-gated\nspring.datasource.url=jdbc:postgresql://prod-db:5432/shop`}
        explanation={
          <p>
            The base file loads unconditionally, with no profile active at all. If it contains production values
            "just in case," every developer's laptop connects straight to production the moment they forget to set{" "}
            <code>SPRING_PROFILES_ACTIVE=dev</code>.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="If application.properties sets logging.level=WARN, and application-dev.properties (with dev active) sets logging.level=DEBUG, which one takes effect?"
        options={[
          { id: "a", text: "WARN, because the base file always wins" },
          { id: "b", text: "DEBUG, because the active profile's file overrides the base file" },
          { id: "c", text: "Neither — Spring throws a conflict error" },
          { id: "d", text: "It alternates between requests" },
        ]}
        correctId="b"
        explanation="A profile-specific file is layered on top of the base file and overrides matching keys — so with dev active, DEBUG wins."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Design the profile split"
        hint={<p>The fake sender needs @Profile("dev"); the real one needs @Profile("prod"). Both still implement the same interface.</p>}
      >
        You have an <code>EmailSender</code> interface. In dev, you want emails printed to the console instead of
        actually sent. In prod, you want real emails sent via SMTP. Sketch how you'd structure the two
        implementations using what you just learned.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Can more than one profile be active at the same time — and why would you want that?"
        answer={
          <p>
            Yes — <code>spring.profiles.active</code> accepts a comma-separated list, and every matching{" "}
            <code>application-{"{profile}"}.properties</code> file is loaded, merged in the order the profiles are
            listed. A common real use is layering a broad environment profile with a narrower feature toggle — for
            example <code>prod,feature-x-enabled</code> — so you don't need a full cross-product of profile files for
            every combination of environment and feature flag.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "A profile is a named label that loads an extra properties file and filters @Profile-annotated beans.",
          "application-{profile}.properties layers on top of the base application.properties, overriding matching keys.",
          "SPRING_PROFILES_ACTIVE is normally set outside the codebase, by the deployment environment.",
          "@Profile on a bean restricts it to being registered only when that profile is active.",
          "Never put real production values in the base application.properties — keep it safe for accidental local use.",
        ]}
      />
    </>
  )
}
