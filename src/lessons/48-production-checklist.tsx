import { Link } from "react-router-dom"
import { PartyPopper } from "lucide-react"
import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const jvmMemoryFlags = `java -XX:MaxRAMPercentage=75.0 -jar order-service.jar

# Instead of a fixed -Xmx value that doesn't know about the
# container's actual memory limit, this tells the JVM to size
# its heap as a PERCENTAGE of whatever memory the container has.`

const timeoutChecklist = `# Every one of these was covered somewhere in this course —
# this lesson is about making sure they're ALL actually set.

spring.datasource.hikari.connection-timeout=30000   # Data module
resilience4j.timelimiter.instances.inventory.timeout-duration=3s  # Microservices module
server.shutdown=graceful                              # this module`

export default function ProductionChecklistLesson() {
  return (
    <>
      <p>
        Every individual lesson in this course covered one concern well. This last one is about the things that only
        show up once all of those concerns collide in a real, running production system — the last mile that no
        single tutorial chapter ever fully captures.
      </p>

      <h2>The JVM needs to know it's in a container</h2>
      <p>
        A JVM launched without explicit memory flags historically sized its default heap based on the{" "}
        <em>host</em> machine's total memory — which, inside a container with a much smaller memory limit, meant the
        JVM could happily allocate far more than the container actually allows, and get forcibly killed
        (<code>OOMKilled</code>) by the container runtime with little warning.
      </p>
      <CodeBlock language="bash" filename="startup command" code={jvmMemoryFlags} />

      <AnalogyCard title="Sizing the JVM's heap to the container is packing for the suitcase you actually have, not the one you wish you had.">
        Packing as if you have unlimited luggage space, when you're actually flying with a strict one-bag limit,
        means something gets left at the gate — chosen for you, at the worst possible moment. Telling the JVM
        exactly how much room it actually has means it packs deliberately within that real limit from the start,
        instead of being forcibly, abruptly cut off by the container runtime.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Production readiness is less about any one big thing and more about making sure every safety net covered in this course — timeouts, memory limits, graceful shutdown — is actually turned on together.</p>}
        developer={
          <p>
            Modern JVMs (Java 10+) are container-aware by default and read cgroup memory limits automatically —{" "}
            <code>MaxRAMPercentage</code> is still worth setting explicitly, though, since the JVM's own default
            percentage may not leave enough headroom for non-heap memory (thread stacks, metaspace, direct buffers)
            within a genuinely tight container limit.
          </p>
        }
        interview={
          <p>
            A production incident is very often not one single dramatic bug, but several individually-reasonable
            defaults compounding under real load: an unbounded connection pool, no request timeout on a downstream
            call, and no circuit breaker can each look completely fine in isolation and in normal testing, then
            combine under a genuine traffic spike into a full cascading outage — exactly the scenario the
            Microservices module's resilience lesson exists to prevent, but only if it's actually wired in alongside
            everything else, not left as an isolated lesson's worth of theory.
          </p>
        }
      />

      <h2>The checklist, pulling threads from across this entire course</h2>
      <p>
        None of these are new concepts — every one was covered in an earlier lesson. This is about confirming
        they're all actually configured together, not just understood individually.
      </p>
      <CodeBlock language="properties" filename="A cross-cutting sanity check" code={timeoutChecklist} />
      <ul>
        <li><strong>Connection and thread pool sizes</strong> — matched to real, measured concurrency, not guessed (Data module).</li>
        <li><strong>Explicit timeouts</strong> on every outbound call — a slow dependency should never be allowed to hang a caller indefinitely (Microservices module).</li>
        <li><strong>Circuit breakers</strong> on calls to anything that can plausibly fail or slow down (Microservices module).</li>
        <li><strong>Graceful shutdown</strong> configured, so every routine deploy doesn't drop in-flight requests (this module).</li>
        <li><strong>Actuator health checks</strong> that reflect real dependency health, not just process liveness (this module).</li>
        <li><strong>Secrets</strong> supplied at deploy time, never committed to the codebase (Fundamentals and this module).</li>
      </ul>

      <Callout variant="tip" title="None of this is theoretical — it's the rest of this course, applied together">
        If a lesson title from earlier in this course sounds unfamiliar right now, that's the actual signal for
        where to go back and review before calling a service production-ready — this checklist is a map back to the
        rest of the course, not a new set of concepts to learn from scratch.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="a JVM with no memory flags, inside a memory-limited container"
        wrong={`java -jar order-service.jar\n// heap sizing may not respect the container's actual limit`}
        right={`java -XX:MaxRAMPercentage=75.0 -jar order-service.jar\n// heap sized deliberately within the real container limit`}
        explanation={
          <p>
            Without this, a JVM under real memory pressure inside a constrained container can be killed abruptly by
            the container runtime rather than handling the pressure gracefully — a hard, unrecoverable stop instead
            of a controlled one.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why can several individually reasonable configuration defaults combine into a serious production incident?"
        options={[
          { id: "a", text: "They can't — defaults are always safe" },
          { id: "b", text: "Each might look fine in isolation and in normal testing, but compound under real, simultaneous load" },
          { id: "c", text: "Only one setting ever actually matters in production" },
          { id: "d", text: "This only happens with intentionally malicious configuration" },
        ]}
        correctId="b"
        explanation="An unbounded pool, a missing timeout, and no circuit breaker can each individually seem harmless in normal testing — it's specifically their combination under genuine concurrent load and a struggling dependency that produces a cascading failure."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Audit a service"
        hint={<p>Walk each earlier module's core lesson — connection pooling, resilience, actuator, graceful shutdown — and check whether the corresponding configuration actually exists in the service.</p>}
      >
        Pick a Spring Boot service you've worked on (real or hypothetical). Using the checklist in this lesson, which
        items would you actually need to go verify are configured, versus which you're confident already are?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why is 'production-ready' better thought of as a checklist across many concerns than a single property of the code?"
        answer={
          <p>
            Because production failures overwhelmingly come from the interaction of several individually-defensible
            decisions under real conditions a local environment or a typical test suite never reproduces — a
            connection pool sized for local development, a downstream call with no timeout, a circuit breaker that
            was never actually wired in. No single line of "correct" business logic code prevents any of these; each
            is a separate, specific configuration or architectural decision, covered in its own dedicated lesson
            across this course, that has to be deliberately made and verified. Treating "production-ready" as one
            checkbox invites exactly the blind spot this lesson is about — assuming something is handled because the
            business logic itself is well-written, when production readiness lives almost entirely in the
            surrounding configuration instead.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Modern JVMs are container-aware, but explicit memory flags (MaxRAMPercentage) still matter under tight limits.",
          "Production incidents are usually several individually-reasonable defaults compounding under real load, not one bug.",
          "Connection pools, timeouts, circuit breakers, graceful shutdown, and real health checks all need to be verified together.",
          "This checklist isn't new material — it's a map back to the rest of this course, applied all at once.",
          "\"Production-ready\" lives in configuration and architecture decisions as much as in the business logic itself.",
        ]}
      />

      <div className="not-prose mt-4 flex items-start gap-3 rounded-xl border border-success/30 bg-success/5 px-5 py-4">
        <PartyPopper className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
        <div className="space-y-1.5 text-sm">
          <p className="font-semibold text-foreground">That's the whole course.</p>
          <p className="text-muted-foreground">
            Forty-eight lessons, from "what is Spring Boot" to a production checklist that leans on almost every
            module along the way. If you want to see the full path again, or jump back into anything for a refresher,{" "}
            <Link to="/" className="font-medium text-primary underline underline-offset-4 hover:no-underline">
              head back to the course outline
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  )
}
