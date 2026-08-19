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

const circuitBreakerExample = `@Service
public class InventoryClient {

    @CircuitBreaker(name = "inventory", fallbackMethod = "fallbackStock")
    @Retry(name = "inventory")
    public StockLevel getStock(String sku) {
        return restClient.get()
            .uri("/stock/{sku}", sku)
            .retrieve()
            .body(StockLevel.class);
    }

    // Signature must match: same params, plus a Throwable at the end.
    private StockLevel fallbackStock(String sku, Throwable ex) {
        return StockLevel.unknown(sku); // degrade gracefully, don't crash the caller
    }
}`

const properties = `resilience4j.circuitbreaker.instances.inventory.sliding-window-size=20
resilience4j.circuitbreaker.instances.inventory.failure-rate-threshold=50
resilience4j.circuitbreaker.instances.inventory.wait-duration-in-open-state=30s

resilience4j.retry.instances.inventory.max-attempts=3
resilience4j.retry.instances.inventory.wait-duration=500ms`

const stateSteps: FlowStep[] = [
  { id: "closed", label: "CLOSED — normal operation", detail: "Calls pass through normally. The breaker counts recent successes and failures in a sliding window.", icon: undefined, tone: "success" },
  { id: "open", label: "OPEN — failing fast", detail: "Once the failure rate crosses the threshold, the breaker trips: every call fails IMMEDIATELY, without even attempting the network call — protecting the struggling downstream service from more load.", icon: undefined, tone: "warning" },
  { id: "half-open", label: "HALF-OPEN — testing recovery", detail: "After the wait duration, a small number of trial calls are let through. If they succeed, the breaker closes again; if they fail, it reopens.", icon: undefined },
]

export default function ResilienceCircuitBreakersLesson() {
  return (
    <>
      <p>
        <code>inventory-service</code> is slow to respond. Every instance of <code>order-service</code> calling it
        piles up threads waiting on that slow response — and if enough threads back up, <code>order-service</code>{" "}
        itself becomes unresponsive too, even though its own code is working fine. One struggling service just took
        down another. This is exactly the failure mode circuit breakers exist to stop.
      </p>

      <h2>Three states, and the point of each one</h2>
      <StepFlowDiagram title="The circuit breaker pattern" steps={stateSteps} autoPlayMs={1800} />

      <AnalogyCard title="A circuit breaker is an electrical fuse, not a hopeful retry.">
        An overloaded electrical circuit doesn't keep drawing more and more current hoping it recovers — a fuse
        trips, cutting power immediately to prevent the wiring from catching fire. It only lets power flow again
        after being reset and briefly tested. A software circuit breaker does the same thing to a struggling
        dependency: stop hammering it, fail fast instead, and only cautiously test whether it's recovered.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>A circuit breaker stops calling a struggling service after too many failures, so it gets a chance to recover instead of being overwhelmed by more requests.</p>}
        developer={
          <p>
            <code>@CircuitBreaker</code> (Resilience4j's Spring integration) wraps a method call, tracking recent
            outcomes in a sliding window. Once the failure rate crosses a configured threshold, it trips to{" "}
            <code>OPEN</code> and short-circuits every call for a wait duration, routing to a fallback method
            instead — no network call is even attempted while open.
          </p>
        }
        interview={
          <p>
            The fallback method is genuinely part of the resilience design, not an afterthought — it needs to
            degrade gracefully and, critically, must not itself depend on the same struggling service, or it
            provides no actual protection. Returning a cached or default value (as shown here, an{" "}
            <code>unknown</code> stock level) is a common pattern: the caller gets <em>something</em> usable
            immediately, instead of an exception or an indefinite wait, and the rest of the request can decide how to
            handle degraded data.
          </p>
        }
      />

      <h2>Wiring it up</h2>
      <CodeBlock filename="InventoryClient.java" code={circuitBreakerExample} />
      <CodeBlock language="properties" filename="application.properties" code={properties} />

      <p>
        Notice <code>@Retry</code> is stacked alongside <code>@CircuitBreaker</code> here — Resilience4j composes
        multiple resilience patterns cleanly. A transient blip gets retried a couple of times before giving up; a
        sustained failure trips the breaker regardless of retries.
      </p>

      <Callout variant="warning" title="Timeouts and bulkheads usually matter more than the breaker itself">
        A circuit breaker only helps once it detects enough failures — it does nothing to prevent a single slow (but
        not yet failing) call from tying up a thread indefinitely in the meantime. An explicit timeout on every
        outbound call, and a bulkhead (a bounded pool of resources dedicated to calls to one specific dependency, so
        it can't exhaust resources shared with the rest of the app) are the more fundamental protections — the
        circuit breaker is what stops the pattern from repeating once a real problem is detected.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="a fallback method that depends on the same failing service"
        wrong={`private StockLevel fallbackStock(String sku, Throwable ex) {\n    return anotherInventoryServiceCall(sku); // also hits the struggling dependency!\n}`}
        right={`private StockLevel fallbackStock(String sku, Throwable ex) {\n    return StockLevel.unknown(sku); // genuinely independent of the failing call\n}`}
        explanation={
          <p>
            A fallback that itself calls the struggling dependency (even indirectly) provides no real protection —
            it can fail for exactly the same reason the original call did. A safe fallback returns a cached value, a
            sensible default, or an explicitly "degraded" result that doesn't depend on the thing that's broken.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="While a circuit breaker is OPEN, what happens when its wrapped method is called?"
        options={[
          { id: "a", text: "The real network call is attempted, but with a shorter timeout" },
          { id: "b", text: "The call fails immediately, routing to the fallback, without attempting the network call at all" },
          { id: "c", text: "The call is queued until the breaker closes" },
          { id: "d", text: "Nothing changes — OPEN has no effect on new calls" },
        ]}
        correctId="b"
        explanation="An OPEN circuit breaker short-circuits immediately — the real call (and its network round-trip) is skipped entirely, and the fallback runs instead, protecting the struggling dependency from additional load."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Design a safe fallback"
        hint={<p>Return a cached last-known price, or a clearly-marked \"price unavailable\" placeholder — never a value requiring another call to the same or a related failing service.</p>}
      >
        A <code>@CircuitBreaker</code>-wrapped <code>getPrice(sku)</code> call to a pricing service starts failing.
        What would a genuinely safe fallback method return, given what this lesson covered about fallback design?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why isn't a circuit breaker alone sufficient protection against a slow downstream dependency?"
        answer={
          <p>
            A circuit breaker reacts to a pattern of failures it's already observed — it does nothing to bound how
            long any individual call is allowed to hang before that pattern is established, or during the window
            before enough failures accumulate to trip it. A dependency that's merely slow, not yet outright failing,
            can still tie up threads indefinitely without ever triggering the breaker. An explicit timeout is what
            actually bounds a single call's worst-case duration, and a bulkhead prevents calls to one dependency from
            exhausting resources (threads, connections) that the rest of the application also needs. The breaker's
            real job is preventing repeated, wasted attempts against a dependency that's already known to be
            failing — it's one layer of a resilience strategy, not a substitute for the others.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "A circuit breaker moves through CLOSED (normal), OPEN (failing fast), and HALF-OPEN (testing recovery) states.",
          "@CircuitBreaker wraps a method, tracking a sliding window of outcomes to decide when to trip.",
          "A fallback method must not itself depend on the failing service, or it offers no real protection.",
          "@Retry and @CircuitBreaker compose — retry transient blips, trip the breaker on sustained failure.",
          "Explicit timeouts and bulkheads are more fundamental than the breaker — it stops repetition of an already-detected problem.",
        ]}
      />
    </>
  )
}
