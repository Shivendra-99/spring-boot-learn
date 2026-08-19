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

const basicTransactional = `@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final InventoryRepository inventoryRepository;

    public OrderService(OrderRepository orderRepository, InventoryRepository inventoryRepository) {
        this.orderRepository = orderRepository;
        this.inventoryRepository = inventoryRepository;
    }

    @Transactional
    public Order placeOrder(OrderRequest request) {
        inventoryRepository.decreaseStock(request.productId(), request.quantity());
        Order order = orderRepository.save(new Order(request));
        // If ANYTHING below this line throws, the stock decrease above
        // is rolled back too — both succeed together, or neither does.
        notificationService.sendConfirmation(order); // suppose this throws
        return order;
    }
}`

const boundarySteps: FlowStep[] = [
  { id: "begin", label: "1. Transaction begins", detail: "The proxy wrapping OrderService opens a transaction before placeOrder's body runs.", icon: undefined },
  { id: "execute", label: "2. Method body executes", detail: "Every repository call inside participates in the same transaction — same database connection, same atomic unit.", icon: undefined },
  { id: "decide", label: "3. Method returns normally, or throws", detail: "Spring watches for the outcome: a normal return, or a runtime exception propagating out.", icon: undefined },
  { id: "commit", label: "4a. Commit", detail: "On a normal return, every change made inside the method is committed to the database together.", icon: undefined, tone: "success" },
  { id: "rollback", label: "4b. Rollback", detail: "On an unchecked exception, every change is rolled back — the database ends up exactly as if the method never ran.", icon: undefined, tone: "warning" },
]

const selfInvocationBroken = `@Service
public class OrderService {

    public void placeOrder(OrderRequest request) {
        // Calling a @Transactional method on "this" — a plain
        // Java call, never goes through the proxy. No transaction.
        this.saveOrderTransactionally(request);
    }

    @Transactional
    public void saveOrderTransactionally(OrderRequest request) {
        orderRepository.save(new Order(request));
    }
}`

const selfInvocationFixed = `@Service
public class OrderService {

    private final OrderWriter orderWriter; // separate bean

    public OrderService(OrderWriter orderWriter) {
        this.orderWriter = orderWriter;
    }

    public void placeOrder(OrderRequest request) {
        // This call goes through orderWriter's own proxy —
        // @Transactional actually applies now.
        orderWriter.saveOrderTransactionally(request);
    }
}

@Component
class OrderWriter {
    @Transactional
    public void saveOrderTransactionally(OrderRequest request) {
        orderRepository.save(new Order(request));
    }
}`

export default function TransactionsLesson() {
  return (
    <>
      <p>
        Two related database writes need to succeed or fail together — decrease stock, then save the order. If the
        second fails after the first already committed, you're left with stock decreased for an order that doesn't
        exist. <code>@Transactional</code> is what prevents that.
      </p>

      <h2>What a transaction boundary actually guarantees</h2>
      <p>
        A database transaction groups multiple operations into one atomic unit — either every operation inside it
        succeeds and is committed, or if any of them fails, everything inside is rolled back as if none of it ever
        happened. <code>@Transactional</code> tells Spring where that boundary starts and ends.
      </p>
      <CodeBlock filename="OrderService.java" code={basicTransactional} />
      <StepFlowDiagram title="What @Transactional does around this method" steps={boundarySteps} autoPlayMs={1600} />

      <AnalogyCard title="A transaction is a bank transfer, not two separate withdrawals.">
        Moving money between two accounts isn't "withdraw from A" followed by a separate, unrelated "deposit to B" —
        if the deposit fails, the withdrawal has to be undone too, or money simply vanishes. A transaction is the
        promise that both halves happen together, or neither does.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>@Transactional means "all the database changes in this method happen together, or none of them do."</p>}
        developer={
          <p>
            <code>@Transactional</code> works via a proxy Spring wraps around the bean — the proxy opens a
            transaction before the method runs, and commits or rolls back based on whether the method returns
            normally or throws an unchecked exception. Checked exceptions do <em>not</em> trigger a rollback by
            default, which is a common surprise.
          </p>
        }
        interview={
          <p>
            By default, <code>@Transactional</code> only rolls back on unchecked exceptions (
            <code>RuntimeException</code> and its subclasses, plus <code>Error</code>) — a checked exception commits
            the transaction as normal unless you explicitly configure{" "}
            <code>@Transactional(rollbackFor = SomeCheckedException.class)</code>. This trips people coming from
            frameworks with different default rollback rules, and it's the kind of edge case worth testing
            explicitly rather than assuming.
          </p>
        }
      />

      <h2>The self-invocation trap</h2>
      <p>
        This is the single most common way <code>@Transactional</code> silently fails to apply — and it's the exact
        same proxy mechanism behind the field-injection warning from the Inversion of Control lesson.
      </p>
      <CodeBlock filename="OrderService.java (broken)" code={selfInvocationBroken} />

      <Callout variant="warning">
        <code>@Transactional</code> (like most Spring behavior-adding annotations) works through a proxy that wraps
        the bean. That proxy only intercepts calls coming from <em>outside</em> the bean. A method calling another
        method on <code>this</code> is a plain Java call that never touches the proxy — the transaction is silently
        skipped, with no error or warning.
      </Callout>

      <CodeBlock filename="OrderService.java (fixed)" code={selfInvocationFixed} />

      <h2>readOnly = true is a free performance win</h2>
      <p>
        For a method that only reads data, <code>@Transactional(readOnly = true)</code> lets Hibernate skip dirty
        checking (the work of detecting whether any loaded entity was modified) and can let the underlying database
        driver optimize the connection for read-only work — a small change with no downside for genuinely read-only
        methods.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="catching an exception inside the transactional method"
        wrong={`@Transactional\npublic void placeOrder(OrderRequest request) {\n    try {\n        riskyStep();\n    } catch (Exception e) {\n        log.error("failed", e);  // swallowed — no rollback happens!\n    }\n}`}
        right={`@Transactional\npublic void placeOrder(OrderRequest request) {\n    riskyStep(); // let it propagate — rollback happens automatically\n}`}
        explanation={
          <p>
            Spring decides whether to roll back based on whether an exception actually propagates <em>out</em> of the
            method. Catching and swallowing it inside the method means the proxy sees a normal return and commits —
            exactly the opposite of what was probably intended.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="A @Transactional method calls another @Transactional method via this.otherMethod(). What happens to the second method's transactional behavior?"
        options={[
          { id: "a", text: "It runs in its own nested transaction" },
          { id: "b", text: "It's silently skipped — the call never goes through the proxy" },
          { id: "c", text: "It throws an exception immediately" },
          { id: "d", text: "It works exactly as if called from another bean" },
        ]}
        correctId="b"
        explanation="Self-invocation bypasses the proxy entirely — it's a plain Java method call, so @Transactional (and any other proxy-based Spring behavior) on the target method has no effect."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Diagnose the silent bug"
        hint={<p>Check whether the call to the @Transactional method is coming from outside the bean (through the proxy) or from within the same class.</p>}
      >
        A teammate says their <code>@Transactional</code> method isn't rolling back on failure, even though it
        clearly throws a <code>RuntimeException</code>. What are the two most likely causes, based on this lesson?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why doesn't @Transactional roll back on a checked exception by default?"
        answer={
          <p>
            This default traces back to a design philosophy in the EJB world Spring's transaction support was
            originally modeled on: checked exceptions were conventionally treated as expected, recoverable business
            outcomes (like "insufficient funds"), which the calling code was meant to handle gracefully rather than
            treat as a reason to discard all work done so far. Unchecked exceptions were treated as unexpected
            failures — exactly the case a rollback exists for. In practice, most teams find this default surprising
            and either avoid checked exceptions in transactional code entirely, or explicitly configure{" "}
            <code>rollbackFor</code> when a checked exception genuinely should trigger a rollback.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "@Transactional groups the database operations in a method into one atomic unit — commit together or roll back together.",
          "It's implemented via a proxy, so self-invocation (calling another method on this) silently skips it.",
          "By default, only unchecked exceptions trigger a rollback — checked exceptions commit unless rollbackFor is set.",
          "Catching and swallowing an exception inside a transactional method prevents the rollback from ever happening.",
          "readOnly = true is a free optimization for methods that only read data.",
        ]}
      />
    </>
  )
}
