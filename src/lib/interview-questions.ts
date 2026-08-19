/**
 * The standalone interview question bank powering /interview-questions.
 *
 * `answer` is a plain string rather than JSX for two reasons: it doubles as the
 * text for the FAQPage structured data, and it stays searchable. Wrap an
 * identifier in backticks to have it rendered as inline code.
 *
 * `points`, `code`, and `table` are optional extras rendered below the prose —
 * use them where a list, a snippet, or a side-by-side comparison genuinely
 * explains more than another paragraph would.
 */

export type InterviewCategory =
  | "fundamentals"
  | "di"
  | "web"
  | "data"
  | "security"
  | "practical"
  | "production"
  | "architecture"
  | "coding"

export const INTERVIEW_CATEGORIES: Record<InterviewCategory, string> = {
  fundamentals: "Fundamentals",
  di: "Dependency Injection",
  web: "Web & REST",
  data: "Data & JPA",
  security: "Security",
  practical: "Practical & Tooling",
  production: "Production & Troubleshooting",
  architecture: "System Design & Architecture",
  coding: "Coding Round",
}

export interface ComparisonTable {
  columns: [string, string]
  rows: Array<[string, string]>
}

export interface CodeSample {
  caption?: string
  snippet: string
}

export interface InterviewQuestionEntry {
  id: string
  category: InterviewCategory
  question: string
  /** the spoken answer — also used verbatim for FAQPage structured data */
  answer: string
  /** supporting bullets, shown under the prose */
  points?: string[]
  code?: CodeSample
  table?: ComparisonTable
  /** slug of the lesson that covers this in depth, if there is one */
  related?: string
}

export const interviewQuestions: InterviewQuestionEntry[] = [
  // ---------------------------------------------------------------- fundamentals
  {
    id: "what-is-spring-boot",
    category: "fundamentals",
    question: "What is Spring Boot, and how is it different from the Spring Framework?",
    answer:
      "Spring Framework is a large, general-purpose framework built around inversion of control — it can do dependency injection, web MVC, data access, security, and more, but historically required a lot of manual XML or Java configuration to wire together. Spring Boot is built on top of Spring; it doesn't replace it. What it adds is opinionated auto-configuration, a set of 'starter' dependencies that pull in everything a common use case needs, and an embedded server, so you can run a production-ready app from a single `main` method with almost no boilerplate. In short: Spring gives you the building blocks, Spring Boot gives you a sensible building already assembled from them.",
    related: "what-is-spring-boot",
  },
  {
    id: "ioc-di",
    category: "fundamentals",
    question: "What is Inversion of Control, and how does Dependency Injection implement it?",
    answer:
      "Inversion of Control is a principle where a class no longer controls the creation of the objects it depends on — that responsibility is handed to an external container. Dependency Injection is the specific technique Spring uses to implement IoC: instead of a class calling `new` on its collaborators, it declares what it needs (usually through its constructor), and the Spring container looks up or creates those objects and passes them in. The payoff is that classes become easier to test (you can inject a mock instead of a real dependency) and easier to reconfigure (swap an implementation without touching the class that uses it).",
    points: [
      "Without DI: a class constructs its own dependencies with `new`, hardcoding the concrete implementation",
      "With DI: a class declares a dependency (usually via constructor parameters), and the container supplies it",
      "The container is the Spring ApplicationContext — it owns object creation and lifecycle",
    ],
    related: "inversion-of-control",
  },
  {
    id: "what-is-a-bean",
    category: "fundamentals",
    question: "What is a 'bean' in Spring?",
    answer:
      "A bean is simply an object that the Spring IoC container instantiates, configures, wires up, and manages for the lifetime of the application — as opposed to an object you create yourself with `new`. Any class annotated `@Component` (or one of its specializations like `@Service`, `@Repository`, or `@Controller`), or any object returned from a `@Bean`-annotated method inside a `@Configuration` class, becomes a bean. Once it's a bean, it lives in the ApplicationContext and Spring can inject it into any other bean that asks for it.",
    related: "beans-and-context",
  },
  {
    id: "component-vs-service-vs-repository",
    category: "fundamentals",
    question: "What's the difference between @Component, @Service, and @Repository?",
    answer:
      "Functionally, all three do the same thing: they mark a class as a Spring-managed bean, and component scanning will pick up all of them identically. The difference is purely semantic, aimed at humans and tooling rather than the container. `@Component` is the generic stereotype. `@Service` signals a class holds business logic. `@Repository` signals a class handles data access — and it carries one real behavioral difference: Spring wraps repository beans so that platform-specific database exceptions get translated into Spring's unified `DataAccessException` hierarchy, so callers don't need to catch a vendor-specific exception type.",
    table: {
      columns: ["Annotation", "Intended use"],
      rows: [
        ["@Component", "Generic Spring-managed bean, no specific role"],
        ["@Service", "Business/service layer logic"],
        ["@Repository", "Data access layer — also gets exception translation"],
        ["@Controller / @RestController", "Web layer — handles HTTP requests"],
      ],
    },
    related: "spring-annotations",
  },
  {
    id: "constructor-vs-field-injection",
    category: "di",
    question: "Why is constructor injection preferred over field injection?",
    answer:
      "Constructor injection makes dependencies explicit and immutable: you can see everything a class needs by reading its constructor signature, the fields can be declared `final`, and it's impossible to construct the object in a half-wired state. Field injection (`@Autowired` directly on a field) hides the dependency list, prevents the field from being `final`, and — critically — makes the class much harder to unit test, since you can't construct it in a test without going through Spring's reflection-based injection or a test-only workaround. Constructor injection also surfaces circular dependencies immediately as a startup failure, rather than letting them slip through with lazy field injection.",
    code: {
      caption: "Field injection (avoid) vs constructor injection (prefer)",
      snippet: `// Field injection — hides the dependency, hard to test
@Service
public class OrderService {
    @Autowired
    private PaymentClient paymentClient;
}

// Constructor injection — explicit, immutable, testable
@Service
public class OrderService {
    private final PaymentClient paymentClient;

    public OrderService(PaymentClient paymentClient) {
        this.paymentClient = paymentClient;
    }
}`,
    },
    related: "inversion-of-control",
  },
  {
    id: "bean-scopes",
    category: "fundamentals",
    question: "What bean scopes does Spring support, and what's the default?",
    answer:
      "The default scope is `singleton` — the container creates exactly one instance of the bean and hands out the same instance to every class that injects it. `prototype` creates a brand-new instance every time it's requested. Web applications add three more: `request` (one instance per HTTP request), `session` (one per HTTP session), and `application` (one per ServletContext, effectively another singleton). In practice, the vast majority of Spring beans — services, repositories, controllers — stay at the singleton default; the other scopes are for narrower, more specific cases.",
    related: "beans-and-context",
  },
  {
    id: "auto-configuration-explained",
    category: "fundamentals",
    question: "How does Spring Boot's auto-configuration actually decide what to configure?",
    answer:
      "Every starter you add to the classpath brings along auto-configuration classes, each guarded by conditional annotations like `@ConditionalOnClass`, `@ConditionalOnMissingBean`, and `@ConditionalOnProperty`. At startup, Spring Boot evaluates every candidate auto-configuration class against those conditions: if the relevant classes are on the classpath and you haven't already defined your own bean of that type, the auto-configuration kicks in and registers sensible default beans for you. The moment you define your own bean of a given type, `@ConditionalOnMissingBean` backs off and your bean wins — auto-configuration is designed to get out of your way as soon as you take over.",
    related: "auto-configuration",
  },
  {
    id: "properties-vs-yaml",
    category: "fundamentals",
    question: "application.properties vs application.yml — does it matter which you use?",
    answer:
      "Functionally they configure exactly the same things — Spring Boot reads either into the same underlying `Environment`. The difference is purely syntactic: `.properties` is flat key-value pairs, while `.yml` supports nesting, which reads better once you have deeply structured configuration (like a list of items or several related settings grouped together) and avoids repeating a long common prefix on every line. YAML is pickier about syntax (indentation-sensitive, no tabs), and you can't use `&`, `${...}`-style placeholders quite as freely in a couple of edge cases. Most teams pick one and stay consistent; YAML tends to win once configuration grows past a handful of properties.",
    related: "application-properties",
  },
  {
    id: "profiles-explained",
    category: "fundamentals",
    question: "What are Spring profiles, and what problem do they solve?",
    answer:
      "Profiles let you activate a different subset of configuration and beans depending on the environment the app is running in — typically dev, test, and prod — without maintaining separate codebases. You define profile-specific property files (`application-dev.properties`, `application-prod.properties`) that override or add to the base `application.properties`, and mark beans as profile-specific with `@Profile(\"dev\")`. Which profile is active is controlled by the `spring.profiles.active` property, usually set as an environment variable at deploy time. This keeps things like a local H2 database in dev and a real Postgres connection string in prod entirely out of the codebase's control flow.",
    related: "profiles",
  },

  // ---------------------------------------------------------------- web
  {
    id: "restcontroller-vs-controller",
    category: "web",
    question: "What's the difference between @Controller and @RestController?",
    answer:
      "`@RestController` is a convenience annotation that combines `@Controller` and `@ResponseBody`. A plain `@Controller` method's return value is normally treated as the name of a view template to render (server-side HTML rendering). `@ResponseBody` changes that: instead of resolving a view, the return value is serialized directly into the HTTP response body — typically as JSON, via Jackson. `@RestController` applies `@ResponseBody` to every method in the class, which is why REST APIs almost always use it instead of stacking both annotations by hand.",
  },
  {
    id: "responseentity",
    category: "web",
    question: "Why use ResponseEntity instead of just returning the object directly?",
    answer:
      "Returning a plain object from a controller method always responds with a 200 status and whatever default headers Spring sets. `ResponseEntity<T>` wraps the body together with an explicit HTTP status code and any headers you want to set — which matters the moment your API needs to return a 201 Created with a Location header after creating a resource, a 404 when something isn't found, or a 204 with no body for a successful delete. It's the difference between an API that always says 'OK' and one that actually communicates what happened.",
    code: {
      caption: "Returning a proper status code and header on create",
      snippet: `@PostMapping("/users")
public ResponseEntity<UserDto> createUser(@RequestBody @Valid CreateUserRequest req) {
    UserDto created = userService.create(req);
    URI location = URI.create("/users/" + created.id());
    return ResponseEntity.created(location).body(created);
}`,
    },
  },
  {
    id: "dto-vs-entity",
    category: "web",
    question: "Why not just return your JPA @Entity classes directly from a REST controller?",
    answer:
      "It's tempting because it's less code, but it couples your public API contract to your database schema — renaming a column or adding a lazy relationship now silently changes or breaks your API. Serializing a lazy-loaded JPA entity outside of a transaction can also throw a `LazyInitializationException`, or accidentally trigger extra queries when Jackson touches a lazy collection. A DTO (Data Transfer Object) is a plain object shaped exactly for the API response, decoupled from persistence concerns — you map entities to DTOs in the service layer, and the two can evolve independently.",
  },
  {
    id: "controlleradvice",
    category: "web",
    question: "How does @ControllerAdvice with @ExceptionHandler work?",
    answer:
      "`@ExceptionHandler` on a method inside a controller catches exceptions thrown by that controller's own handler methods and lets you convert them into a proper HTTP response instead of a generic 500. `@ControllerAdvice` (or `@RestControllerAdvice`, which adds `@ResponseBody`) applies that same idea globally: it's a single class whose `@ExceptionHandler` methods catch exceptions thrown from *any* controller in the application. This is how most Spring Boot APIs implement centralized, consistent error responses instead of repeating try/catch logic in every controller.",
    related: "exception-handling",
  },

  // ---------------------------------------------------------------- data
  {
    id: "jpa-repository-magic",
    category: "data",
    question: "How does Spring Data JPA implement a repository interface with no code in it?",
    answer:
      "At startup, Spring Data JPA scans for interfaces that extend `JpaRepository` (or its parents), and generates a dynamic proxy implementation for each one at runtime — you never write an implementing class. For the standard methods (`save`, `findById`, `findAll`, `delete`, ...), the proxy delegates to a shared implementation backed by the JPA `EntityManager`. For custom finder methods, it parses the method name itself — `findByEmailAndActiveTrue` is parsed into a query filtering on `email` and `active = true` — and builds the corresponding JPQL query at startup, failing fast if the method name doesn't parse against your entity's fields.",
    related: "intro-spring-data-jpa",
  },
  {
    id: "n-plus-one",
    category: "data",
    question: "What is the N+1 query problem, and how do you fix it?",
    answer:
      "It happens when you fetch a list of N entities, then access a lazy-loaded association on each one — Hibernate issues one query for the initial list, then N additional queries, one per entity, to fetch each association separately. The fix is to tell Hibernate up front that you'll need the association, so it fetches everything in one query instead: a JPQL `JOIN FETCH`, a `@EntityGraph` on the repository method, or in some cases switching the association to eager loading (used sparingly, since eager-by-default has its own cost). The key is recognizing the symptom — a suspiciously large number of near-identical queries in the log for what should be one page load.",
    points: [
      "`JOIN FETCH` in a `@Query`: one explicit JPQL query loads the parent and the association together — use `DISTINCT` with a `OneToMany` join to avoid duplicate parent rows",
      "`@EntityGraph(attributePaths = {\"items\"})`: same effect, without hand-writing JPQL — lets a query opt into eager loading without changing the entity's own default fetch type",
      "A projection interface (returning only the fields a screen actually needs) avoids loading the full entity graph at all, cutting memory and serialization cost when most columns aren't needed",
    ],
    related: "entities-relationships",
  },
  {
    id: "transactional-self-invocation",
    category: "data",
    question: "Why doesn't @Transactional work when a method calls another method on the same class?",
    answer:
      "`@Transactional` (like most Spring annotations that add behavior) works by wrapping the bean in a proxy — the proxy intercepts calls to the method, opens a transaction, calls the real method, then commits or rolls back. That interception only happens on calls that go *through the proxy*, i.e. calls coming from another bean. If a method on the same class calls another `@Transactional` method directly (`this.otherMethod()`), that's a plain Java method call that never touches the proxy, so the transactional behavior is silently skipped. The usual fix is to move the inner method into a separate bean and inject it, so the call goes through the proxy.",
    related: "transactions",
  },

  // ---------------------------------------------------------------- security
  {
    id: "authentication-vs-authorization",
    category: "security",
    question: "What's the difference between authentication and authorization?",
    answer:
      "Authentication answers 'who are you?' — verifying an identity, typically by checking a password, a token, or a certificate. Authorization answers 'what are you allowed to do?' — once Spring Security knows who you are, it checks whether that identity has the role or permission required for the specific resource or action being requested. In Spring Security terms, authentication produces an `Authentication` object (holding the principal and their granted authorities); authorization is the access-control decision made by comparing those authorities against a rule, like `@PreAuthorize(\"hasRole('ADMIN')\")` or a URL matcher in the security filter chain.",
    related: "spring-security-basics",
  },
  {
    id: "jwt-explained",
    category: "security",
    question: "How does JWT-based authentication work in a Spring Boot API?",
    answer:
      "On successful login, the server creates a JSON Web Token — a signed, self-contained blob containing claims like the user's ID and roles — and returns it to the client. The client stores it and sends it back on every subsequent request, usually in an `Authorization: Bearer <token>` header. A custom filter placed early in Spring Security's filter chain reads that header, verifies the token's signature (proving it wasn't tampered with) and expiry, and if valid, builds an `Authentication` object and sets it on the `SecurityContext` for that request. Because the token itself carries everything needed to verify the user, the server doesn't need to keep any session state — which is exactly what makes JWT auth a natural fit for stateless REST APIs.",
    related: "jwt-authentication",
  },
  {
    id: "cors-explained",
    category: "security",
    question: "What actually causes a CORS error, and how do you fix it properly?",
    answer:
      "CORS errors are enforced by the *browser*, not the server — when JavaScript running on one origin (say `localhost:3000`) tries to call an API on a different origin (`localhost:8080`), the browser blocks the response unless the server explicitly said, via response headers, that the calling origin is allowed. The fix is never to disable it or blindly allow `*` in production; it's to configure Spring Security's CORS support (or a `WebMvcConfigurer` `addCorsMappings`) with the actual origins, methods, and headers your frontend legitimately needs. A common mistake is confusing this with CSRF — they're unrelated mechanisms protecting against different problems.",
    related: "cors-csrf",
  },

  // ---------------------------------------------------------------- practical
  {
    id: "jar-fat-jar",
    category: "practical",
    question: "What is a Spring Boot 'fat jar', and why does it not need an external server?",
    answer:
      "A normal Java jar contains just your compiled classes and expects its dependencies (and a server, for a web app) to be provided separately at runtime. Spring Boot's Maven/Gradle plugin instead builds an executable 'fat jar' (or 'uber jar') that bundles your code, every dependency, and an embedded servlet container — Tomcat by default — all inside one file. Running `java -jar app.jar` starts that embedded server directly, which is exactly why a Spring Boot app doesn't need a separately installed Tomcat or WildFly to run: the server ships inside the artifact.",
    related: "building-packaging",
  },
  {
    id: "actuator-purpose",
    category: "practical",
    question: "What does Spring Boot Actuator give you, and why is it usually locked down before production?",
    answer:
      "Actuator adds a set of production-ready endpoints for operating a running application: `/actuator/health` for liveness/readiness checks, `/actuator/metrics` for JVM and application metrics, `/actuator/env` for the effective configuration, and several more — most of it requiring zero code beyond adding the starter. The reason it's locked down is that several of those endpoints leak real operational detail (environment variables, configuration values, thread dumps) that's extremely useful to an operator and extremely useful to an attacker in equal measure. In production you typically expose only `/health` publicly, and put the rest behind authentication or an internal-only network path.",
    related: "actuator-monitoring",
  },

  // ---------------------------------------------------------------- production
  {
    id: "works-locally-fails-in-prod",
    category: "production",
    question: "A service works perfectly on your laptop but fails right after deploying to production — how do you approach it?",
    answer:
      "I start with application logs and configuration, not the code — most \"works locally, fails in prod\" incidents trace back to environment differences, not a real bug. The usual suspects: the wrong Spring profile is active (dev config running in prod, or vice versa), the database URL/username/password point at a local instance instead of the real one, the production database is genuinely down or unreachable from that network, a downstream service call is failing (a 503, or a firewall blocking egress that never existed locally), or a dependency version differs between the build that ran locally and the one that got deployed. My troubleshooting order is: check which profile is actually active, diff production configuration against local, verify connectivity to the database and any downstream services, then read the actual stack trace in the logs — it almost always names the real cause directly.",
    points: [
      "Wrong active profile — dev properties (or a local H2 database) accidentally used in production",
      "Database connectivity — wrong URL/credentials, the DB server down, or a connection timeout",
      "A downstream service call failing (503 Service Unavailable, DNS/firewall differences from local)",
      "A dependency or configuration mismatch between what was tested locally and what was actually deployed",
    ],
    related: "profiles",
  },
  {
    id: "optimize-slow-app",
    category: "production",
    question: "How do you approach optimizing a slow Spring Boot application in production?",
    answer:
      "I never start by guessing and changing code — I start by measuring, using Actuator metrics and an APM tool (Dynatrace, Grafana, Datadog) to find out exactly where the time is going: is it the database, an external service call, or the application's own CPU and memory? Only once the bottleneck is identified do I look at causes specific to that layer — slow queries, missing indexes, the N+1 problem, an undersized connection pool, unpaginated result sets, or a genuinely missing cache for hot, rarely-changing data. The fix follows from the finding: add an index, restructure a query, tune HikariCP, add Redis caching, paginate a large result set, or parallelize independent downstream calls with `CompletableFuture`. The goal is that every change is justified by what the monitoring actually showed, not a hunch.",
    points: [
      "Measure first: Actuator + an APM tool to see whether it's the DB, an external call, or CPU/memory that's actually slow",
      "Database-side fixes: indexes, fixing N+1 queries, tuning the HikariCP pool size",
      "Application-side fixes: Redis caching for hot data, pagination for large result sets, parallelizing independent calls",
      "Scale horizontally once a single instance is genuinely at its limit, not before",
    ],
    related: "actuator-monitoring",
  },
  {
    id: "db-index-internals",
    category: "production",
    question: "How does adding a database index actually make a query faster?",
    answer:
      "An index builds a separate, ordered structure (typically a B-Tree) over the indexed column, so the database can locate matching rows by walking down that tree instead of scanning every row in the table. Without an index, a query like `WHERE product_name = 'Keyboard'` has to check every single row — O(n). With a B-Tree index on `product_name`, it can find the matching rows in roughly O(log n) time. The tradeoff is that every `INSERT`, `UPDATE`, or `DELETE` now has to update the index structure too, not just the table row, so indexes speed up reads at some cost to write performance. And an index only helps when a query actually filters or sorts by that column — a query with no `WHERE` clause has to read every row regardless, so an index provides no benefit there at all.",
    code: {
      caption: "Indexing a column that's frequently filtered on",
      snippet: `CREATE INDEX idx_product_name
ON product(product_name);

-- Fast now:
SELECT * FROM product WHERE product_name = 'Keyboard';

-- Unaffected by the index — no WHERE clause,
-- every row has to be read anyway:
SELECT * FROM product;`,
    },
    related: "repositories-query-methods",
  },
  {
    id: "microservice-down-behavior",
    category: "production",
    question: "What happens to the rest of the system if one of your microservices goes down?",
    answer:
      "It depends entirely on how much fault tolerance is actually built in. Without any, a dependent service calling the failed one piles up threads waiting on timeouts, which can exhaust its own thread pool and cause a cascading failure that takes down a service that was otherwise perfectly healthy. With proper resilience patterns in place, the blast radius stays contained: a circuit breaker stops calling the failing service once its failure rate crosses a threshold and returns a fallback response instead of hanging; a retry mechanism recovers automatically from short-lived blips; running multiple instances behind a load balancer routes around a single dead instance; and on Kubernetes, a crashed pod is automatically restarted or replaced based on its health checks. For asynchronous flows, a message broker like Kafka can buffer messages until the failed service comes back, so nothing is lost even during the outage.",
    points: [
      "Circuit breaker: stop calling a failing dependency and fail fast with a fallback, instead of piling up waiting threads",
      "Retry: recover automatically from a short-lived, transient failure",
      "Multiple instances behind a load balancer: traffic routes around one dead instance",
      "Kubernetes self-healing: a crashed pod is restarted or replaced automatically based on health checks",
      "Kafka (for async flows): messages queue up and are processed once the failed service recovers",
    ],
    related: "resilience-circuit-breakers",
  },
  {
    id: "distributed-transactions-across-services",
    category: "production",
    question: "How do you keep data consistent when a single business operation touches multiple microservices, each with its own database?",
    answer:
      "We avoid distributed transactions (two-phase commit) entirely — they're complex, they hurt performance, and they don't fit how independently-deployed services are supposed to work. Instead, each service manages its own local transaction with `@Transactional`, and consistency across services is eventual, achieved through asynchronous events: one service completes its own local transaction, then publishes an event; other services consume that event and run their own local transaction independently, in response. Each service stays fully consistent on its own, and the system as a whole converges to a consistent state shortly after. The one thing this requires getting right is not treating \"save to the database\" and \"publish the event\" as two independent steps — if the process crashes between them, the two can drift apart — which is exactly why patterns like the transactional outbox exist.",
    related: "spring-events",
  },
  {
    id: "hikaricp-pool-sizing",
    category: "production",
    question: "How would you size a HikariCP connection pool for production, and why not just set it very high?",
    answer:
      "The default pool size (10) is a safe starting point, not a production-tuned value — a service handling real concurrent load can genuinely need more. But the instinct to just set it very high is wrong: the database itself can only handle so many concurrent connections, and a pool that's too large across multiple instances can overwhelm it. Setting 200 connections per instance across 5 instances is 1,000 total connections hitting the database at once — enough to make Postgres itself start rejecting connections. A commonly used starting formula is `connections = (core_count * 2) + effective_spindle_count` — for a 4-core database server on SSD storage, that's roughly 10 connections per instance, not hundreds. Size it from that starting point, then tune based on actual observed contention, not a guess.",
    code: {
      caption: "A production-tuned HikariCP configuration, not the untouched default",
      snippet: `spring:
  datasource:
    hikari:
      maximum-pool-size: 20
      minimum-idle: 10
      connection-timeout: 20000
      idle-timeout: 300000`,
    },
    related: "multiple-datasources",
  },
  {
    id: "transactional-production-pitfalls",
    category: "production",
    question: "What @Transactional mistakes have you seen actually cause production incidents?",
    answer:
      "Two stand out. The first is a long-running transaction that makes a slow external call (a payment gateway, another service) while still holding a database connection open — under concurrent load, every connection in the pool ends up waiting on that same slow external call, the pool is exhausted, and every other request that needs a connection starts failing with a 503, even though the database itself is perfectly healthy. The fix is to keep the transaction scoped to only the actual database operations, and make the external call outside of it, in its own separate step. The second is putting `@Transactional` on a `private` method — Spring's transaction support works through a proxy, and a proxy can only intercept calls arriving from outside the class, so a private (or self-invoked) method's `@Transactional` is silently ignored with no error at all, which is what makes it dangerous. A smaller but easy win: mark read-only methods `@Transactional(readOnly = true)` so Hibernate skips dirty-checking on them, which is faster and uses less memory for no downside.",
    points: [
      "A transaction that holds a DB connection open across a slow external call can exhaust the entire connection pool under load",
      "@Transactional on a private (or self-invoked) method is silently ignored — no error, no warning",
      "@Transactional(readOnly = true) skips Hibernate's dirty-checking for methods that only read data",
    ],
    code: {
      caption: "Keep the transaction scoped to the DB work — call the slow external service outside it",
      snippet: `// Risky: the transaction stays open while waiting on the payment gateway
@Transactional
public Order processOrder(OrderRequest request) {
    Order order = orderRepository.save(new Order(request));
    PaymentResult result = paymentGateway.charge(request); // slow, external
    order.setPaymentId(result.getId());
    return orderRepository.save(order);
}

// Better: two short, separate transactions around the one slow call
@Transactional
public Order createPendingOrder(OrderRequest request) {
    return orderRepository.save(Order.pending(request));
}

public Order processPayment(Long orderId, PaymentDetails details) {
    PaymentResult result = paymentGateway.charge(details); // outside any transaction
    return updateOrderWithPayment(orderId, result);
}

@Transactional
public Order updateOrderWithPayment(Long orderId, PaymentResult result) {
    Order order = orderRepository.findById(orderId).orElseThrow();
    order.setPaymentId(result.getId());
    return orderRepository.save(order);
}`,
    },
    related: "transactions",
  },
  {
    id: "cacheable-without-eviction",
    category: "production",
    question: "Is @Cacheable on its own enough, or can it end up serving stale data forever?",
    answer:
      "On its own, `@Cacheable` can absolutely serve stale data forever — it only knows how to read from the cache, it has no idea when the underlying data actually changes. A concrete example: a product's price changes in the database from ₹1000 to ₹1200, but every request for that product still gets back the cached ₹1000, because nothing ever told the cache the source data changed — it stays wrong until the cache entry happens to expire or the app restarts. There are really two separate problems `@Cacheable` alone doesn't solve: staleness (the cache never learns about a write) and unbounded growth (nothing ever removes old entries, so memory keeps climbing as more distinct keys accumulate, risking an eventual `OutOfMemoryError`). The fix is two-fold — every write path needs its own cache annotation (`@CachePut` on updates, `@CacheEvict` on deletes), and a TTL should be configured so entries expire automatically even if a write path is ever missed. This is also why production systems reach for Caffeine instead of the default `ConcurrentMapCache`: Caffeine supports `expireAfterWrite` for TTL, a `maximumSize` cap to bound memory, and `recordStats()` to expose the cache's actual hit/miss ratio through Actuator.",
    points: [
      "@Cacheable alone is read-only — it never expires an entry and never notices when the source data changes",
      "@CachePut always runs the method and refreshes the cache with the fresh result — pair it with every update path",
      "@CacheEvict always runs the method and removes the entry — pair it with every delete path, forcing the next read to hit the database",
      "A TTL (expireAfterWrite) bounds staleness even if a write path is ever missed, and bounds memory growth from an ever-growing key space",
      "Caffeine over the default ConcurrentMapCache: adds TTL, a maximum size cap, and recordStats() for observable hit/miss ratios",
    ],
    code: {
      caption: "A TTL-bounded Caffeine cache, kept correct on every write path",
      snippet: `@Bean
public CacheManager cacheManager() {
    CaffeineCacheManager manager = new CaffeineCacheManager("products");
    manager.setCaffeine(Caffeine.newBuilder()
        .maximumSize(500)
        .expireAfterWrite(10, TimeUnit.MINUTES)
        .recordStats());
    return manager;
}

@CachePut(value = "products", key = "#result.id")
public Product updatePrice(Long id, BigDecimal price) {
    Product product = productRepository.findById(id).orElseThrow();
    product.setPrice(price);
    return productRepository.save(product); // cache now holds the NEW price
}

@CacheEvict(value = "products", key = "#id")
public void deleteProduct(Long id) {
    productRepository.deleteById(id); // stale entry removed, not left behind
}`,
    },
    related: "caching",
  },

  // ---------------------------------------------------------------- architecture
  {
    id: "ddd-event-driven-migration",
    category: "architecture",
    question: "Migrating a monolith to event-driven microservices with Kafka — how do you define aggregates and events, and keep events from being lost?",
    answer:
      "I'd start with an Event Storming workshop with domain experts to identify the real commands, aggregates, and domain events, rather than guessing at service boundaries from the existing code structure. Aggregates should be kept small — a single entity where possible — because a large \"god\" aggregate causes heavy optimistic-locking contention under real concurrent load, and aggregates should reference each other only by ID, never by direct object reference, which is what actually makes them extractable into separate services later. For reliability, the dangerous part is the classic \"dual write\": saving to the database, then separately calling `kafkaTemplate.send()` — if the process crashes between those two steps, the database and the event stream permanently disagree. The fix is the Transactional Outbox pattern: write the domain change and an outbox row in the same local database transaction, then use Change Data Capture (a tool like Debezium, tailing the database's own transaction log) to reliably publish that outbox row to Kafka. On the consumer side, because Kafka only guarantees at-least-once delivery, every consumer needs to be idempotent — typically by recording processed event IDs in an inbox table and skipping duplicates.",
    points: [
      "Keep aggregates small (ideally one entity) and reference other aggregates by ID only — this is what makes them extractable later",
      "Never dual-write: don't save to the DB and separately call Kafka as two independent steps",
      "Transactional Outbox + CDC (e.g. Debezium): write the DB change and an outbox row in one local transaction, then publish reliably from the transaction log",
      "Consumers must be idempotent — Kafka's delivery guarantee is at-least-once, so duplicates are expected, not exceptional",
      "Forbidden anti-patterns: synchronous service-to-service chains standing in for a real Saga, fat \"god\" events exposing a whole aggregate's internal state, and unbounded event choreography with no orchestrator for genuinely complex workflows",
    ],
    related: "kafka-integration",
  },
  {
    id: "webflux-thread-starvation",
    category: "architecture",
    question: "Under high load, a WebFlux app mixing @Async/ThreadPoolTaskExecutor with reactive chains suffers total thread starvation. Why, and how do virtual threads fix it?",
    answer:
      "WebFlux runs on Netty, which uses a very small number of event-loop threads that must never block. When a reactive chain hits a blocking call and hands it off to a traditional `@Async` method backed by a bounded `ThreadPoolTaskExecutor`, that pool and its queue can fill up almost instantly under a real traffic spike. The dangerous failure mode is what happens next: if the executor's rejection policy is `CallerRunsPolicy` (often chosen specifically to avoid dropping requests), the pool forces the *calling* thread to run the blocking task itself — and the calling thread is a Netty event-loop thread. Once enough Netty threads are stuck running blocking work, the server can no longer accept new connections at all, and the whole application appears to hang, even though most of the code is fine. Java 21 virtual threads fix the root cause: a virtual thread that hits a blocking call unmounts from its OS thread instead of pinning it, so you can have thousands of them blocked on I/O without exhausting real OS threads — enable them with `spring.threads.virtual.enabled=true`, or bridge one into a reactive chain via a `Scheduler` backed by `Executors.newVirtualThreadPerTaskExecutor()`. Virtual threads alone don't protect a downstream system with limited capacity, though — that still needs reactive back-pressure (`limitRate`, `onBackpressureDrop`) or a Resilience4j bulkhead/rate limiter in front of it.",
    related: "async-processing",
  },
  {
    id: "financial-api-contract-design",
    category: "architecture",
    question: "How do you design a REST API contract for a high-stakes system (like payments) that has to safely handle retries and concurrent updates?",
    answer:
      "Three specific mechanisms, on top of normal REST design. First, idempotency: the client generates a UUID and sends it as an `Idempotency-Key` header; the server caches the first response against that key, so a network retry of the exact same request returns the original cached result instead of processing the payment twice. Second, optimistic locking: the server returns an `ETag` representing the resource's current version, and the client must send it back as `If-Match` on an update — if it no longer matches (someone else updated it first), the server returns `412 Precondition Failed` instead of silently overwriting a concurrent change. Third, partial updates use `PATCH` with JSON Merge Patch rather than a full `PUT`, which avoids accidentally wiping fields the client didn't intend to touch. For errors, Spring Boot 3 has native support for RFC 9457 Problem Details, which gives every error response a consistent, structured shape instead of an ad hoc one per endpoint.",
    code: {
      caption: "RFC 9457 Problem Details, natively supported since Spring Boot 3",
      snippet: `@ExceptionHandler(InsufficientFundsException.class)
public ProblemDetail handleInsufficientFunds(InsufficientFundsException ex) {
    ProblemDetail problem = ProblemDetail.forStatusAndDetail(
        HttpStatus.CONFLICT,
        "The account has insufficient funds for this transaction."
    );
    problem.setTitle("Transaction Failed");
    problem.setProperty("transactionId", ex.getTransactionId());
    return problem;
}`,
    },
    related: "request-response-bodies",
  },
  {
    id: "requires-new-saga-deadlock",
    category: "architecture",
    question: "What's the risk of chaining Propagation.REQUIRES_NEW across several services to build a 'saga', and how do you mitigate it?",
    answer:
      "`REQUIRES_NEW` suspends the caller's transaction and checks out a *second* physical database connection on the same thread — so a thread calling through a chain of `REQUIRES_NEW` methods can end up holding several connections from the same pool simultaneously. Under real concurrent load, every thread can be holding one connection while waiting for its next `REQUIRES_NEW` call to get a second one from the very same, now-exhausted pool — a self-inflicted deadlock at the connection-pool level, not the database level. Separately, if concurrent transactions update shared rows in different orders, you get genuine database-level AB-BA deadlocks. Mitigations: set `hibernate.order_updates=true` (and `order_inserts=true`) so Hibernate always flushes changes in a consistent order, eliminating the AB-BA case; size the pool deliberately for the actual nested connection depth, not the default; but the real fix is recognizing this isn't a Saga at all — a genuine Saga coordinates a distributed, long-running transaction through asynchronous messaging and compensating actions (or an explicit orchestrator/state machine), not by holding open synchronous JDBC connections across service boundaries.",
    code: {
      caption: "Forcing a consistent update order to eliminate AB-BA deadlocks",
      snippet: `spring:
  jpa:
    properties:
      hibernate:
        order_inserts: true
        order_updates: true
        jdbc.batch_size: 50`,
    },
    related: "transactions",
  },
  {
    id: "audit-logging-without-latency",
    category: "architecture",
    question: "A compliance rule requires every request to be logged and cryptographically signed, without measurably slowing down a reactive API. How do you implement that?",
    answer:
      "The trap is doing the expensive work — PII redaction, cryptographic signing — directly on the request path, since that runs on one of Netty's small number of event-loop threads, which must stay unblocked. Instead, a `WebFilter` taps the request body as it streams through, copies the bytes (without consuming the original stream, so the real controller still gets it), and immediately hands the copy off to an in-memory sink — a cost measured in microseconds. A separate, dedicated background worker pool then does the actual redaction and signing asynchronously, entirely off the request-handling path, and only then publishes the signed, redacted audit record downstream. The HTTP response is never waiting on the audit pipeline at all. For the crypto itself, a fast algorithm matters too — Ed25519 signing is an order of magnitude faster than RSA and is the standard choice for high-throughput audit logging.",
    related: "interceptors-filters",
  },
  {
    id: "consumer-driven-contracts",
    category: "architecture",
    question: "Across 100+ microservices, how do you stop one team's change from unknowingly breaking another team's service that depends on it?",
    answer:
      "Consumer-Driven Contract testing. Each consumer records what it actually expects from a producer as a \"contract\" (a Pact file) and publishes it to a shared Pact Broker. The producer's own CI pipeline then downloads every consumer's contract and — using Spring Cloud Contract — automatically generates tests that verify the producer's real responses still satisfy each one. If a producer's change breaks what a consumer relies on, that build fails and the pull request is blocked before it ever merges, without needing a slow, flaky shared end-to-end environment. There's a second, subtler race condition this doesn't cover on its own: a producer and a consumer could each pass their own contract tests but still end up deploying incompatible versions at slightly different times. A `can-i-deploy` check against the broker, run as a release gate before the actual deployment, catches that by confirming the specific version about to be deployed is still compatible with whatever's genuinely live in that environment right now.",
  },

  // ---------------------------------------------------------------- coding
  {
    id: "coding-di-example",
    category: "coding",
    question: "Write a service class that depends on a repository, using proper constructor injection.",
    answer:
      "The key things a good answer shows: the dependency is declared as a `private final` field, injected through the constructor (no `@Autowired` needed on the constructor once there's only one), and the class itself stays a thin, testable `@Service` with no direct database or HTTP concerns.",
    code: {
      snippet: `@Service
public class ProductService {

    private final ProductRepository productRepository;

    public ProductService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    public ProductDto getById(Long id) {
        Product product = productRepository.findById(id)
            .orElseThrow(() -> new ProductNotFoundException(id));
        return ProductDto.from(product);
    }
}`,
    },
  },
  {
    id: "coding-global-exception-handler",
    category: "coding",
    question: "Write a @RestControllerAdvice that turns a custom NotFoundException into a 404 JSON response.",
    answer:
      "A solid answer maps the exception to a specific status via `ResponseEntity`, returns a consistent error body shape, and shows awareness that this class handles the exception for every controller in the app, not just one.",
    code: {
      snippet: `@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(ProductNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ProductNotFoundException ex) {
        ErrorResponse body = new ErrorResponse("NOT_FOUND", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
    }
}

record ErrorResponse(String code, String message) {}`,
    },
  },
]

/** Plain-text version of an answer, for FAQPage structured data. */
export function toPlainText(text: string): string {
  return text.replace(/`/g, "")
}

/** Concatenated searchable text for a question entry. */
export function searchableText(entry: InterviewQuestionEntry): string {
  return [entry.question, entry.answer, ...(entry.points ?? [])].join(" ").toLowerCase()
}
