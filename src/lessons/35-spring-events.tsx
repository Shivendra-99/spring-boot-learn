import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const beforeEvents = `@Service
public class OrderService {

    private final EmailService emailService;
    private final LoyaltyService loyaltyService;
    private final AnalyticsService analyticsService;

    @Transactional
    public Order placeOrder(OrderRequest request) {
        Order order = orderRepository.save(new Order(request));
        emailService.sendConfirmation(order);      // OrderService now knows
        loyaltyService.awardPoints(order);          // about THREE unrelated
        analyticsService.recordPurchase(order);     // side effects
        return order;
    }
}`

const eventClass = `public record OrderPlacedEvent(Order order) {}

@Service
public class OrderService {

    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public Order placeOrder(OrderRequest request) {
        Order order = orderRepository.save(new Order(request));
        eventPublisher.publishEvent(new OrderPlacedEvent(order));
        // OrderService's job ends here — it has no idea who's listening.
        return order;
    }
}`

const listeners = `@Component
public class EmailNotifier {
    @EventListener
    public void onOrderPlaced(OrderPlacedEvent event) {
        emailService.sendConfirmation(event.order());
    }
}

@Component
public class LoyaltyAwarder {
    @EventListener
    public void onOrderPlaced(OrderPlacedEvent event) {
        loyaltyService.awardPoints(event.order());
    }
}`

const afterCommit = `@Component
public class EmailNotifier {

    // Only fires if the surrounding transaction actually COMMITS —
    // never for an order that ends up rolled back.
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderPlaced(OrderPlacedEvent event) {
        emailService.sendConfirmation(event.order());
    }
}`

export default function SpringEventsLesson() {
  return (
    <>
      <p>
        Placing an order might need to send a confirmation email, award loyalty points, and record analytics — three
        unrelated side effects that have nothing to do with the actual job of saving an order. Spring's event system
        lets <code>OrderService</code> stop knowing about any of them.
      </p>

      <h2>The problem: one service, growing side effects</h2>
      <CodeBlock filename="OrderService.java (before)" code={beforeEvents} />
      <p>
        Every new side effect means editing <code>OrderService</code> again, and injecting yet another dependency
        into a class whose actual job is just "save an order."
      </p>

      <AnalogyCard title="Publishing an event is ringing a bell, not making three separate phone calls.">
        Ringing a bell announces that something happened — the ringer doesn't know or care who hears it, or how many
        people react. Making three separate calls means you have to know exactly who to contact, in advance, every
        single time. <code>ApplicationEventPublisher</code> is the bell; <code>@EventListener</code> methods are
        whoever happens to be listening.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Instead of one method calling three other services directly, it announces "this happened," and anything interested can react — without the original method knowing who's listening.</p>}
        developer={
          <p>
            <code>ApplicationEventPublisher.publishEvent(event)</code> broadcasts an arbitrary object to every{" "}
            <code>@EventListener</code> method whose parameter type matches. By default, listeners run{" "}
            <em>synchronously</em>, on the same thread, as part of the same call — publishing an event isn't async
            on its own, unless a listener is separately marked <code>@Async</code>.
          </p>
        }
        interview={
          <p>
            Because listeners run synchronously and in the same thread by default, an exception thrown from one
            listener propagates back to the publisher — <code>placeOrder</code> above would see an exception if{" "}
            <code>EmailNotifier</code> failed, potentially rolling back the whole transaction over what might be a
            genuinely non-critical side effect. Combining <code>@EventListener</code> with{" "}
            <code>@Async</code> decouples the failure too, at the cost of losing the guarantee that the listener ran
            before the publishing method returns.
          </p>
        }
      />

      <h2>The event and its listeners</h2>
      <CodeBlock filename="OrderPlacedEvent.java + OrderService.java" code={eventClass} />
      <CodeBlock filename="EmailNotifier.java + LoyaltyAwarder.java" code={listeners} />

      <Callout variant="tip">
        Notice <code>OrderService</code> no longer references <code>EmailService</code> or{" "}
        <code>LoyaltyService</code> at all. Adding a fourth reaction to an order — recording analytics, say — means
        writing a new listener class, with zero changes to <code>OrderService</code> itself.
      </Callout>

      <h2>A subtle but important trap: listening before the transaction commits</h2>
      <p>
        <code>placeOrder</code> is <code>@Transactional</code>. A plain <code>@EventListener</code> fires{" "}
        <em>during</em> that transaction — before it's actually committed. If something later in the same
        transaction causes a rollback, the email has already gone out for an order that, as far as the database is
        concerned, never happened.
      </p>
      <CodeBlock filename="EmailNotifier.java (transaction-safe)" code={afterCommit} />

      <Callout variant="warning">
        <code>@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)</code> is the right default for any
        listener with a real-world side effect (sending an email, calling an external API) triggered from inside a
        transactional method — it guarantees the underlying data is actually durable before anything external is
        notified about it.
      </Callout>

      <h2>When an event is enough, and when you need Kafka</h2>
      <p>
        Spring events are entirely in-process — they only exist within a single running instance of your
        application, and vanish the moment that instance stops. They're the right tool when the side effects belong
        to the same deployable service. The moment a different <em>service</em> — a separate deployment, potentially
        written in a different stack — needs to react, that's exactly the boundary from the previous lesson: Kafka
        (or another message broker) is what carries an event across process boundaries, with durability and
        cross-service consumer groups. Spring events and Kafka solve the same shaped problem — decoupling a trigger
        from its reactions — at two different scopes.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="a plain @EventListener with a real side effect, inside a transaction that might roll back"
        wrong={`@EventListener\npublic void onOrderPlaced(OrderPlacedEvent event) {\n    emailService.sendConfirmation(event.order());\n    // fires even if the surrounding transaction later rolls back!\n}`}
        right={`@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)\npublic void onOrderPlaced(OrderPlacedEvent event) {\n    emailService.sendConfirmation(event.order());\n}`}
        explanation={
          <p>
            A plain listener runs as part of the publishing transaction, before commit — an external, hard-to-undo
            side effect like sending an email shouldn't fire until the underlying data is actually guaranteed to
            persist.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="By default, do @EventListener methods run synchronously or asynchronously relative to the code that published the event?"
        options={[
          { id: "a", text: "Always asynchronously, on a separate thread" },
          { id: "b", text: "Synchronously, on the same thread, unless the listener is separately marked @Async" },
          { id: "c", text: "It depends on how many listeners are registered" },
          { id: "d", text: "Spring picks automatically based on the event type" },
        ]}
        correctId="b"
        explanation="Publishing an event is not inherently asynchronous — every @EventListener runs synchronously, on the publisher's own thread, unless explicitly combined with @Async."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Decouple a service"
        hint={<p>Define a UserRegisteredEvent, publish it from register(), and move the welcome-email logic into a separate @EventListener class.</p>}
      >
        A <code>UserService.register()</code> method directly calls{" "}
        <code>emailService.sendWelcomeEmail(user)</code> at the end. Refactor it to use Spring's event system
        instead, the same way <code>OrderService</code> was refactored above.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What's the actual risk of publishing an event from inside a @Transactional method, using a plain @EventListener?"
        answer={
          <p>
            The listener executes as part of the same transaction, before it commits — which means it runs even in
            scenarios where the transaction is later rolled back due to some other failure occurring afterward in
            the same method. For a listener with an irreversible external side effect — sending an email, calling a
            payment provider, publishing to Kafka — that means the side effect can fire for data that, from the
            database's perspective, never actually existed. <code>@TransactionalEventListener(phase =
            AFTER_COMMIT)</code> defers the listener specifically until the transaction has successfully committed,
            closing that gap for any listener where firing on a since-rolled-back event would be a real problem.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "ApplicationEventPublisher.publishEvent() lets one method announce something happened, without knowing who reacts.",
          "@EventListener methods run synchronously, on the publisher's thread, by default.",
          "@TransactionalEventListener(phase = AFTER_COMMIT) defers a listener until the publishing transaction actually commits.",
          "This decouples side effects within one application — for cross-service reactions, that's what Kafka is for.",
          "Adding a new reaction to an event means writing a new listener, with zero changes to the publisher.",
        ]}
      />
    </>
  )
}
