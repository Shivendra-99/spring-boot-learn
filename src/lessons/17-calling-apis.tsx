import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const restClientExample = `@Service
public class InventoryClient {

    private final RestClient restClient;

    public InventoryClient(RestClient.Builder builder) {
        this.restClient = builder.baseUrl("https://inventory.internal").build();
    }

    public StockLevel getStock(String sku) {
        return restClient.get()
            .uri("/stock/{sku}", sku)
            .retrieve()
            .body(StockLevel.class);   // blocks until the response arrives
    }
}`

const webClientExample = `@Service
public class InventoryReactiveClient {

    private final WebClient webClient;

    public InventoryReactiveClient(WebClient.Builder builder) {
        this.webClient = builder.baseUrl("https://inventory.internal").build();
    }

    public Mono<StockLevel> getStock(String sku) {
        return webClient.get()
            .uri("/stock/{sku}", sku)
            .retrieve()
            .bodyToMono(StockLevel.class);   // returns immediately, resolves later
    }
}`

const resilientExample = `StockLevel stock = restClient.get()
    .uri("/stock/{sku}", sku)
    .retrieve()
    .onStatus(HttpStatusCode::is4xxClientError, (req, res) -> {
        throw new StockLookupException("Bad request to inventory service");
    })
    .body(StockLevel.class);

// A timeout is configured once, on the underlying HTTP client
// used to build the RestClient — never left to its (very long) default.`

export default function CallingApisLesson() {
  return (
    <>
      <p>
        So far, every lesson in this module has been about your app <em>receiving</em> a request. Real services also
        need to <em>make</em> requests — calling another internal service, or a third-party API. Spring gives you
        two modern clients for exactly that, plus one you'll see in old code and should stop using.
      </p>

      <h2>RestClient — the synchronous default</h2>
      <p>
        <code>RestClient</code>, introduced in Spring Framework 6.1, is the current recommended choice for
        straightforward, blocking HTTP calls — the same synchronous style your controller methods already use.
      </p>
      <CodeBlock filename="InventoryClient.java" code={restClientExample} />

      <AnalogyCard title="RestClient is a phone call; WebClient is texting and waiting for a reply.">
        A phone call (<code>RestClient</code>) blocks you — you stand there holding the line until the other person
        answers. Texting (<code>WebClient</code>) lets you send the message and go do something else entirely; you
        get notified the moment a reply arrives, without ever having stood still waiting for it.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>RestClient makes an HTTP call and waits for the answer. WebClient sends the call and lets your code keep going until the answer shows up.</p>}
        developer={
          <p>
            <code>RestClient</code> is a fluent, synchronous client — the calling thread blocks until the response
            arrives, matching Spring MVC's default thread-per-request model. <code>WebClient</code> is reactive and
            non-blocking, returning a <code>Mono&lt;T&gt;</code> (or <code>Flux&lt;T&gt;</code> for a stream)
            immediately, which only resolves once the response actually arrives.
          </p>
        }
        interview={
          <p>
            The real distinction is about the underlying I/O model, not just API ergonomics.{" "}
            <code>RestClient</code> ties up a servlet container thread for the full duration of the call — fine at
            moderate scale on Spring MVC's thread-per-request model, but a real constraint under very high concurrent
            fan-out to a slow downstream service. <code>WebClient</code>, built on Project Reactor, doesn't block a
            thread while waiting; it's the natural fit inside a Spring WebFlux application, and can still be used
            from an MVC app for specifically high-concurrency call patterns.
          </p>
        }
      />

      <h2>WebClient — the reactive alternative</h2>
      <CodeBlock filename="InventoryReactiveClient.java" code={webClientExample} />

      <Callout variant="info">
        Don't reach for <code>WebClient</code> by default just because it sounds more modern. In a standard Spring
        MVC application (which this whole course focuses on), <code>RestClient</code> matches your app's existing
        blocking model and is simpler to reason about — <code>WebClient</code> earns its complexity specifically
        under reactive or very high-fan-out workloads.
      </Callout>

      <h2>The client you'll see in old code: RestTemplate</h2>
      <p>
        <code>RestTemplate</code> was the standard synchronous HTTP client for years, and you'll still encounter it
        in existing codebases and older tutorials. It's now in maintenance mode — Spring's own documentation directs
        new code toward <code>RestClient</code> instead, which offers a considerably nicer fluent API for the exact
        same synchronous use case.
      </p>

      <h2>Handling what goes wrong</h2>
      <p>
        A downstream service being slow, down, or returning an error is a certainty over a long enough timeline —
        design for it from the start rather than bolting it on later.
      </p>
      <CodeBlock filename="InventoryClient.java (excerpt)" code={resilientExample} />

      <Callout variant="warning">
        The default timeout on an unconfigured HTTP client is effectively "wait forever" in practice. A slow or hung
        downstream call without an explicit timeout can quietly exhaust your own service's threads while it waits —
        always configure connection and read timeouts explicitly.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="starting a new project with RestTemplate"
        wrong={`RestTemplate restTemplate = new RestTemplate();\nrestTemplate.getForObject(url, StockLevel.class);`}
        right={`RestClient restClient = RestClient.builder()\n    .baseUrl("https://inventory.internal")\n    .build();\nrestClient.get().uri("/stock/{sku}", sku).retrieve().body(StockLevel.class);`}
        explanation={
          <p>
            <code>RestTemplate</code> still works and isn't being removed, but it's not receiving new features, and
            its API is noticeably clunkier for anything beyond the simplest GET. <code>RestClient</code> gives you
            the same blocking behavior with a fluent, more composable API — there's no real reason to choose{" "}
            <code>RestTemplate</code> for new code.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="In a standard Spring MVC application making a simple, occasional call to another service, which client is the recommended default?"
        options={[
          { id: "a", text: "WebClient, because it's reactive" },
          { id: "b", text: "RestTemplate, because it's the most widely documented" },
          { id: "c", text: "RestClient, matching MVC's synchronous model with a modern API" },
          { id: "d", text: "Raw java.net.http.HttpClient, for full control" },
        ]}
        correctId="c"
        explanation="RestClient matches Spring MVC's blocking, thread-per-request model and is the current recommended synchronous client — WebClient earns its added complexity specifically in reactive or very high-concurrency scenarios."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Spot the missing safeguard"
        hint={<p>No timeout is configured anywhere — the underlying HTTP client is using its (very long, or infinite) defaults.</p>}
      >
        A teammate's code calls a third-party payment API with a plain{" "}
        <code>RestClient.create().get().uri(url).retrieve().body(...)</code>, no other configuration. What's the most
        important thing missing before this goes to production?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why would a Spring MVC application ever use WebClient instead of just RestClient?"
        answer={
          <p>
            The main case is high fan-out: a single incoming request that needs to call several downstream services
            concurrently and combine their results. With <code>RestClient</code>, each call blocks a thread for its
            full duration — calling five services sequentially means paying for five round-trip latencies in
            series, or manually managing a thread pool to parallelize them. <code>WebClient</code>'s non-blocking
            model lets you fire all five calls without blocking any thread, and combine the results reactively once
            they've all resolved — genuinely faster and cheaper on threads for that specific pattern, even from
            inside an otherwise ordinary blocking Spring MVC application.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "RestClient is the modern, recommended synchronous HTTP client — it blocks until the response arrives.",
          "WebClient is reactive and non-blocking, returning a Mono/Flux that resolves later.",
          "RestTemplate still works but is in maintenance mode — prefer RestClient for new synchronous code.",
          "Always configure explicit connection and read timeouts — an unconfigured client can wait effectively forever.",
          "WebClient earns its complexity specifically for reactive apps or high-fan-out concurrent call patterns.",
        ]}
      />
    </>
  )
}
