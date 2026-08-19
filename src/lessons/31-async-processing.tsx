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

const enableAsync = `@Configuration
@EnableAsync
public class AsyncConfig {

    @Bean(name = "reportExecutor")
    public Executor reportExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(4);
        executor.setMaxPoolSize(8);
        executor.setQueueCapacity(50);
        executor.setThreadNamePrefix("report-");
        executor.initialize();
        return executor;
    }
}`

const asyncMethod = `@Service
public class ReportService {

    @Async("reportExecutor")
    public CompletableFuture<Report> generateReport(Long orderId) {
        Report report = buildExpensiveReport(orderId); // takes several seconds
        return CompletableFuture.completedFuture(report);
    }
}

@RestController
public class ReportController {

    private final ReportService reportService;

    @PostMapping("/reports/{orderId}")
    public ResponseEntity<String> requestReport(@PathVariable Long orderId) {
        reportService.generateReport(orderId); // fire, don't wait
        return ResponseEntity.accepted().body("Report generation started");
    }
}`

const timelineSteps: FlowStep[] = [
  { id: "call", label: "1. Controller calls the @Async method", detail: "The proxy intercepts the call and immediately hands it off to a background thread from the configured executor.", icon: undefined },
  { id: "return", label: "2. The calling thread returns immediately", detail: "requestReport doesn't wait — it returns 202 Accepted right away, while the report is still being built.", icon: undefined, tone: "success" },
  { id: "work", label: "3. Background thread does the real work", detail: "generateReport actually runs on a separate thread from the pool, entirely independent of the original request thread.", icon: undefined },
  { id: "complete", label: "4. The CompletableFuture resolves", detail: "Once finished, whatever's watching the returned CompletableFuture (if anything) is notified.", icon: undefined, tone: "success" },
]

export default function AsyncProcessingLesson() {
  return (
    <>
      <p>
        A request that triggers a five-second report generation ties up a request thread for those full five
        seconds, even though the client doesn't actually need to wait for the finished report to get a response.{" "}
        <code>@Async</code> moves that work off the request thread entirely.
      </p>

      <h2>Turning a method into background work</h2>
      <CodeBlock filename="AsyncConfig.java" code={enableAsync} />
      <CodeBlock filename="ReportService.java + ReportController.java" code={asyncMethod} />
      <StepFlowDiagram title="What happens when requestReport is called" steps={timelineSteps} autoPlayMs={1600} />

      <AnalogyCard title="@Async is dropping a request in someone else's inbox instead of standing there waiting.">
        Asking a colleague a question over their shoulder means you stand there until they answer. Sending the same
        question by email lets you walk away immediately and do something else — the answer arrives whenever it
        arrives, on its own thread of activity, not blocking yours.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>@Async runs a method on a background thread, so the code that called it doesn't have to wait around for it to finish.</p>}
        developer={
          <p>
            Like <code>@Transactional</code>, <code>@Async</code> works via a proxy — the proxy submits the actual
            method call to an <code>Executor</code> and returns immediately, either <code>void</code> or a{" "}
            <code>CompletableFuture</code> that resolves once the background work completes.
          </p>
        }
        interview={
          <p>
            Without an explicitly configured executor, <code>@Async</code> falls back to{" "}
            <code>SimpleAsyncTaskExecutor</code>, which creates a brand-new thread for every single invocation and
            never reuses or bounds them — fine for a quick demo, a genuine liability in production under real load,
            since nothing caps how many threads can be created concurrently. Naming a specific executor bean, as
            shown above, is what makes the thread pool size, queue, and naming explicit and bounded.
          </p>
        }
      />

      <Callout variant="warning" title="Always name a real executor bean in production">
        The unconfigured default silently creates an unbounded number of threads under load — there's no queue, no
        cap, and no reuse. A named <code>ThreadPoolTaskExecutor</code>, referenced explicitly in{" "}
        <code>@Async("reportExecutor")</code>, is the difference between a bounded, predictable pool and a resource
        leak waiting for enough concurrent traffic to trigger it.
      </Callout>

      <h2>The same proxy limitation as @Transactional</h2>
      <p>
        <code>@Async</code>, like every proxy-based Spring annotation covered so far, only takes effect on calls
        arriving from <em>outside</em> the bean. Calling an <code>@Async</code> method via{" "}
        <code>this.generateReport(...)</code> from within the same class runs it synchronously, on the calling
        thread, with no error or warning — exactly the same failure mode as self-invoked{" "}
        <code>@Transactional</code> and <code>@PreAuthorize</code> methods from earlier lessons.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="expecting a void @Async method's exceptions to propagate normally"
        wrong={`@Async\npublic void sendWelcomeEmail(String email) {\n    throw new EmailSendException(email); // vanishes silently by default\n}`}
        right={`@Async\npublic CompletableFuture<Void> sendWelcomeEmail(String email) {\n    // or configure an AsyncUncaughtExceptionHandler\n    // for void @Async methods specifically\n}`}
        explanation={
          <p>
            An exception thrown from a <code>void</code>-returning <code>@Async</code> method has nowhere to
            propagate to — the calling thread already moved on. By default it's only logged, easy to miss. Returning
            a <code>CompletableFuture</code> lets the exception surface to whatever's watching it; for genuinely{" "}
            <code>void</code> async methods, register an <code>AsyncUncaughtExceptionHandler</code> explicitly.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What happens if @Async is called via this.someAsyncMethod() from within the same class?"
        options={[
          { id: "a", text: "It runs asynchronously as expected" },
          { id: "b", text: "It runs synchronously on the calling thread — the proxy is bypassed" },
          { id: "c", text: "The application fails to start" },
          { id: "d", text: "It throws a runtime exception on every call" },
        ]}
        correctId="b"
        explanation="Self-invocation bypasses the Spring proxy entirely — the same limitation covered for @Transactional and @PreAuthorize. The method runs, but synchronously, on the original calling thread."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Fix the unbounded default"
        hint={<p>Define a ThreadPoolTaskExecutor bean with an explicit core/max pool size and queue capacity, then reference it by name in @Async("...").</p>}
      >
        A service method is annotated <code>@Async</code> with no executor named. Under a sudden traffic spike, the
        app runs out of memory. What's the most likely cause, and how would you fix it?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why does @Async return a CompletableFuture instead of just running fire-and-forget with a void return type?"
        answer={
          <p>
            A <code>void</code> return type is genuinely appropriate for true fire-and-forget work where the caller
            never needs the result or needs to know it finished — sending a non-critical notification, say. A{" "}
            <code>CompletableFuture&lt;T&gt;</code> return type is for background work whose outcome the caller
            eventually cares about: it lets the caller check completion, chain further processing once the result is
            ready, or propagate an exception if the background work failed — none of which a <code>void</code>{" "}
            method can communicate back at all. The choice is about what the caller needs to know, not a technical
            requirement of <code>@Async</code> itself.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "@Async moves a method's execution onto a background thread, freeing the calling thread immediately.",
          "It's proxy-based, exactly like @Transactional — self-invocation silently runs it synchronously instead.",
          "The unconfigured default executor creates unbounded threads under load — always name a real executor bean.",
          "A CompletableFuture return type lets the caller observe completion or failure; void methods can't.",
          "Exceptions from a void @Async method are only logged by default — easy to lose silently.",
        ]}
      />
    </>
  )
}
