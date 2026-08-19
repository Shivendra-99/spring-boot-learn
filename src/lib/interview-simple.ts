/** "In simple words" one-liners shown above the full interview answer, keyed by question id. */
export const SIMPLE_ANSWERS: Record<string, string> = {
  "what-is-spring-boot":
    "Spring is the toolbox; Spring Boot is that toolbox pre-assembled into a ready-to-run app with almost no setup.",
  "ioc-di":
    "Instead of a class building its own tools, someone hands it the tools it needs. That someone is Spring.",
  "what-is-a-bean": "A bean is just an object that Spring created and manages for you, instead of you writing `new`.",
  "component-vs-service-vs-repository":
    "They all make a class a bean — the different names are just labels for humans to read the code faster.",
  "constructor-vs-field-injection":
    "Put dependencies in the constructor, not scattered `@Autowired` fields — it's easier to see, and easier to test.",
  "bean-scopes": "By default, everyone shares one instance of a bean. That's `singleton`, and it covers most cases.",
  "auto-configuration-explained":
    "Spring Boot checks what's on your classpath and what you haven't already configured, then fills in the gaps.",
  "properties-vs-yaml": "Same settings, different formatting. YAML nests better once you have a lot of config.",
  "profiles-explained": "Profiles let the same code run with different settings for dev, test, and production.",
  "restcontroller-vs-controller": "`@RestController` returns data (JSON). Plain `@Controller` returns a page to render.",
  "responseentity": "It lets you return the real status code and headers instead of always saying '200 OK'.",
  "dto-vs-entity": "Don't hand your database table straight to the internet — shape a separate object for your API.",
  "controlleradvice": "One class that catches errors from every controller, so you write error handling once.",
  "jpa-repository-magic": "You write an interface, name a method sensibly, and Spring writes the SQL for you.",
  "n-plus-one": "Loading a list, then loading each item's details one by one instead of all at once. Fetch it in one go.",
  "transactional-self-invocation": "Calling your own method directly skips Spring's transaction wrapper — call it from another bean.",
  "authentication-vs-authorization": "Authentication: who are you? Authorization: what are you allowed to do?",
  "jwt-explained": "Log in once, get a signed token, send it on every request — no server-side session needed.",
  "cors-explained": "The browser is blocking your frontend from calling your API — tell the server which origins to trust.",
  "jar-fat-jar": "The runnable file already has the web server built in, so you just run it — no separate install.",
  "actuator-purpose": "Free health and metrics endpoints for your app — but lock them down before going live.",
  "works-locally-fails-in-prod": "Check the active profile, the real config, and connectivity to the DB and other services first — not the code.",
  "optimize-slow-app": "Measure with Actuator/APM before changing anything — fix whatever it actually says is slow, not a guess.",
  "db-index-internals": "An index is a shortcut structure so the DB can find rows without checking every single one.",
  "microservice-down-behavior": "Without safety nets, one dead service can take others down too. Circuit breakers, retries, and multiple instances contain the damage.",
  "distributed-transactions-across-services": "Each service commits its own local transaction, then tells the others via an event — consistency arrives a moment later, not instantly.",
  "hikaricp-pool-sizing": "Start small and formula-based, not huge — too many connections can overwhelm the database itself.",
  "transactional-production-pitfalls": "Don't hold a transaction open across a slow external call, and never put @Transactional on a private method.",
  "cacheable-without-eviction": "@Cacheable only reads — without @CachePut/@CacheEvict and a TTL, it can serve yesterday's price forever.",
  "ddd-event-driven-migration": "Keep each service's data boundary small, and never save to the DB and publish an event as two separate, disconnected steps.",
  "webflux-thread-starvation": "Blocking work can freeze a reactive app's tiny thread pool entirely — virtual threads let it block without starving the server.",
  "financial-api-contract-design": "A retry key so duplicates don't double-charge, a version check so updates can't silently clobber each other.",
  "requires-new-saga-deadlock": "Chaining transactions across services can deadlock the connection pool against itself — that's not really a saga.",
  "audit-logging-without-latency": "Copy the request bytes instantly, then do the slow signing work later, on a different thread — never on the request path.",
  "consumer-driven-contracts": "Each service publishes what it expects from another — breaking that expectation fails the build before it ships.",
}
