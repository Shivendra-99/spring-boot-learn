import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const actuatorProps = `management.endpoints.web.exposure.include=health,info,metrics
management.endpoint.health.show-details=when-authorized`

const customHealth = `@Component
public class InventoryServiceHealthIndicator implements HealthIndicator {

    private final InventoryClient inventoryClient;

    @Override
    public Health health() {
        try {
            inventoryClient.ping();
            return Health.up().build();
        } catch (Exception e) {
            return Health.down(e).withDetail("service", "inventory").build();
        }
    }
}

// Now GET /actuator/health includes an "inventoryService" entry,
// reflecting whether a real downstream dependency is actually reachable.`

const securedActuator = `.authorizeHttpRequests(auth -> auth
    .requestMatchers("/actuator/health").permitAll()      // load balancers need this, unauthenticated
    .requestMatchers("/actuator/**").hasRole("ADMIN")      // everything else — locked down
    .anyRequest().authenticated()
)`

export default function ActuatorMonitoringLesson() {
  return (
    <>
      <p>
        "Is the app actually healthy right now?" is a question every production deployment needs an automated
        answer to — a load balancer deciding whether to route traffic to an instance, an alert deciding whether to
        page someone. Spring Boot Actuator answers it, and a good deal more, almost for free.
      </p>

      <h2>One dependency, a set of operational endpoints</h2>
      <p>
        Adding <code>spring-boot-starter-actuator</code> exposes a family of endpoints under{" "}
        <code>/actuator</code> — <code>/health</code>, <code>/metrics</code>, <code>/info</code>, and several more —
        without writing any of them yourself. Only a small, safe default set is exposed publicly out of the box;
        the rest need to be explicitly enabled.
      </p>
      <CodeBlock language="properties" filename="application.properties" code={actuatorProps} />

      <AnalogyCard title="Actuator is a car's dashboard, not just a warning light bolted on afterward.">
        A warning light tells you something's wrong, eventually. A full dashboard — speed, fuel, engine
        temperature — gives continuous, structured insight into what's actually happening, before it becomes a
        crisis. Actuator's endpoints are that dashboard for a running Spring Boot application: metrics, health, and
        configuration, all visible without stopping the car to check under the hood.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Actuator adds ready-made endpoints that report whether your app is healthy and how it's performing — useful for monitoring tools and load balancers to check automatically.</p>}
        developer={
          <p>
            <code>/actuator/health</code> aggregates the status of every registered{" "}
            <code>HealthIndicator</code> — including ones auto-configured for your database, disk space, and other
            detected dependencies — into one overall status. <code>/actuator/metrics</code> exposes JVM and
            application metrics via Micrometer, Spring's metrics facade, which can export to Prometheus, Datadog, or
            other monitoring backends with a small added dependency.
          </p>
        }
        interview={
          <p>
            Actuator's health check isn't just "is the process running" — a custom{" "}
            <code>HealthIndicator</code>, like the one below, can verify that a genuinely critical downstream
            dependency is reachable, and report the application as <code>DOWN</code> if it isn't, even though the
            JVM itself is perfectly healthy. This distinction matters for load balancer configuration specifically:
            an instance that can't reach its database should stop receiving traffic even if its own process hasn't
            crashed.
          </p>
        }
      />

      <h2>Writing a custom health check</h2>
      <CodeBlock filename="InventoryServiceHealthIndicator.java" code={customHealth} />

      <h2>Locking it down</h2>
      <p>
        Several Actuator endpoints reveal real operational detail — environment variables, configuration values,
        thread dumps — genuinely useful to whoever's operating the system, and just as useful to an attacker probing
        it. This is the same URL-based authorization pattern from the Security module, applied specifically to{" "}
        <code>/actuator/**</code>.
      </p>
      <CodeBlock filename="SecurityConfig.java (excerpt)" code={securedActuator} />

      <Callout variant="warning" title="Never expose the full Actuator surface without authentication">
        <code>/actuator/env</code> alone can leak database credentials or API keys if they're present in
        configuration and the endpoint is exposed publicly. <code>/health</code> is generally safe to leave open —
        load balancers need it — but everything past that should sit behind the same authentication and
        authorization used for the rest of the application.
      </Callout>

      <h2>Endpoints you've already seen in this course</h2>
      <p>
        Two Actuator endpoints tie directly back to earlier lessons: <code>/actuator/conditions</code> shows the
        exact auto-configuration report from the Auto-Configuration lesson, queryable at runtime instead of only via
        a startup <code>--debug</code> flag. <code>/actuator/refresh</code>, from the Config Server lesson, is what
        actually triggers <code>@RefreshScope</code> beans to pick up new configuration without a restart.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="exposing every Actuator endpoint publicly, with no authentication"
        wrong={`management.endpoints.web.exposure.include=*\n// combined with no security rules on /actuator/** at all`}
        right={`management.endpoints.web.exposure.include=health,info,metrics\n// plus explicit authorization rules locking down the rest`}
        explanation={
          <p>
            The wildcard exposes everything, including endpoints that reveal configuration, environment variables,
            and internal application state — a genuine information leak if the deployment doesn't separately secure
            the <code>/actuator/**</code> path.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why might /actuator/health report DOWN even though the application's own JVM process is running fine?"
        options={[
          { id: "a", text: "It can't — health only reflects whether the process is alive" },
          { id: "b", text: "A custom HealthIndicator can report DOWN based on a critical dependency being unreachable" },
          { id: "c", text: "Health checks always report UP unless manually configured otherwise" },
          { id: "d", text: "Only database connectivity is ever checked" },
        ]}
        correctId="b"
        explanation="A custom HealthIndicator (or an auto-configured one for a detected dependency) can report DOWN based on its own logic — like a downstream service being unreachable — independent of whether the JVM process itself is healthy."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Design a health check"
        hint={<p>Try a lightweight operation against the cache (a ping or a trivial get) and return Health.down() if it throws, Health.up() otherwise.</p>}
      >
        Your app depends on a Redis cache being reachable. Sketch a <code>HealthIndicator</code> that reports the
        application unhealthy if Redis can't be reached, following the pattern from this lesson.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why does Spring Boot only expose a small default set of Actuator endpoints instead of everything, out of the box?"
        answer={
          <p>
            Several endpoints expose genuinely sensitive operational detail — environment variables that may contain
            secrets, full configuration property values, thread dumps that can reveal internal application
            structure. Defaulting to a minimal, safe set (typically just <code>health</code>) and requiring explicit
            opt-in for the rest follows the general security principle of a safe default: a team that forgets to
            configure exposure ends up with a minimal, low-risk surface rather than an accidentally wide-open one. It
            mirrors the same philosophy behind Spring Security's own default of "require auth for everything until
            configured otherwise" from the Security module — the safe outcome is what happens automatically, not
            what happens if you get an explicit configuration step right.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "spring-boot-starter-actuator exposes operational endpoints (health, metrics, info, and more) with minimal setup.",
          "Only a small, safe set is exposed by default — the rest requires explicit opt-in via management.endpoints.web.exposure.include.",
          "A custom HealthIndicator can report the app unhealthy based on real dependency checks, not just process liveness.",
          "Lock down /actuator/** with the same authorization approach used elsewhere — several endpoints leak real operational detail.",
          "/actuator/conditions and /actuator/refresh are the runtime counterparts to earlier lessons' startup-only tools.",
        ]}
      />
    </>
  )
}
