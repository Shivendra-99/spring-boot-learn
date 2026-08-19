import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const urlBasedRules = `.authorizeHttpRequests(auth -> auth
    .requestMatchers("/api/public/**").permitAll()
    .requestMatchers(HttpMethod.DELETE, "/api/orders/**").hasRole("ADMIN")
    .requestMatchers("/api/orders/**").hasAnyRole("USER", "ADMIN")
    .anyRequest().authenticated()
)`

const methodSecurity = `@Configuration
@EnableMethodSecurity
public class MethodSecurityConfig {}

@Service
public class OrderService {

    @PreAuthorize("hasRole('ADMIN')")
    public void cancelAnyOrder(Long orderId) {
        // only reachable by an ADMIN — checked BEFORE the method body runs
    }

    @PreAuthorize("#order.owner.username == authentication.name")
    public void cancelOwnOrder(Order order) {
        // only reachable by the order's own owner
    }

    @PostAuthorize("returnObject.owner.username == authentication.name")
    public Order getOrder(Long orderId) {
        // the DB lookup runs first; access is checked on the RETURNED object
        return orderRepository.findById(orderId).orElseThrow();
    }
}`

const selfInvocationIssue = `@Service
public class OrderService {

    public void processOrder(Long orderId) {
        // Plain "this" call — bypasses the security proxy entirely.
        this.cancelAnyOrder(orderId); // @PreAuthorize check never runs!
    }

    @PreAuthorize("hasRole('ADMIN')")
    public void cancelAnyOrder(Long orderId) { ... }
}`

export default function AuthorizationMethodSecurityLesson() {
  return (
    <>
      <p>
        Authentication answers "who are you?" Everything in this lesson is about the next question:{" "}
        <strong>"what are you allowed to do?"</strong> — and Spring Security gives you two different places to
        answer it, at two different levels of granularity.
      </p>

      <h2>Coarse-grained: rules by URL</h2>
      <p>
        You've already seen the basic shape of this in the Spring Security Basics lesson.{" "}
        <code>authorizeHttpRequests</code> can express quite a lot on its own — including different rules per HTTP
        method, not just per path.
      </p>
      <CodeBlock filename="SecurityConfig.java (excerpt)" code={urlBasedRules} />

      <AnalogyCard title="URL-based rules are a building's floor access; method security is a specific door's lock.">
        A keycard granting access to the third floor (a URL rule) is coarse — it says nothing about which specific
        rooms on that floor you can enter. Method security is the lock on one particular door: even once you're on
        the right floor, opening this specific door might require a different, more specific check — like proving
        it's actually your own office.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>You can lock down access by URL (broad rules) or by individual method (fine-grained, like "only the owner can cancel their own order").</p>}
        developer={
          <p>
            <code>@EnableMethodSecurity</code> turns on annotation-driven authorization checks —{" "}
            <code>@PreAuthorize</code> evaluates a SpEL expression before the method runs, and{" "}
            <code>@PostAuthorize</code> evaluates one against the return value, after the method has already
            executed.
          </p>
        }
        interview={
          <p>
            Like <code>@Transactional</code>, method security is implemented via a proxy wrapping the bean — which
            means it's subject to the exact same self-invocation limitation covered in the Transactions lesson. A
            call to <code>this.someSecuredMethod()</code> from within the same class bypasses the proxy entirely,
            silently skipping the <code>@PreAuthorize</code> check. This is one of the more dangerous versions of
            that general Spring proxy limitation, since the failure mode here is a security check that silently
            never runs, not just a missed optimization.
          </p>
        }
      />

      <h2>Fine-grained: rules by method</h2>
      <CodeBlock filename="OrderService.java" code={methodSecurity} />
      <p>
        <code>@PreAuthorize</code> checks happen before the method body runs, using SpEL expressions that can
        reference method parameters directly (<code>#order</code>) and the current{" "}
        <code>authentication</code>. <code>@PostAuthorize</code> is the rarer case — used when the decision genuinely
        depends on data you can only know after fetching it, like confirming the returned order actually belongs to
        the caller.
      </p>

      <Callout variant="warning" title="@PostAuthorize doesn't prevent the work — only the result">
        The method body in a <code>@PostAuthorize</code>-guarded method still runs in full, including any database
        query, before the check happens. It's the right tool when the authorization decision depends on the result,
        but it's not a substitute for <code>@PreAuthorize</code> when the check could happen earlier and cheaper.
      </Callout>

      <h2>The same proxy trap as @Transactional</h2>
      <CodeBlock filename="OrderService.java (broken)" code={selfInvocationIssue} />

      <Callout variant="warning">
        This is precisely the self-invocation issue from the Transactions lesson, applied to security instead of
        transactions — and arguably more dangerous here, since the symptom isn't a missing rollback, it's an access
        control check that silently never executes at all.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="assuming @PreAuthorize runs on a self-invoked call"
        wrong={`public void processOrder(Long id) {\n    this.cancelAnyOrder(id); // @PreAuthorize is silently skipped\n}`}
        right={`// Move cancelAnyOrder to a separate bean, and call\n// it through that bean's own injected reference —\n// exactly the same fix as the @Transactional case.`}
        explanation={
          <p>
            Just like <code>@Transactional</code>, method security annotations only take effect on calls that
            actually go through the Spring-managed proxy — meaning calls arriving from <em>outside</em> the bean.
            A same-class method call never touches the proxy.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What's the key difference between @PreAuthorize and @PostAuthorize?"
        options={[
          { id: "a", text: "@PreAuthorize is for URLs, @PostAuthorize is for methods" },
          { id: "b", text: "@PreAuthorize checks before the method runs; @PostAuthorize checks the return value after it runs" },
          { id: "c", text: "They're interchangeable synonyms" },
          { id: "d", text: "@PostAuthorize only works on void methods" },
        ]}
        correctId="b"
        explanation="@PreAuthorize evaluates its SpEL expression before the method body executes, potentially preventing it from running at all. @PostAuthorize lets the method run first and checks a condition against its return value."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Write the ownership check"
        hint={<p>@PreAuthorize("#comment.author.username == authentication.name") on a method taking a Comment parameter.</p>}
      >
        Write a <code>@PreAuthorize</code> expression that only allows a <code>deleteComment(Comment comment)</code>{" "}
        method to run if the currently authenticated user is the comment's author.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why would you use method security at all, given that URL-based rules already exist?"
        answer={
          <p>
            URL-based rules only know the URL and HTTP method of the request — they have no visibility into the
            actual data being operated on. "Only the order's owner can cancel it" isn't expressible as a URL rule at
            all, since <code>/api/orders/42/cancel</code> looks identical whether the caller owns order 42 or not.
            Method security operates at the point where the actual domain object (or its ID) is available as a
            method parameter or return value, which is exactly where a data-dependent authorization decision like
            ownership needs to be evaluated. The two aren't competing approaches — URL rules handle broad,
            role-based access; method security handles the finer-grained, data-dependent cases URL rules structurally
            can't express.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "authorizeHttpRequests handles coarse-grained, URL/HTTP-method-based access rules.",
          "@PreAuthorize and @PostAuthorize (with @EnableMethodSecurity) handle fine-grained, data-dependent rules.",
          "@PreAuthorize checks before the method runs; @PostAuthorize checks the return value, after the method already ran.",
          "Method security is proxy-based, exactly like @Transactional — self-invocation silently skips the check.",
          "URL rules and method security are complementary, not competing — use each for what it's structurally suited to.",
        ]}
      />
    </>
  )
}
