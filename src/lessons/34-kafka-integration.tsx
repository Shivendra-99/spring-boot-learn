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

const producerExample = `@Service
public class OrderEventPublisher {

    private final KafkaTemplate<String, OrderPlacedEvent> kafkaTemplate;

    public OrderEventPublisher(KafkaTemplate<String, OrderPlacedEvent> kafkaTemplate) {
        this.kafkaTemplate = kafkaTemplate;
    }

    public void publish(Order order) {
        // key = order.getCustomerId(): all of one customer's events
        // land on the SAME partition, preserving their relative order
        kafkaTemplate.send("order-events", order.getCustomerId(), new OrderPlacedEvent(order));
    }
}`

const consumerExample = `@Component
public class OrderEventListener {

    @KafkaListener(topics = "order-events", groupId = "inventory-service")
    public void onOrderPlaced(OrderPlacedEvent event) {
        inventoryService.reserveStock(event.productId(), event.quantity());
        // If this throws, the standard error handler retries —
        // reserveStock MUST be safe to run more than once (idempotent).
    }
}`

const modelSteps: FlowStep[] = [
  { id: "topic", label: "Topic", detail: "A named stream of events — order-events, say. Producers write to it; consumers read from it.", icon: undefined },
  { id: "partition", label: "Partitions", detail: "A topic is split into partitions for parallelism. Messages with the same key always land on the same partition, preserving their relative order.", icon: undefined },
  { id: "consumer-group", label: "Consumer group", detail: "Multiple consumer instances sharing a groupId split the partitions between them — each partition is read by exactly one consumer in the group at a time.", icon: undefined, tone: "success" },
]

export default function KafkaIntegrationLesson() {
  return (
    <>
      <p>
        Spring Events (next lesson) decouple side effects <em>inside</em> one application. Kafka does the same thing{" "}
        <em>between</em> separate services — one service publishes that something happened, and any number of other
        services can react, without the publisher knowing or caring who's listening.
      </p>

      <h2>The mental model: topics, partitions, consumer groups</h2>
      <StepFlowDiagram title="Three core concepts" steps={modelSteps} autoPlayMs={1700} />

      <AnalogyCard title="A Kafka topic is a shared notice board, not a phone call.">
        A phone call requires the other party to be listening right now, or the message is lost. A notice board
        (a topic) holds every notice pinned to it — anyone can walk by and read it whenever they're ready, and
        multiple different departments (consumer groups) can each read the same board independently, keeping their
        own bookmark of how far they've read.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Kafka is a message board between services — one service posts an event, and any number of other services can read and react to it independently.</p>}
        developer={
          <p>
            <code>KafkaTemplate</code> sends a keyed message to a topic; <code>@KafkaListener</code> subscribes a
            method to consume from one, as part of a named consumer group. Spring Kafka's auto-configuration wires up
            the producer and consumer factories from properties, following the same pattern as every other
            auto-configured integration in this course.
          </p>
        }
        interview={
          <p>
            Kafka guarantees ordering only <em>within a single partition</em>, never across an entire topic — this is
            exactly why the message key matters. Sending every event for a given customer with that customer's ID as
            the key guarantees they all land on the same partition and are therefore processed in order relative to
            each other, while still allowing full parallelism across different customers on different partitions.
            Get the key wrong (or omit it, which round-robins across partitions), and you lose that ordering
            guarantee silently.
          </p>
        }
      />

      <h2>Publishing an event</h2>
      <CodeBlock filename="OrderEventPublisher.java" code={producerExample} />

      <h2>Consuming it</h2>
      <CodeBlock filename="OrderEventListener.java" code={consumerExample} />

      <Callout variant="warning" title="Kafka delivers at-least-once — your consumer must handle duplicates">
        Under certain failure and retry conditions, the same message can be delivered to a consumer more than once —
        Kafka's default guarantee is <em>at-least-once</em>, not exactly-once. <code>reserveStock</code> above needs
        to be <strong>idempotent</strong>: calling it twice with the same event must not double-reserve stock. This
        is usually handled by tracking a processed-event ID and skipping duplicates, not by assuming delivery only
        ever happens once.
      </Callout>

      <h2>Consumer groups and parallelism</h2>
      <p>
        Running three instances of <code>inventory-service</code>, all in the same consumer group, doesn't triple
        the work each instance does — Kafka splits the topic's partitions between them, so each partition is
        consumed by exactly one instance in the group at a time. A topic with fewer partitions than consumer
        instances leaves some instances permanently idle; partition count is effectively the ceiling on real
        parallelism for a given consumer group.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="a poison-pill message blocking the entire consumer"
        wrong={`@KafkaListener(topics = "order-events")\npublic void onOrderPlaced(OrderPlacedEvent event) {\n    // one malformed message throws on every retry,\n    // and NOTHING after it in this partition gets processed\n}`}
        right={`// Configure a DefaultErrorHandler with a dead-letter\n// topic — after N retries, move it aside instead of\n// blocking everything behind it`}
        explanation={
          <p>
            A message that always fails to process — malformed data, an unexpected edge case — retried forever
            blocks every message behind it in the same partition, since Kafka consumers process in order and don't
            skip ahead. A dead-letter topic gives a failing message somewhere to go after a bounded number of
            retries, so the rest of the partition can keep moving.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why does sending every event for a given customer with the customer's ID as the message key matter?"
        options={[
          { id: "a", text: "It's required for the message to be valid JSON" },
          { id: "b", text: "It guarantees those events land on the same partition, preserving their relative order" },
          { id: "c", text: "It encrypts the message" },
          { id: "d", text: "It has no real effect — keys are purely cosmetic" },
        ]}
        correctId="b"
        explanation="Kafka only guarantees ordering within a single partition. Using a consistent key for related events ensures they're routed to the same partition, and therefore processed in order relative to each other."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Diagnose the parallelism ceiling"
        hint={<p>Check the topic's partition count — a consumer group can never have more actively-consuming instances than there are partitions.</p>}
      >
        <code>inventory-service</code> runs 5 instances in the same consumer group, but only 3 of them ever seem to
        process messages — the other 2 sit idle. What's the most likely explanation, given what this lesson covered?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why does 'at-least-once' delivery specifically require your consumer logic to be idempotent?"
        answer={
          <p>
            At-least-once means Kafka guarantees a message will be delivered, but under certain failure scenarios —
            a consumer crashing after processing a message but before committing its offset, for instance — the same
            message can be redelivered and processed again. If <code>reserveStock</code> isn't idempotent, that
            redelivery double-reserves stock for the same order, a real business bug, not just a theoretical
            edge case. Making the operation idempotent — typically by recording which event IDs have already been
            successfully processed and skipping ones seen before — means a duplicate delivery is harmless regardless
            of how or why it happened, rather than needing to prevent duplicates from ever occurring in the first
            place, which Kafka's delivery model doesn't actually guarantee.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "A topic is a named event stream; producers write to it, consumers read from it independently.",
          "Ordering is only guaranteed within a single partition — the message key determines which partition a message lands on.",
          "A consumer group splits a topic's partitions across its instances — partition count caps real parallelism.",
          "Kafka's default delivery guarantee is at-least-once — consumer logic must be idempotent to handle duplicates safely.",
          "A dead-letter topic prevents one permanently failing message from blocking everything behind it in a partition.",
        ]}
      />
    </>
  )
}
