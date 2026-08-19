import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

export default function MicroservicesIntroLesson() {
  return (
    <>
      <p>
        Everything so far in this course has lived inside one deployable application — one JAR, one database
        connection pool, one process. Splitting that into several independently deployable services solves real
        problems, and creates several new ones the monolith never had. This lesson is about naming both, honestly.
      </p>

      <h2>What a monolith actually gives you for free</h2>
      <p>
        A single Spring Boot application gets several things without any effort: a method call to another part of
        the codebase is just a method call — fast, reliable, and either it fully completes or the whole app crashes
        together. A database transaction can span data touched by "different features" because it's all the same
        database. Deploying is one artifact, one health check, one thing to monitor.
      </p>

      <AnalogyCard title="A monolith is one large kitchen; microservices are a row of food trucks that have to coordinate an order.">
        One kitchen means every dish is prepared by cooks standing next to each other, sharing the same pantry —
        coordination is basically free. A row of food trucks, each responsible for one dish, means a single order
        now involves radio calls between trucks, and any one truck running out of an ingredient affects the whole
        order. You gain the ability to staff, scale, and update each truck independently — at the cost of every
        interaction between them now needing to be explicit and handled.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Splitting one big application into several smaller, independently deployable services makes each piece simpler on its own, but makes the pieces talking to each other harder.</p>}
        developer={
          <p>
            A method call within a monolith becomes a network call between services — subject to latency, timeouts,
            and partial failure in ways an in-process call structurally isn't. A single ACID database transaction
            spanning "the order" and "the inventory" isn't available once those live in separate services with
            separate databases; consistency across them has to be handled explicitly, often via the event-driven
            patterns from the previous module.
          </p>
        }
        interview={
          <p>
            The specific failure modes microservices introduce are well-studied under the umbrella of "the
            fallacies of distributed computing" — assumptions like "the network is reliable" or "latency is zero"
            that hold (or are at least invisible) inside a monolith's process boundary, and simply don't hold once
            calls cross the network. Every one of the remaining lessons in this module — service discovery, circuit
            breakers, an API gateway — exists specifically to manage one or more of those fallacies once you've
            actually split a system apart.
          </p>
        }
      />

      <h2>The "distributed monolith" trap</h2>
      <Callout variant="warning" title="Splitting along technical layers, not business capabilities, is a common mistake">
        Splitting into a "controller service," a "business logic service," and a "database service" doesn't actually
        decouple anything — every request still has to hit all three in sequence, now over the network instead of in
        memory, with none of microservices' actual benefits (independent deployability, independent scaling) and all
        of the added latency and failure surface. Services should be split along business capability boundaries —
        "orders," "inventory," "payments" — each one owning its own data and deployable independently of the others.
      </Callout>

      <h2>What Spring Cloud actually provides</h2>
      <p>
        The rest of this module covers the specific pieces Spring Cloud offers for the problems splitting a system
        creates: a <strong>Config Server</strong> for centralized configuration across many services,{" "}
        <strong>service discovery</strong> so services can find each other without hardcoded addresses, an{" "}
        <strong>API Gateway</strong> as a single front door, and <strong>resilience patterns</strong> (circuit
        breakers, retries) to stop one failing service from taking the rest down with it.
      </p>

      <h2>When to actually make the split</h2>
      <p>
        There's no universal threshold, but a genuinely useful signal is organizational, not technical: microservices
        pay off most clearly once separate teams need to deploy independently, on their own schedule, without
        coordinating a shared release. A single small team building a single product very often ships faster and
        simpler as a well-organized monolith — the ability to split later, once a real boundary and a real need for
        it emerges, is usually more valuable than guessing at the boundaries up front.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="splitting services along technical layers instead of business capabilities"
        wrong={`order-controller-service\norder-business-logic-service\norder-database-service\n\n// Every request still touches all three, now over the network`}
        right={`order-service      (owns orders end to end)\ninventory-service  (owns inventory end to end)\npayment-service    (owns payments end to end)`}
        explanation={
          <p>
            A split by technical layer creates services that can never be deployed or scaled independently of each
            other, since a single business operation always needs all of them together — all the network overhead
            of microservices, none of the actual benefit.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What specifically becomes harder once a single business operation spans two separate services with separate databases?"
        options={[
          { id: "a", text: "Nothing — it works exactly the same as within one application" },
          { id: "b", text: "Maintaining consistency across them, since a single ACID transaction can no longer span both" },
          { id: "c", text: "Only the deployment process" },
          { id: "d", text: "Only the user interface" },
        ]}
        correctId="b"
        explanation="A single database transaction can no longer span data owned by two separate services. Consistency across them has to be handled explicitly — often through the event-driven patterns from the Messaging module — rather than relying on a single ACID transaction."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Spot the technical-layer split"
        hint={<p>Ask: does each proposed service own a complete business capability end to end, or just one technical stage of every request?</p>}
      >
        A team proposes splitting their app into a <code>validation-service</code>, a{" "}
        <code>processing-service</code>, and a <code>persistence-service</code>. Based on this lesson, what's the
        likely problem with that split?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What's a concrete example of something a monolith gets 'for free' that a microservices architecture has to solve explicitly?"
        answer={
          <p>
            A single database transaction spanning multiple concerns is the clearest one. In a monolith, placing an
            order and decreasing inventory can happen inside one <code>@Transactional</code> method — either both
            succeed or both roll back together, guaranteed by the database itself. Split into an{" "}
            <code>order-service</code> and an <code>inventory-service</code>, each with its own database, that
            guarantee is gone: a network call can fail after the order is saved but before inventory is decreased,
            leaving the system in an inconsistent state unless something explicitly handles that case — commonly, an
            event-driven pattern (from the Messaging module) with compensating actions, sometimes called a saga.
            This isn't a minor detail; it's one of the central engineering problems microservices architectures have
            to solve that a monolith simply never encounters.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "A monolith gets fast in-process calls and single-transaction consistency for free — microservices trade both away.",
          "Split along business capabilities that own their own data, not along technical layers everyone still has to traverse.",
          "The rest of this module — config server, discovery, gateway, resilience — exists to manage the problems the split creates.",
          "Independent team deployment cadence is a stronger signal to split than technical purity alone.",
          "A well-organized monolith is often the right choice until a real organizational need for independent deployability shows up.",
        ]}
      />
    </>
  )
}
