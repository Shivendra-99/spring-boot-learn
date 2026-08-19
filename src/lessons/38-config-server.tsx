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

const serverSetup = `@SpringBootApplication
@EnableConfigServer
public class ConfigServerApplication {
    public static void main(String[] args) {
        SpringApplication.run(ConfigServerApplication.class, args);
    }
}

// application.properties (of the config server itself)
spring.cloud.config.server.git.uri=https://github.com/example/config-repo
spring.cloud.config.server.git.default-label=main`

const clientImport = `# order-service/application.properties
spring.config.import=configserver:http://localhost:8888
spring.application.name=order-service

# Fetches order-service.properties (and application.properties,
# shared across all services) from the config repo on startup.`

const refreshScope = `@RefreshScope
@Component
public class DiscountProperties {

    @Value("\${discount.max-percentage}")
    private double maxPercentage;

    // After a POST to /actuator/refresh, this bean is
    // recreated with the LATEST value — no restart needed.
}`

const fetchSteps: FlowStep[] = [
  { id: "start", label: "1. order-service starts up", detail: "Before building its own ApplicationContext, it reads spring.config.import and knows a Config Server exists.", icon: undefined },
  { id: "request", label: "2. Requests its configuration", detail: "It calls the Config Server, identifying itself by spring.application.name — \"order-service\".", icon: undefined },
  { id: "fetch", label: "3. Config Server reads from Git", detail: "The server pulls application.properties (shared) and order-service.properties (specific) from the Git-backed repo.", icon: undefined },
  { id: "apply", label: "4. Properties are merged in", detail: "The fetched properties become part of order-service's own Environment, exactly like a local application.properties would.", icon: undefined, tone: "success" },
]

export default function ConfigServerLesson() {
  return (
    <>
      <p>
        Ten services, each with their own <code>application.properties</code>, means the same database URL or
        feature flag potentially needs updating in ten different places. A Config Server centralizes that into one
        place every service reads from at startup.
      </p>

      <h2>One server, backed by version control</h2>
      <p>
        Spring Cloud Config Server is itself just another Spring Boot application — with{" "}
        <code>@EnableConfigServer</code>, it exposes an HTTP API that other services query for their configuration,
        which it in turn reads from a Git repository (the most common backend, though not the only option).
      </p>
      <CodeBlock filename="ConfigServerApplication.java" code={serverSetup} />

      <AnalogyCard title="A Config Server is a shared recipe book, not everyone keeping their own private notes.">
        Ten kitchens each keeping their own handwritten copy of a shared recipe means updating a recipe requires
        walking to all ten kitchens with the correction. One shared recipe book that every kitchen checks before
        cooking means the update happens once, in one place, and every kitchen sees the same current version the
        next time they look.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Instead of every service keeping its own copy of shared settings, one central server holds all of them, backed by a Git repository like any other code.</p>}
        developer={
          <p>
            A client service points at the Config Server via{" "}
            <code>spring.config.import=configserver:...</code>, and identifies itself with{" "}
            <code>spring.application.name</code>. The server responds with properties from a shared{" "}
            <code>application.properties</code> file plus a service-specific{" "}
            <code>{"{service-name}"}.properties</code> file, both pulled from the backing Git repository.
          </p>
        }
        interview={
          <p>
            Because the backend is a Git repository, configuration changes get the exact same review, history, and
            rollback discipline as application code — a bad configuration change is a Git revert away from being
            undone, and every change has an author and a commit message. This is a meaningful improvement over
            configuration scattered across manually-edited files or environment variables set by hand on individual
            servers, where "who changed this and why" is often simply unknown.
          </p>
        }
      />

      <h2>Pointing a client at it</h2>
      <CodeBlock language="properties" filename="order-service/application.properties" code={clientImport} />
      <StepFlowDiagram title="order-service fetching its configuration on startup" steps={fetchSteps} autoPlayMs={1700} />

      <h2>Changing configuration without a restart</h2>
      <p>
        By default, configuration fetched from the Config Server is only read once, at startup — a bean built from{" "}
        <code>@Value</code> keeps its original value even after the underlying Git file changes, until the service
        restarts. <code>@RefreshScope</code> changes that.
      </p>
      <CodeBlock filename="DiscountProperties.java" code={refreshScope} />

      <Callout variant="tip">
        A <code>POST</code> to a running instance's <code>/actuator/refresh</code> endpoint (Actuator, covered in
        the Production module) tells it to re-fetch its configuration and recreate every{" "}
        <code>@RefreshScope</code> bean with the new values — no restart, no downtime.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="expecting a plain @Value field to pick up a config change automatically"
        wrong={`@Component  // no @RefreshScope\npublic class DiscountProperties {\n    @Value("\${discount.max-percentage}")\n    private double maxPercentage; // stuck at startup's value forever\n}`}
        right={`@RefreshScope\n@Component\npublic class DiscountProperties {\n    @Value("\${discount.max-percentage}")\n    private double maxPercentage;\n}`}
        explanation={
          <p>
            Without <code>@RefreshScope</code>, a bean holding a <code>@Value</code>-injected field is built once,
            at startup, and never rebuilt — calling <code>/actuator/refresh</code> updates the underlying{" "}
            <code>Environment</code>, but this specific bean never re-reads it.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What does order-service's spring.application.name actually determine when talking to a Config Server?"
        options={[
          { id: "a", text: "It has no effect on configuration fetching" },
          { id: "b", text: "Which service-specific properties file the Config Server looks for, in addition to the shared one" },
          { id: "c", text: "The port the service runs on" },
          { id: "d", text: "The Git branch to use" },
        ]}
        correctId="b"
        explanation="The Config Server uses spring.application.name to find a matching {service-name}.properties file in the backing repository, merging it with the shared application.properties every service receives."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Diagnose the stale value"
        hint={<p>Check whether the bean holding the @Value field is annotated @RefreshScope — without it, /actuator/refresh has nothing to recreate.</p>}
      >
        A teammate calls <code>/actuator/refresh</code> after updating a value in the config repo, but a running
        service still uses the old value. What's the most likely thing missing from the relevant bean?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What's the actual advantage of a Git-backed Config Server over just setting environment variables per service?"
        answer={
          <p>
            Environment variables set directly on a server or container have no history, no review process, and no
            single source of truth you can diff or audit — "what was this value last week" or "who changed it"
            often has no good answer. A Git-backed Config Server gets configuration changes the exact same
            engineering discipline as code: pull requests, commit history, the ability to revert a bad change
            instantly, and one canonical place to see every service's current configuration at a glance, rather than
            SSHing into individual machines or checking a container orchestrator's per-service environment settings
            one at a time.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Spring Cloud Config Server is itself a Spring Boot app, exposing config it reads from a Git-backed repository.",
          "A client points at it with spring.config.import and identifies itself via spring.application.name.",
          "Configuration is fetched at startup and merged into the service's own Environment, same as a local file.",
          "@RefreshScope lets a bean pick up updated configuration via /actuator/refresh, without a restart.",
          "A Git-backed config repo gets the same review, history, and rollback discipline as application code.",
        ]}
      />
    </>
  )
}
