import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const loggerUsage = `@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    public Order placeOrder(OrderRequest request) {
        log.info("Placing order for sku={} quantity={}", request.sku(), request.quantity());
        try {
            return orderRepository.save(new Order(request));
        } catch (Exception e) {
            log.error("Failed to place order for sku={}", request.sku(), e);
            throw e;
        }
    }
}`

const levelProps = `logging.level.root=WARN
logging.level.com.example.shop=INFO
logging.level.org.hibernate.SQL=DEBUG   # temporarily, to see generated queries`

const correlationFilter = `@Component
public class CorrelationIdFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {

        String correlationId = Optional.ofNullable(req.getHeader("X-Correlation-Id"))
            .orElse(UUID.randomUUID().toString());

        MDC.put("correlationId", correlationId);
        try {
            res.setHeader("X-Correlation-Id", correlationId);
            chain.doFilter(req, res);
        } finally {
            MDC.clear(); // MUST clear — this thread will be reused for another request
        }
    }
}`

export default function LoggingObservabilityLesson() {
  return (
    <>
      <p>
        A production incident at 3 AM is debugged entirely through logs — there's no debugger attached, no
        breakpoint to hit. What you logged, and how, is the difference between finding the cause in five minutes and
        genuinely not being able to reconstruct what happened at all.
      </p>

      <h2>SLF4J and Logback, already wired in</h2>
      <p>
        Spring Boot uses SLF4J as a logging facade — your code depends on a stable, simple API, while Logback (the
        default implementation) does the actual work underneath. Nothing extra to add; a{" "}
        <code>Logger</code> field and you're logging immediately.
      </p>
      <CodeBlock filename="OrderService.java" code={loggerUsage} />

      <AnalogyCard title="A log is a flight recorder, not a note left for yourself in the moment.">
        A pilot doesn't write themselves reminders mid-flight for later — a flight recorder captures exactly what
        happened, continuously, specifically so investigators can reconstruct events after the fact, without anyone
        having predicted in advance what would go wrong. Good logging means capturing enough structured context
        that a problem can be reconstructed afterward, not just noting that something happened.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Logging records what your app is doing as it runs, so when something goes wrong in production, you can look back and figure out what happened.</p>}
        developer={
          <p>
            <code>logging.level.*</code> properties set the minimum level per package — anything below the
            configured level is silently dropped, not just hidden from view, which matters for performance:
            expensive log message construction below the active level is skipped entirely by SLF4J's parameterized
            logging, covered below.
          </p>
        }
        interview={
          <p>
            <code>log.info("Placing order for sku={}", sku)</code> and{" "}
            <code>log.info("Placing order for sku=" + sku)</code> look equivalent but aren't: the parameterized form
            only builds the final string if the INFO level is actually active for that logger, while string
            concatenation happens unconditionally, every single call, even when the log line will be immediately
            discarded. At high log volume or with expensive-to-format arguments, this is a real, measurable
            performance difference, not a stylistic preference.
          </p>
        }
      />

      <h2>Choosing what belongs at each level</h2>
      <CodeBlock language="properties" filename="application.properties" code={levelProps} />
      <div className="not-prose overflow-x-auto rounded-lg border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted/50">
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">Level</th>
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">Use it for</th>
            </tr>
          </thead>
          <tbody className="text-muted-foreground">
            <tr>
              <td className="border-b px-3 py-2 font-mono-code text-[13px]">ERROR</td>
              <td className="border-b px-3 py-2">Something failed and needs attention — an exception that broke a request</td>
            </tr>
            <tr>
              <td className="border-b px-3 py-2 font-mono-code text-[13px]">WARN</td>
              <td className="border-b px-3 py-2">Unexpected, but the app recovered on its own — a retry that succeeded on attempt two</td>
            </tr>
            <tr>
              <td className="border-b px-3 py-2 font-mono-code text-[13px]">INFO</td>
              <td className="border-b px-3 py-2">Significant business events — an order placed, a user registered</td>
            </tr>
            <tr>
              <td className="border-b px-3 py-2 font-mono-code text-[13px]">DEBUG</td>
              <td className="border-b px-3 py-2">Detailed diagnostic information, off by default in production</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Following one request across every log line</h2>
      <p>
        With many concurrent requests, log lines from different requests interleave in the same output. A{" "}
        <strong>correlation ID</strong> — generated (or forwarded) once per request and attached to every log line
        for that request — is what lets you filter down to exactly one request's story, even under heavy concurrent
        traffic.
      </p>
      <CodeBlock filename="CorrelationIdFilter.java" code={correlationFilter} />

      <Callout variant="info">
        This is the same Servlet <code>Filter</code> mechanism from the Interceptors & Filters lesson, applied to
        observability specifically. <code>MDC</code> (Mapped Diagnostic Context) is SLF4J's thread-local storage for
        exactly this kind of per-request metadata — configure Logback's pattern to include{" "}
        <code>%X{"{correlationId}"}</code>, and it appears automatically on every subsequent log line for that
        request, without threading the value through every method call by hand.
      </Callout>

      <h2>Structured logging for machines, not just humans</h2>
      <p>
        Plain text logs are easy for a person to read in a terminal, but painful for a log aggregation tool (like
        the ELK stack or Datadog) to search and filter reliably. <strong>Structured (JSON) logging</strong> — one
        JSON object per log line, with fields like <code>level</code>, <code>message</code>, and{" "}
        <code>correlationId</code> as genuine structured fields — is what those tools actually need to offer fast,
        precise search across millions of log lines.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="logging sensitive data directly"
        wrong={`log.info("Login attempt: email={} password={}", email, password);`}
        right={`log.info("Login attempt: email={}", email);\n// never log a raw password, token, or full card number, anywhere`}
        explanation={
          <p>
            Logs are often retained for months, shipped to third-party aggregation tools, and accessible to more
            people than the production database itself. Anything genuinely sensitive — passwords, full tokens,
            payment details — should never appear in a log line, full stop, regardless of how useful it might seem
            for debugging in the moment.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question={'Why does log.info("Order {}", orderId) generally perform better than log.info("Order " + orderId) at scale?'}
        options={[
          { id: "a", text: "They perform identically — this is a myth" },
          { id: "b", text: "The parameterized form skips building the string entirely if the level isn't active; string concatenation always builds it" },
          { id: "c", text: "String concatenation is invalid syntax in SLF4J" },
          { id: "d", text: "The parameterized form compresses the output" },
        ]}
        correctId="b"
        explanation="SLF4J's parameterized logging only formats the final message if the log level is actually enabled for that call. String concatenation builds the full string unconditionally, every time, even for log lines that will be immediately discarded."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Add correlation to a log line"
        hint={<p><code>{'MDC.put("correlationId", ...)'}</code> already runs in the filter — no code change is needed elsewhere, only configuring the Logback pattern to include <code>{"%X{correlationId}"}</code>.</p>}
      >
        Given the <code>CorrelationIdFilter</code> above is already registered, what (if anything) does{" "}
        <code>OrderService</code>'s own logging code need to change to have its log lines include the correlation
        ID?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why is MDC.clear() in a finally block essential in the correlation ID filter?"
        answer={
          <p>
            <code>MDC</code> is thread-local storage, and in a typical Spring Boot deployment, request-handling
            threads come from a bounded pool and are reused across many different requests over the application's
            lifetime — a thread isn't destroyed after handling one request. Without clearing it, a value set for one
            request would leak into whatever the same thread handles next, silently mislabeling that request's log
            lines with the wrong correlation ID. The <code>finally</code> block guarantees the cleanup runs even if
            the request handling itself throws an exception, which is exactly the scenario where accurate log
            correlation matters most.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "SLF4J + Logback are wired in by default — a Logger field is all that's needed to start logging.",
          "Parameterized logging (log.info(\"{}\", x)) avoids unnecessary string building when a level is disabled.",
          "ERROR, WARN, INFO, and DEBUG each have a distinct purpose — most production traffic should log at INFO or above.",
          "A correlation ID, propagated via MDC, lets you follow one request's full story across interleaved concurrent logs.",
          "Never log sensitive data — passwords, full tokens, payment details — regardless of how useful it seems for debugging.",
        ]}
      />
    </>
  )
}
