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

const gatewayRoutes = `spring:
  cloud:
    gateway:
      routes:
        - id: orders
          uri: lb://order-service          # "lb://" = load-balanced via Eureka
          predicates:
            - Path=/api/orders/**
          filters:
            - StripPrefix=1

        - id: inventory
          uri: lb://inventory-service
          predicates:
            - Path=/api/inventory/**
          filters:
            - StripPrefix=1`

const authFilter = `@Component
public class AuthGatewayFilterFactory extends AbstractGatewayFilterFactory<Object> {

    @Override
    public GatewayFilter apply(Object config) {
        return (exchange, chain) -> {
            String token = exchange.getRequest().getHeaders().getFirst("Authorization");
            if (token == null || !tokenService.isValid(token)) {
                exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
                return exchange.getResponse().setComplete();
            }
            return chain.filter(exchange); // valid — let it through to the real service
        };
    }
}`

const gatewaySteps: FlowStep[] = [
  { id: "arrive", label: "1. Client calls the gateway", detail: "GET /api/orders/42 hits the gateway — the only address the client actually knows about.", icon: undefined },
  { id: "match", label: "2. A route matches", detail: "The /api/orders/** predicate matches, selecting the \"orders\" route pointing at order-service.", icon: undefined },
  { id: "filter", label: "3. Filters run", detail: "The auth filter checks the token; StripPrefix removes /api before forwarding, since order-service doesn't expect that prefix itself.", icon: undefined },
  { id: "forward", label: "4. Forwarded to a real instance", detail: "lb:// resolves order-service via Eureka, exactly like the @LoadBalanced client from the previous lesson.", icon: undefined, tone: "success" },
]

export default function ApiGatewayLesson() {
  return (
    <>
      <p>
        A client of ten different services shouldn't need to know ten different addresses, or repeat the same
        authentication check against ten different services independently. An API Gateway is the single front door
        every external request passes through first.
      </p>

      <h2>Routes, predicates, and filters</h2>
      <p>
        Spring Cloud Gateway is configured declaratively: a <strong>route</strong> matches incoming requests using
        one or more <strong>predicates</strong> (path, header, method — anything about the request), and applies{" "}
        <strong>filters</strong> before forwarding it on.
      </p>
      <CodeBlock language="yaml" filename="application.yml" code={gatewayRoutes} />

      <AnalogyCard title="An API Gateway is a hotel concierge, not a hallway with ten unmarked doors.">
        Ten unmarked doors down a hallway means every guest needs to already know which door leads where, and
        nothing stops them from wandering into the staff-only ones. A concierge desk is the one place every guest
        checks in — verifying who they are once, then directing them to exactly the right room, without the guest
        ever needing to know the building's actual internal layout.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>An API Gateway is one address clients call, which then routes each request to the right internal service — handling things like auth and rate limiting in one place instead of repeating them everywhere.</p>}
        developer={
          <p>
            Routes are matched by predicates (most commonly path-based) and can apply filters — header
            manipulation, path rewriting, rate limiting, authentication — before forwarding. A <code>lb://</code>{" "}
            URI scheme integrates directly with service discovery, resolving a logical service name to a live
            instance exactly like the <code>@LoadBalanced</code> client from the previous lesson.
          </p>
        }
        interview={
          <p>
            Spring Cloud Gateway is built on Project Reactor and Spring WebFlux — the same non-blocking model from
            the Calling Other APIs lesson's discussion of <code>WebClient</code> — because a gateway sits in the
            request path of literally every call to every service behind it, making non-blocking I/O a genuinely
            important property here specifically, not just a nice-to-have. A blocking gateway implementation would
            tie up a thread for the full duration of every proxied request across the entire system.
          </p>
        }
      />

      <h2>Centralizing cross-cutting concerns</h2>
      <CodeBlock filename="AuthGatewayFilterFactory.java" code={authFilter} />
      <StepFlowDiagram title="A request through the gateway" steps={gatewaySteps} autoPlayMs={1700} />

      <Callout variant="tip">
        Checking authentication once at the gateway, rather than reimplementing it identically in every downstream
        service, is the single biggest practical win of centralizing it here — one place to get it right, one place
        to update if the auth mechanism changes.
      </Callout>

      <h2>What a gateway shouldn't become</h2>
      <Callout variant="warning" title="Business logic belongs in services, not gateway filters">
        It's tempting to keep adding filters — a discount calculation, a data transformation specific to one
        client — until the gateway quietly becomes a service of its own, with business logic no team clearly owns.
        The gateway's job is routing, cross-cutting concerns (auth, rate limiting, logging), and simple request
        shaping — not domain logic that belongs inside a specific service.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="a route with no matching predicate order, catching requests meant for another service"
        wrong={`routes:\n  - id: catch-all\n    uri: lb://order-service\n    predicates:\n      - Path=/api/**        # matches EVERYTHING, including /api/inventory/**`}
        right={`routes:\n  - id: orders\n    uri: lb://order-service\n    predicates:\n      - Path=/api/orders/**   # specific, matches only what it should`}
        explanation={
          <p>
            A broad predicate like <code>/api/**</code> matches every request under that prefix, including ones
            meant for a different service entirely — the same first-match-wins ordering concern from Spring
            Security's <code>authorizeHttpRequests</code>, applied here to gateway routes instead.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why does it matter that Spring Cloud Gateway is built on a non-blocking foundation?"
        options={[
          { id: "a", text: "It doesn't matter — blocking and non-blocking perform identically here" },
          { id: "b", text: "The gateway sits in the path of every request to every service, so a blocking implementation would tie up a thread for each one" },
          { id: "c", text: "Non-blocking is required for any Spring Cloud component" },
          { id: "d", text: "It only affects the gateway's own internal logging" },
        ]}
        correctId="b"
        explanation="Because the gateway proxies every single request to every service behind it, a blocking model would hold a thread for the full round-trip duration of each one — at the gateway's scale, non-blocking I/O has a much larger practical impact than in an individual service."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Route two new services"
        hint={<p>Two separate route entries, each with its own id, a Path predicate scoped to that service's prefix, and lb://payment-service / lb://shipping-service as the uri.</p>}
      >
        Add gateway routes for a new <code>payment-service</code> (handling <code>/api/payments/**</code>) and{" "}
        <code>shipping-service</code> (handling <code>/api/shipping/**</code>), following the pattern from the
        example above.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What's the risk of putting substantial business logic directly into gateway filters?"
        answer={
          <p>
            It undermines the entire point of splitting into services with clear ownership boundaries. If a discount
            calculation or a data transformation specific to one domain lives in a gateway filter instead of the
            owning service, no team clearly owns that logic, it's invisible to anyone looking only at the service's
            own codebase, and it becomes a single point where unrelated concerns from multiple services accumulate
            over time — effectively recreating the "distributed monolith" problem from the first lesson in this
            module, just relocated into the gateway instead of avoided. The gateway should stay focused on routing
            and genuinely cross-cutting concerns — authentication, rate limiting, logging — that apply uniformly
            regardless of which service is being called.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "An API Gateway is the single entry point clients call, routing requests to the right service internally.",
          "Routes match requests via predicates (commonly path-based) and apply filters before forwarding.",
          "lb:// integrates directly with service discovery, exactly like the @LoadBalanced client from the previous lesson.",
          "Centralizing auth, rate limiting, and logging at the gateway avoids reimplementing them in every service.",
          "Business logic belongs in the owning service, not accumulated in gateway filters over time.",
        ]}
      />
    </>
  )
}
