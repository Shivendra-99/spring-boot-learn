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

const eurekaServer = `@SpringBootApplication
@EnableEurekaServer
public class DiscoveryServerApplication {
    public static void main(String[] args) {
        SpringApplication.run(DiscoveryServerApplication.class, args);
    }
}`

const eurekaClient = `# inventory-service/application.properties
spring.application.name=inventory-service
eureka.client.service-url.defaultZone=http://localhost:8761/eureka/

# Registers itself under the name "inventory-service" —
# not a fixed host and port, which could change on every restart.`

const discoveryAwareCall = `@Configuration
public class RestClientConfig {

    @Bean
    @LoadBalanced   // makes this RestClient discovery-aware
    public RestClient.Builder loadBalancedRestClientBuilder() {
        return RestClient.builder();
    }
}

@Service
public class InventoryClient {

    private final RestClient restClient;

    public InventoryClient(RestClient.Builder builder) {
        // "inventory-service" is a LOGICAL name, resolved via Eureka —
        // never a literal IP or hostname.
        this.restClient = builder.baseUrl("http://inventory-service").build();
    }
}`

const registrySteps: FlowStep[] = [
  { id: "register", label: "1. Instance registers itself", detail: "On startup, inventory-service tells Eureka: \"I'm inventory-service, reachable at 10.0.4.12:8080.\"", icon: undefined },
  { id: "heartbeat", label: "2. Regular heartbeats", detail: "Every 30 seconds (by default), the instance pings Eureka to say \"I'm still alive.\"", icon: undefined },
  { id: "lookup", label: "3. Another service asks Eureka", detail: "order-service asks: \"who's currently running as inventory-service?\"", icon: undefined },
  { id: "route", label: "4. Eureka returns live instances", detail: "Eureka answers with every instance that's sent a recent heartbeat — dead ones are automatically excluded after missed heartbeats.", icon: undefined, tone: "success" },
]

export default function ServiceDiscoveryLesson() {
  return (
    <>
      <p>
        In a container-orchestrated deployment, an instance's IP address is genuinely temporary — it can be
        rescheduled onto a different machine, scaled up or down, or replaced after a crash, all without warning.
        Hardcoding <code>http://10.0.4.12:8080</code> anywhere breaks the moment that instance is gone.
      </p>

      <h2>A registry that instances check into</h2>
      <p>
        <strong>Eureka</strong> is Spring Cloud's service registry — a small, focused server that instances register
        themselves with on startup, and that other services query by logical name instead of a fixed address.
      </p>
      <CodeBlock filename="DiscoveryServerApplication.java" code={eurekaServer} />
      <CodeBlock language="properties" filename="inventory-service/application.properties" code={eurekaClient} />

      <AnalogyCard title="Service discovery is calling a company's main line, not memorizing an employee's cell number.">
        Memorizing a specific person's cell number breaks the moment they change numbers or leave the company.
        Calling the company's main line and asking for "whoever's currently handling inventory" always reaches the
        right, currently-employed person — the underlying number can change entirely without anyone who calls the
        main line needing to know.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Instead of hardcoding another service's address, you ask a registry "who's currently running as inventory-service?" and it tells you.</p>}
        developer={
          <p>
            <code>@EnableEurekaServer</code> turns a Spring Boot app into a registry. A client registers under its{" "}
            <code>spring.application.name</code> and sends periodic heartbeats; other services look it up by that
            same logical name via a <code>@LoadBalanced</code> HTTP client, which resolves the name to a live
            instance's actual address at call time.
          </p>
        }
        interview={
          <p>
            Eureka's default self-preservation and lease-expiration behavior is a deliberate tradeoff toward
            availability over strict consistency — under a network partition, Eureka would rather keep serving
            possibly-stale registry data (including instances that may have actually died) than return an empty
            registry and break every service depending on it. This is a real design choice worth understanding, not
            a bug: a stale entry returning a failed call is generally considered more recoverable (via retries and
            circuit breakers, next lesson) than the discovery layer itself becoming unavailable.
          </p>
        }
      />

      <h2>Calling by name, not by address</h2>
      <CodeBlock filename="RestClientConfig.java + InventoryClient.java" code={discoveryAwareCall} />
      <StepFlowDiagram title="How a lookup actually resolves" steps={registrySteps} autoPlayMs={1700} />

      <Callout variant="tip">
        <code>@LoadBalanced</code> does double duty: it resolves the logical service name to a real address via
        Eureka, and — when multiple instances are registered under the same name — spreads calls across all of them,
        giving you client-side load balancing essentially for free.
      </Callout>

      <h2>Health checks and dead instances</h2>
      <p>
        Eureka doesn't just take an instance's word that it's alive forever — an instance that stops sending
        heartbeats is eventually evicted from the registry, so lookups stop returning it. This is why the heartbeat
        interval and eviction timeout matter: too aggressive, and a briefly slow (but fine) instance gets wrongly
        evicted; too lax, and a genuinely dead instance keeps receiving traffic for longer than necessary.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="hardcoding a service's address instead of its logical name"
        wrong={`restClient.get().uri("http://10.0.4.12:8080/stock/{sku}", sku)...`}
        right={`restClient.get().uri("http://inventory-service/stock/{sku}", sku)...\n// resolved via Eureka + @LoadBalanced, not a literal address`}
        explanation={
          <p>
            A hardcoded address defeats the entire point of a registry — the moment that specific instance is
            replaced, rescheduled, or scaled, every caller with the address baked in breaks, with no way to recover
            short of a code change and redeploy.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What does @LoadBalanced actually add to a RestClient.Builder in a service-discovery setup?"
        options={[
          { id: "a", text: "It encrypts the traffic" },
          { id: "b", text: "It resolves a logical service name to a live instance's real address, spreading calls across multiple instances" },
          { id: "c", text: "It retries failed requests automatically" },
          { id: "d", text: "It caches responses" },
        ]}
        correctId="b"
        explanation="@LoadBalanced makes the client discovery-aware — it looks up the logical service name via Eureka at call time and, when multiple instances are registered, distributes calls across them."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Diagnose failed calls after a deployment"
        hint={<p>Check whether the calling service still has the old instance's IP address hardcoded somewhere, instead of using the logical service name through a discovery-aware client.</p>}
      >
        After redeploying <code>inventory-service</code> to new instances, <code>order-service</code> starts failing
        every call to it with connection errors. What configuration mistake, based on this lesson, is the most
        likely cause?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why might a service registry favor availability over strict consistency during a network partition?"
        answer={
          <p>
            The alternative — refusing to answer a lookup at all unless the registry can guarantee its data is
            perfectly current — would mean a temporary network hiccup between parts of the registry cluster takes
            down service-to-service communication across the entire system, which is a far more severe and
            widespread failure than one caller occasionally getting a stale (possibly dead) instance back. A stale
            entry is a recoverable problem: the calling service's own resilience patterns — retries, circuit
            breakers, timeouts, all covered next lesson — handle a failed call to a dead instance gracefully. A
            registry that goes fully unavailable during a partition has no such recovery path; every dependent
            service loses discovery entirely. This is the same availability-over-consistency tradeoff that shows up
            broadly across distributed systems design, not something unique to Eureka.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "A service registry (Eureka) lets services find each other by logical name instead of hardcoded addresses.",
          "Instances register on startup and send periodic heartbeats; missed heartbeats eventually evict a dead instance.",
          "@LoadBalanced resolves a logical service name to a live instance and distributes calls across multiple instances.",
          "Eureka favors availability over strict consistency during a partition — a stale entry is more recoverable than no registry at all.",
          "Hardcoding an instance's actual address defeats the entire purpose of using a registry.",
        ]}
      />
    </>
  )
}
