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

const envSecrets = `# Never in a config file committed to Git:
# spring.datasource.password=actualSecretValue

# Instead, set at deploy time, outside the codebase:
export DB_PASSWORD="pulled-from-a-secrets-manager"
java -jar order-service.jar
# application.properties already reads \${DB_PASSWORD} —
# same pattern from the Configuration lesson, applied at deploy time`

const gracefulShutdown = `management.endpoint.shutdown.enabled=false  # never expose this endpoint

server.shutdown=graceful
spring.lifecycle.timeout-per-shutdown-phase=30s

# On SIGTERM: stop accepting NEW requests, finish IN-FLIGHT ones
# (up to 30s), THEN actually shut down — instead of dropping
# whatever's mid-request the instant the signal arrives.`

const shutdownSteps: FlowStep[] = [
  { id: "signal", label: "1. SIGTERM received", detail: "The orchestrator (Kubernetes, a container platform) tells the instance it's about to be stopped — as part of a routine deploy, not a crash.", icon: undefined },
  { id: "stop-new", label: "2. Stop accepting new requests", detail: "The embedded server stops routing new traffic here, while requests already in progress keep running.", icon: undefined },
  { id: "drain", label: "3. In-flight requests finish", detail: "Up to the configured timeout, requests already being processed are allowed to complete normally.", icon: undefined },
  { id: "close", label: "4. Resources close cleanly", detail: "Connection pools, Kafka consumers, and other resources shut down in an orderly way.", icon: undefined },
  { id: "exit", label: "5. Process exits", detail: "The JVM exits cleanly, and the orchestrator considers the instance fully stopped.", icon: undefined, tone: "success" },
]

export default function DeployingToCloudLesson() {
  return (
    <>
      <p>
        A jar (or a container image, from the Dockerizing lesson) that runs perfectly on your laptop still needs to
        actually reach a server somewhere, configured correctly, and stop gracefully when it's time to redeploy. This
        lesson covers the last mile most tutorials skip.
      </p>

      <h2>Secrets stay outside the codebase, at deploy time</h2>
      <CodeBlock language="bash" filename="deploy step" code={envSecrets} />
      <p>
        This is the same <code>{"${...}"}</code> placeholder pattern from the Configuration lesson, applied
        specifically at the moment of deployment — the actual secret value is supplied by whatever's deploying the
        app (a CI pipeline, a container orchestrator's secrets manager), never committed anywhere in the repository.
      </p>

      <AnalogyCard title="A rolling deploy is replacing tires on a moving car, not stopping traffic entirely.">
        Stopping every car on the road to swap out one worn tire would work, but it's needlessly disruptive.
        Replacing one wheel at a time while the rest keep the car moving — some old, some new, briefly — gets the
        same result with the car never actually stopping. A rolling deploy replaces instances one at a time behind a
        load balancer, so the service as a whole never goes fully down during the update.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Deploying means getting your built app running on a real server, with real configuration, and making sure it shuts down cleanly instead of dropping requests mid-flight.</p>}
        developer={
          <p>
            <code>server.shutdown=graceful</code> tells the embedded server to stop accepting new connections on{" "}
            <code>SIGTERM</code> while letting in-flight requests finish, up to a configured timeout — rather than
            the default behavior of terminating immediately, which can cut off a request mid-response.
          </p>
        }
        interview={
          <p>
            Graceful shutdown matters specifically because a container orchestrator's normal deployment process
            sends <code>SIGTERM</code> routinely, as part of every single rolling update — this isn't a rare crash
            scenario, it's the standard, constant mechanism by which instances get replaced. Without graceful
            shutdown configured, <em>every</em> deploy has a real chance of dropping in-flight requests, not just
            unusual or unexpected shutdowns.
          </p>
        }
      />

      <h2>Shutting down without dropping requests</h2>
      <CodeBlock language="properties" filename="application.properties" code={gracefulShutdown} />
      <StepFlowDiagram title="What happens on SIGTERM" steps={shutdownSteps} autoPlayMs={1700} />

      <Callout variant="warning">
        The shutdown timeout is a real tradeoff, not a set-and-forget value: too short, and legitimately long-running
        requests get cut off anyway; too long, and deploys take longer than necessary while an instance waits to
        drain. Size it against your actual slowest realistic request duration.
      </Callout>

      <h2>A quick tour of where this jar (or image) actually runs</h2>
      <div className="not-prose overflow-x-auto rounded-lg border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted/50">
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">Target</th>
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">What you manage</th>
            </tr>
          </thead>
          <tbody className="text-muted-foreground">
            <tr>
              <td className="border-b px-3 py-2">A plain VPS</td>
              <td className="border-b px-3 py-2">Everything — the OS, the JVM install, process supervision, deploy scripting</td>
            </tr>
            <tr>
              <td className="border-b px-3 py-2">A managed container platform</td>
              <td className="border-b px-3 py-2">Just the container image — the platform handles scaling, health checks, and networking</td>
            </tr>
            <tr>
              <td className="border-b px-3 py-2">Kubernetes</td>
              <td className="border-b px-3 py-2">The container image, plus explicit deployment, scaling, and networking configuration you write</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Each step up this table trades direct control for less operational burden — a plain VPS gives full control
        over everything, at the cost of managing all of it yourself; Kubernetes gives powerful, explicit control over
        scaling and networking, at the cost of a real learning curve and configuration surface to maintain.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="no graceful shutdown configured, dropping requests on every routine deploy"
        wrong={`// default behavior: SIGTERM kills the process\n// almost immediately — mid-request or not`}
        right={`server.shutdown=graceful\nspring.lifecycle.timeout-per-shutdown-phase=30s`}
        explanation={
          <p>
            Without this, every single deploy — not just unexpected crashes — has a real chance of cutting off
            whatever requests happen to be in flight at the exact moment the old instance is terminated, since
            orchestrators send SIGTERM as routine, expected behavior during every rolling update.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why does a container orchestrator sending SIGTERM matter for a routine, healthy deployment, not just crash scenarios?"
        options={[
          { id: "a", text: "It doesn't — SIGTERM only happens during crashes" },
          { id: "b", text: "SIGTERM is the standard signal sent to every instance during a normal rolling update" },
          { id: "c", text: "SIGTERM is specific to Kubernetes and doesn't apply elsewhere" },
          { id: "d", text: "It only matters for stateful applications" },
        ]}
        correctId="b"
        explanation="SIGTERM is the routine mechanism orchestrators use to signal an instance to stop during every normal rolling deploy — meaning graceful shutdown handling affects the outcome of every single deploy, not just rare crash scenarios."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Size a shutdown timeout"
        hint={<p>The timeout needs to comfortably exceed your slowest realistic request duration, without being so long that deploys are needlessly delayed.</p>}
      >
        Your service's typical request takes under 200ms, but a specific report-generation endpoint can take up to
        20 seconds. What would you consider when setting{" "}
        <code>spring.lifecycle.timeout-per-shutdown-phase</code>?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What's the actual mechanism that makes a rolling deploy avoid downtime?"
        answer={
          <p>
            The orchestrator (or load balancer) replaces instances one at a time rather than all at once: it starts
            a new instance, waits for its health check to report healthy (tying back to the Actuator lesson's{" "}
            <code>/health</code> endpoint), begins routing traffic to it, and only then sends <code>SIGTERM</code> to
            an old instance — which, with graceful shutdown configured, drains its in-flight requests before
            actually stopping. At every point in this sequence, enough healthy instances remain running to serve
            traffic; the health check and graceful shutdown together are what make the overall service available
            continuously, even though individual instances are being replaced underneath it.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Secrets are supplied at deploy time via environment variables, never committed to the codebase.",
          "Graceful shutdown (server.shutdown=graceful) lets in-flight requests finish before an instance actually stops.",
          "SIGTERM is the routine signal sent during every normal rolling deploy, not just crash scenarios.",
          "A rolling deploy replaces instances one at a time, relying on health checks and graceful shutdown to avoid downtime.",
          "Deploy targets trade direct control for reduced operational burden — a VPS, a managed platform, or Kubernetes.",
        ]}
      />
    </>
  )
}
