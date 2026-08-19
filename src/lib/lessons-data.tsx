import { lazy, type ComponentType } from "react"
import type { LucideIcon } from "lucide-react"
import {
  Sparkles,
  Rocket,
  Cable,
  Box,
  AtSign,
  Settings2,
  Layers,
  Wand2,
  Braces,
  Route,
  Globe,
  MapPin,
  FormInput,
  ShieldCheck,
  OctagonAlert,
  Filter,
  ArrowLeftRight,
  Database,
  Table2,
  ListFilter,
  RefreshCw,
  ListOrdered,
  GitBranch,
  DatabaseZap,
  Lock,
  KeyRound,
  Fingerprint,
  UserCheck,
  Network,
  Users,
  Zap,
  CalendarClock,
  Layers3,
  Waves,
  Radio,
  MessagesSquare,
  FileCog,
  Radar,
  Signpost,
  ShieldAlert,
  Container,
  FlaskConical,
  Gauge,
  FileStack,
  Package,
  UploadCloud,
  ClipboardCheck,
} from "lucide-react"

export type Section =
  | "fundamentals"
  | "web"
  | "data"
  | "security"
  | "messaging"
  | "microservices"
  | "production"

export const SECTIONS: Record<Section, string> = {
  fundamentals: "Fundamentals",
  web: "Web & REST APIs",
  data: "Data with Spring Data JPA",
  security: "Spring Security",
  messaging: "Async, Messaging & Caching",
  microservices: "Microservices & Cloud",
  production: "Production Ready",
}

interface LessonDefinition {
  slug: string
  order: number
  section: Section
  title: string
  shortTitle: string
  description: string
  icon: LucideIcon
  minutes: number
  /**
   * The raw dynamic import. Kept separate from `component` so it can also be
   * called on its own to warm the chunk before navigation — see prefetchLesson.
   */
  load: () => Promise<{ default: ComponentType }>
}

export interface Lesson extends LessonDefinition {
  component: ComponentType
}

const lessonDefinitions: LessonDefinition[] = [
  // ---------------------------------------------------------------- fundamentals
  {
    slug: "what-is-spring-boot",
    order: 1,
    section: "fundamentals",
    title: "What is Spring Boot?",
    shortTitle: "What is Spring Boot?",
    description: "Understand what Spring Boot is, the problem it solves, and how it relates to the Spring Framework.",
    icon: Sparkles,
    minutes: 7,
    load: () => import("@/lessons/01-what-is-spring-boot"),
  },
  {
    slug: "setting-up-a-project",
    order: 2,
    section: "fundamentals",
    title: "Setting Up a Spring Boot Project",
    shortTitle: "Setting Up a Project",
    description: "Generate a project with Spring Initializr and understand what every generated file is for.",
    icon: Rocket,
    minutes: 8,
    load: () => import("@/lessons/02-setting-up-a-project"),
  },
  {
    slug: "inversion-of-control",
    order: 3,
    section: "fundamentals",
    title: "Inversion of Control & Dependency Injection",
    shortTitle: "IoC & Dependency Injection",
    description: "The single idea that everything else in Spring is built on top of.",
    icon: Cable,
    minutes: 12,
    load: () => import("@/lessons/03-inversion-of-control"),
  },
  {
    slug: "beans-and-context",
    order: 4,
    section: "fundamentals",
    title: "Beans & the ApplicationContext",
    shortTitle: "Beans & ApplicationContext",
    description: "What a bean actually is, who creates it, and where it lives while your app runs.",
    icon: Box,
    minutes: 10,
    load: () => import("@/lessons/04-beans-and-context"),
  },
  {
    slug: "spring-annotations",
    order: 5,
    section: "fundamentals",
    title: "Core Spring Annotations",
    shortTitle: "Core Annotations",
    description: "A map of the annotations you'll see in every Spring Boot codebase, and what each one really does.",
    icon: AtSign,
    minutes: 10,
    load: () => import("@/lessons/05-spring-annotations"),
  },
  {
    slug: "application-properties",
    order: 6,
    section: "fundamentals",
    title: "Configuration with application.properties",
    shortTitle: "application.properties",
    description: "Externalize settings instead of hardcoding them, and know where Spring looks for them.",
    icon: Settings2,
    minutes: 9,
    load: () => import("@/lessons/06-application-properties"),
  },
  {
    slug: "profiles",
    order: 7,
    section: "fundamentals",
    title: "Profiles: Dev, Test & Prod",
    shortTitle: "Profiles",
    description: "Run the same codebase with different configuration depending on where it's running.",
    icon: Layers,
    minutes: 8,
    load: () => import("@/lessons/07-profiles"),
  },
  {
    slug: "auto-configuration",
    order: 8,
    section: "fundamentals",
    title: "Auto-Configuration, Demystified",
    shortTitle: "Auto-Configuration",
    description: "How Spring Boot decides what to configure for you — and how to see exactly what it did.",
    icon: Wand2,
    minutes: 10,
    load: () => import("@/lessons/08-auto-configuration"),
  },
  {
    slug: "configuration-properties",
    order: 9,
    section: "fundamentals",
    title: "Externalized Config with @ConfigurationProperties",
    shortTitle: "@ConfigurationProperties",
    description: "Bind a whole block of configuration to a type-safe Java object instead of scattered @Value calls.",
    icon: Braces,
    minutes: 9,
    load: () => import("@/lessons/09-configuration-properties"),
  },

  // ---------------------------------------------------------------- web
  {
    slug: "spring-mvc-dispatcher",
    order: 10,
    section: "web",
    title: "Spring MVC & the DispatcherServlet",
    shortTitle: "Spring MVC Overview",
    description: "The front controller that turns every HTTP request into a call to your code.",
    icon: Route,
    minutes: 10,
    load: () => import("@/lessons/10-spring-mvc-dispatcher"),
  },
  {
    slug: "first-rest-controller",
    order: 11,
    section: "web",
    title: "Building Your First REST Controller",
    shortTitle: "First REST Controller",
    description: "@RestController, @GetMapping, and returning JSON without writing a single line of serialization code.",
    icon: Globe,
    minutes: 9,
    load: () => import("@/lessons/11-first-rest-controller"),
  },
  {
    slug: "request-mapping",
    order: 12,
    section: "web",
    title: "Request Mapping, Path & Query Parameters",
    shortTitle: "Path & Query Params",
    description: "Read data out of the URL itself with @PathVariable and @RequestParam.",
    icon: MapPin,
    minutes: 9,
    load: () => import("@/lessons/12-request-mapping"),
  },
  {
    slug: "request-response-bodies",
    order: 13,
    section: "web",
    title: "Request Bodies, DTOs & ResponseEntity",
    shortTitle: "Request/Response Bodies",
    description: "Accept JSON with @RequestBody, and control status codes and headers with ResponseEntity.",
    icon: FormInput,
    minutes: 10,
    load: () => import("@/lessons/13-request-response-bodies"),
  },
  {
    slug: "bean-validation",
    order: 14,
    section: "web",
    title: "Validation with Bean Validation",
    shortTitle: "Bean Validation",
    description: "Reject bad input before it ever reaches your business logic, using @Valid and constraint annotations.",
    icon: ShieldCheck,
    minutes: 9,
    load: () => import("@/lessons/14-bean-validation"),
  },
  {
    slug: "exception-handling",
    order: 15,
    section: "web",
    title: "Global Exception Handling",
    shortTitle: "Exception Handling",
    description: "Turn scattered try/catch blocks into one consistent, centralized error response format.",
    icon: OctagonAlert,
    minutes: 10,
    load: () => import("@/lessons/15-exception-handling"),
  },
  {
    slug: "interceptors-filters",
    order: 16,
    section: "web",
    title: "Interceptors & Filters",
    shortTitle: "Interceptors & Filters",
    description: "Run code before and after every request — for logging, timing, and auth checks.",
    icon: Filter,
    minutes: 9,
    load: () => import("@/lessons/16-interceptors-filters"),
  },
  {
    slug: "calling-apis",
    order: 17,
    section: "web",
    title: "Calling Other APIs with RestClient & WebClient",
    shortTitle: "Calling Other APIs",
    description: "Make your service talk to other services, synchronously and reactively.",
    icon: ArrowLeftRight,
    minutes: 10,
    load: () => import("@/lessons/17-calling-apis"),
  },

  // ---------------------------------------------------------------- data
  {
    slug: "intro-spring-data-jpa",
    order: 18,
    section: "data",
    title: "Intro to Spring Data JPA",
    shortTitle: "Intro to Spring Data JPA",
    description: "How Spring Data JPA sits on top of Hibernate to erase almost all of your SQL boilerplate.",
    icon: Database,
    minutes: 10,
    load: () => import("@/lessons/18-intro-spring-data-jpa"),
  },
  {
    slug: "entities-relationships",
    order: 19,
    section: "data",
    title: "Entities & Relationships",
    shortTitle: "Entities & Relationships",
    description: "Model @OneToMany, @ManyToOne, and @ManyToMany without shooting yourself in the foot.",
    icon: Table2,
    minutes: 12,
    load: () => import("@/lessons/19-entities-relationships"),
  },
  {
    slug: "repositories-query-methods",
    order: 20,
    section: "data",
    title: "Repositories & Query Methods",
    shortTitle: "Repositories & Queries",
    description: "Write zero-SQL queries from method names alone, then reach for @Query when you need more.",
    icon: ListFilter,
    minutes: 10,
    load: () => import("@/lessons/20-repositories-query-methods"),
  },
  {
    slug: "transactions",
    order: 21,
    section: "data",
    title: "Transactions with @Transactional",
    shortTitle: "@Transactional",
    description: "What a transaction boundary actually is, and the mistakes that silently break it.",
    icon: RefreshCw,
    minutes: 11,
    load: () => import("@/lessons/21-transactions"),
  },
  {
    slug: "pagination-sorting",
    order: 22,
    section: "data",
    title: "Pagination & Sorting",
    shortTitle: "Pagination & Sorting",
    description: "Never load an entire table into memory again — Pageable and Sort do the rest.",
    icon: ListOrdered,
    minutes: 8,
    load: () => import("@/lessons/22-pagination-sorting"),
  },
  {
    slug: "database-migrations",
    order: 23,
    section: "data",
    title: "Database Migrations with Flyway",
    shortTitle: "Database Migrations",
    description: "Version your schema like you version your code, instead of relying on Hibernate auto-DDL.",
    icon: GitBranch,
    minutes: 9,
    load: () => import("@/lessons/23-database-migrations"),
  },
  {
    slug: "multiple-datasources",
    order: 24,
    section: "data",
    title: "Connection Pooling & Multiple Data Sources",
    shortTitle: "Connection Pooling",
    description: "How HikariCP manages connections, and how to wire up more than one database.",
    icon: DatabaseZap,
    minutes: 10,
    load: () => import("@/lessons/24-multiple-datasources"),
  },

  // ---------------------------------------------------------------- security
  {
    slug: "spring-security-basics",
    order: 25,
    section: "security",
    title: "Spring Security Basics",
    shortTitle: "Security Basics",
    description: "The filter chain that stands in front of every request, and how to shape it.",
    icon: Lock,
    minutes: 11,
    load: () => import("@/lessons/25-spring-security-basics"),
  },
  {
    slug: "authentication-userdetails",
    order: 26,
    section: "security",
    title: "Authentication & UserDetails",
    shortTitle: "Authentication",
    description: "Plug your own user store into Spring Security with UserDetailsService.",
    icon: KeyRound,
    minutes: 10,
    load: () => import("@/lessons/26-authentication-userdetails"),
  },
  {
    slug: "jwt-authentication",
    order: 27,
    section: "security",
    title: "JWT Authentication",
    shortTitle: "JWT Authentication",
    description: "Issue a signed token on login, then verify it on every request without server-side sessions.",
    icon: Fingerprint,
    minutes: 12,
    load: () => import("@/lessons/27-jwt-authentication"),
  },
  {
    slug: "authorization-method-security",
    order: 28,
    section: "security",
    title: "Authorization & Method Security",
    shortTitle: "Authorization",
    description: "Lock down endpoints and individual methods by role or custom permission logic.",
    icon: UserCheck,
    minutes: 10,
    load: () => import("@/lessons/28-authorization-method-security"),
  },
  {
    slug: "cors-csrf",
    order: 29,
    section: "security",
    title: "CORS & CSRF",
    shortTitle: "CORS & CSRF",
    description: "Two security mechanisms that look similar, protect against different things, and are easy to misconfigure.",
    icon: Network,
    minutes: 8,
    load: () => import("@/lessons/29-cors-csrf"),
  },
  {
    slug: "oauth2-social-login",
    order: 30,
    section: "security",
    title: "OAuth2 & Social Login",
    shortTitle: "OAuth2 & Social Login",
    description: "Let users sign in with Google or GitHub instead of building your own auth from scratch.",
    icon: Users,
    minutes: 11,
    load: () => import("@/lessons/30-oauth2-social-login"),
  },

  // ---------------------------------------------------------------- messaging
  {
    slug: "async-processing",
    order: 31,
    section: "messaging",
    title: "Async Processing with @Async",
    shortTitle: "@Async",
    description: "Run slow work on a background thread without blocking the request that triggered it.",
    icon: Zap,
    minutes: 8,
    load: () => import("@/lessons/31-async-processing"),
  },
  {
    slug: "scheduling-tasks",
    order: 32,
    section: "messaging",
    title: "Scheduling Tasks",
    shortTitle: "Scheduling",
    description: "Run code on a timer — every night, every five minutes, or on a cron expression.",
    icon: CalendarClock,
    minutes: 7,
    load: () => import("@/lessons/32-scheduling-tasks"),
  },
  {
    slug: "caching",
    order: 33,
    section: "messaging",
    title: "Caching with @Cacheable",
    shortTitle: "Caching",
    description: "Skip expensive work you've already done, with one annotation and a cache eviction strategy.",
    icon: Layers3,
    minutes: 9,
    load: () => import("@/lessons/33-caching"),
  },
  {
    slug: "kafka-integration",
    order: 34,
    section: "messaging",
    title: "Apache Kafka Integration",
    shortTitle: "Kafka Integration",
    description: "Publish and consume events with Spring for Apache Kafka, and design topics that scale.",
    icon: Waves,
    minutes: 13,
    load: () => import("@/lessons/34-kafka-integration"),
  },
  {
    slug: "spring-events",
    order: 35,
    section: "messaging",
    title: "Spring Events (ApplicationEventPublisher)",
    shortTitle: "Spring Events",
    description: "Decouple side effects from the code that triggers them, entirely inside a single application.",
    icon: Radio,
    minutes: 8,
    load: () => import("@/lessons/35-spring-events"),
  },
  {
    slug: "websockets",
    order: 36,
    section: "messaging",
    title: "WebSockets with Spring",
    shortTitle: "WebSockets",
    description: "Push data to the client the instant it happens, instead of polling for it.",
    icon: MessagesSquare,
    minutes: 10,
    load: () => import("@/lessons/36-websockets"),
  },

  // ---------------------------------------------------------------- microservices
  {
    slug: "microservices-intro",
    order: 37,
    section: "microservices",
    title: "Intro to Microservices with Spring Cloud",
    shortTitle: "Microservices Intro",
    description: "What actually changes when you split a monolith into services — and what gets harder.",
    icon: Network,
    minutes: 10,
    load: () => import("@/lessons/37-microservices-intro"),
  },
  {
    slug: "config-server",
    order: 38,
    section: "microservices",
    title: "Centralized Config with Spring Cloud Config",
    shortTitle: "Config Server",
    description: "One place to manage configuration for every service, backed by a Git repository.",
    icon: FileCog,
    minutes: 9,
    load: () => import("@/lessons/38-config-server"),
  },
  {
    slug: "service-discovery",
    order: 39,
    section: "microservices",
    title: "Service Discovery with Eureka",
    shortTitle: "Service Discovery",
    description: "Let services find each other by name instead of hardcoding IPs and ports.",
    icon: Radar,
    minutes: 9,
    load: () => import("@/lessons/39-service-discovery"),
  },
  {
    slug: "api-gateway",
    order: 40,
    section: "microservices",
    title: "API Gateway with Spring Cloud Gateway",
    shortTitle: "API Gateway",
    description: "One front door for every service, handling routing, auth, and rate limiting in one place.",
    icon: Signpost,
    minutes: 10,
    load: () => import("@/lessons/40-api-gateway"),
  },
  {
    slug: "resilience-circuit-breakers",
    order: 41,
    section: "microservices",
    title: "Resilience with Circuit Breakers",
    shortTitle: "Resilience Patterns",
    description: "Stop one failing service from taking down every service that calls it.",
    icon: ShieldAlert,
    minutes: 11,
    load: () => import("@/lessons/41-resilience-circuit-breakers"),
  },
  {
    slug: "dockerizing",
    order: 42,
    section: "microservices",
    title: "Dockerizing a Spring Boot App",
    shortTitle: "Dockerizing",
    description: "Package your app into a container image that runs identically everywhere.",
    icon: Container,
    minutes: 10,
    load: () => import("@/lessons/42-dockerizing"),
  },

  // ---------------------------------------------------------------- production
  {
    slug: "testing-spring-boot",
    order: 43,
    section: "production",
    title: "Testing Spring Boot Applications",
    shortTitle: "Testing",
    description: "Unit tests, slice tests, and full integration tests — and when to reach for each.",
    icon: FlaskConical,
    minutes: 12,
    load: () => import("@/lessons/43-testing-spring-boot"),
  },
  {
    slug: "actuator-monitoring",
    order: 44,
    section: "production",
    title: "Spring Boot Actuator & Monitoring",
    shortTitle: "Actuator",
    description: "Production-grade health checks, metrics, and insight into a running app — almost for free.",
    icon: Gauge,
    minutes: 9,
    load: () => import("@/lessons/44-actuator-monitoring"),
  },
  {
    slug: "logging-observability",
    order: 45,
    section: "production",
    title: "Logging & Observability",
    shortTitle: "Logging",
    description: "Structured logs, correlation IDs, and enough context to debug production without guessing.",
    icon: FileStack,
    minutes: 9,
    load: () => import("@/lessons/45-logging-observability"),
  },
  {
    slug: "building-packaging",
    order: 46,
    section: "production",
    title: "Building & Packaging (JAR vs WAR)",
    shortTitle: "Building & Packaging",
    description: "What actually happens when you run mvn package, and what ships to production.",
    icon: Package,
    minutes: 8,
    load: () => import("@/lessons/46-building-packaging"),
  },
  {
    slug: "deploying-to-cloud",
    order: 47,
    section: "production",
    title: "Deploying to the Cloud",
    shortTitle: "Deployment",
    description: "Get a Spring Boot app from your machine onto a real server, the boring reliable way.",
    icon: UploadCloud,
    minutes: 10,
    load: () => import("@/lessons/47-deploying-to-cloud"),
  },
  {
    slug: "production-checklist",
    order: 48,
    section: "production",
    title: "Performance & Production Checklist",
    shortTitle: "Production Checklist",
    description: "The last mile — the things that don't show up in a tutorial but matter in production.",
    icon: ClipboardCheck,
    minutes: 11,
    load: () => import("@/lessons/48-production-checklist"),
  },
]

export const lessons: Lesson[] = lessonDefinitions.map((definition) => ({
  ...definition,
  component: lazy(definition.load),
}))

const prefetched = new Set<string>()

/**
 * Warms a lesson's chunk ahead of navigation, e.g. on link hover. The module
 * registry dedupes the import, so the lazy() component later resolves from the
 * already-fetched module instead of waiting on a fresh network round trip.
 */
export function prefetchLesson(slug: string) {
  if (prefetched.has(slug)) return
  const lesson = lessons.find((item) => item.slug === slug)
  if (!lesson) return
  prefetched.add(slug)
  // A failed prefetch is not worth surfacing — navigation will retry the import
  // and show the real error through Suspense.
  void lesson.load().catch(() => prefetched.delete(slug))
}

export function getLessonBySlug(slug: string | undefined) {
  return lessons.find((lesson) => lesson.slug === slug)
}

export function getAdjacentLessons(slug: string) {
  const index = lessons.findIndex((lesson) => lesson.slug === slug)
  return {
    previous: index > 0 ? lessons[index - 1] : undefined,
    next: index >= 0 && index < lessons.length - 1 ? lessons[index + 1] : undefined,
  }
}

export function getLessonsBySection() {
  return (Object.keys(SECTIONS) as Section[]).map((section) => ({
    section,
    label: SECTIONS[section],
    lessons: lessons.filter((lesson) => lesson.section === section),
  }))
}
