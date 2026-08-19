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

const securityConfig = `@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/public/**").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .httpBasic(Customizer.withDefaults());

        return http.build();
    }
}`

const pipelineSteps: FlowStep[] = [
  { id: "arrive", label: "1. Request arrives", detail: "Before the DispatcherServlet ever sees it, the request passes through Spring Security's own chain of servlet Filters.", icon: undefined },
  { id: "authenticate", label: "2. Authentication filter", detail: "Checks for credentials — a Basic Auth header, a session cookie, a JWT — and builds an Authentication object if valid.", icon: undefined },
  { id: "authorize", label: "3. Authorization check", detail: "Compares the request's URL against the rules in authorizeHttpRequests — permitAll, hasRole, or authenticated.", icon: undefined },
  { id: "allow", label: "4a. Allowed through", detail: "The request continues to the DispatcherServlet exactly as covered in the Web module.", icon: undefined, tone: "success" },
  { id: "deny", label: "4b. Rejected", detail: "A 401 (not authenticated) or 403 (authenticated, but not permitted) is returned — your controller code never runs.", icon: undefined, tone: "warning" },
]

export default function SpringSecurityBasicsLesson() {
  return (
    <>
      <p>
        Every request you've built an endpoint for so far has been wide open. Spring Security adds one more stage
        before your controllers ever run — and once it's on the classpath, it's on by default, guarding everything,
        whether you've configured it deliberately or not.
      </p>

      <h2>A chain of filters, in front of everything</h2>
      <p>
        Spring Security is implemented almost entirely as a chain of Servlet <code>Filter</code>s — the exact
        mechanism from the Interceptors & Filters lesson, just applied specifically to authentication and
        authorization. This chain sits <em>before</em> the <code>DispatcherServlet</code>, meaning a request can be
        rejected before Spring MVC — and your controller code — ever gets involved.
      </p>
      <StepFlowDiagram title="Where Spring Security sits" steps={pipelineSteps} autoPlayMs={1600} />

      <AnalogyCard title="Spring Security is the checkpoint before the building lobby, not a guard in each office.">
        Every visitor is checked once, at a single checkpoint, before they even reach the lobby your{" "}
        <code>DispatcherServlet</code> controls. Nothing inside the building — no controller, no service — has to
        re-check identity on its own; by the time a request reaches your code, the checkpoint has already decided
        whether it's allowed in at all.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Spring Security checks who's making a request and whether they're allowed to, before your own code ever runs.</p>}
        developer={
          <p>
            <code>SecurityFilterChain</code> is configured via a <code>@Bean</code> method using{" "}
            <code>HttpSecurity</code>'s fluent DSL — this replaced the older XML and{" "}
            <code>WebSecurityConfigurerAdapter</code> class-extension styles as of Spring Security 5.7+.{" "}
            <code>authorizeHttpRequests</code> defines URL-based access rules, evaluated top to bottom, first match
            wins.
          </p>
        }
        interview={
          <p>
            The moment <code>spring-boot-starter-security</code> is on the classpath, Spring Boot auto-configures a
            default <code>SecurityFilterChain</code> that requires authentication for every endpoint, with a
            generated login form and a random password printed to the console on startup. Defining your own{" "}
            <code>SecurityFilterChain</code> bean — as shown here — replaces that default entirely, which is why a
            from-scratch security config needs to explicitly handle even the endpoints meant to stay public.
          </p>
        }
      />

      <h2>Defining the rules explicitly</h2>
      <CodeBlock filename="SecurityConfig.java" code={securityConfig} />
      <p>
        Rules in <code>authorizeHttpRequests</code> are evaluated in order, and the first matching rule wins —{" "}
        <code>/api/public/**</code> must be listed before a broader catch-all like <code>anyRequest()</code>, or the
        broader rule would match first and the public one would never be reached.
      </p>

      <Callout variant="warning">
        <code>anyRequest().authenticated()</code> as the final rule is a deliberate safety net — anything not
        explicitly matched above it requires authentication by default. Getting this backwards (defaulting to open,
        explicitly locking down only what you remember to) is how endpoints get accidentally exposed.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="listing a broad rule before a specific exception to it"
        wrong={`.authorizeHttpRequests(auth -> auth\n    .anyRequest().authenticated()\n    .requestMatchers("/api/public/**").permitAll()  // never reached!\n)`}
        right={`.authorizeHttpRequests(auth -> auth\n    .requestMatchers("/api/public/**").permitAll()\n    .anyRequest().authenticated()\n)`}
        explanation={
          <p>
            Rules are matched in declaration order, first match wins. <code>anyRequest()</code> matches literally
            everything, so putting it first means no rule declared after it can ever take effect — the public
            endpoint stays locked down despite the intent.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="With spring-boot-starter-security on the classpath and no SecurityFilterChain bean defined, what happens by default?"
        options={[
          { id: "a", text: "Every endpoint is open, since nothing was configured" },
          { id: "b", text: "The application fails to start" },
          { id: "c", text: "Every endpoint requires authentication via an auto-generated default login form" },
          { id: "d", text: "Only /admin endpoints are protected" },
        ]}
        correctId="c"
        explanation="Spring Boot auto-configures a default SecurityFilterChain requiring authentication for everything the moment the security starter is present — you have to define your own configuration to open anything up deliberately."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Fix the rule ordering"
        hint={<p>The most specific rules need to come first; anyRequest() (the broadest possible match) always goes last.</p>}
      >
        Given <code>/api/orders/**</code> should require the <code>USER</code> role, and{" "}
        <code>/api/orders/public-summary</code> should be open to everyone, in what order would you declare the two
        rules — and why does the order matter?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why does Spring Security operate as a chain of Servlet Filters rather than, say, a HandlerInterceptor?"
        answer={
          <p>
            Because it needs to be able to reject a request before Spring MVC's routing even runs — including
            requests that would 404 anyway, or requests targeting static resources that never reach a controller at
            all. A <code>HandlerInterceptor</code>, as covered in the Web module, only executes once the{" "}
            <code>DispatcherServlet</code> has already matched a handler — too late for a security boundary that
            needs to cover every request uniformly, matched route or not. Sitting as Filters, ahead of the{" "}
            <code>DispatcherServlet</code> entirely, is what lets Spring Security guarantee full coverage regardless
            of what Spring MVC would have done with the request.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Spring Security runs as a chain of Servlet Filters, positioned before the DispatcherServlet.",
          "Adding the security starter auto-configures a default \"require auth for everything\" chain until you replace it.",
          "SecurityFilterChain is configured with the HttpSecurity fluent DSL, not XML or a subclassed configurer.",
          "authorizeHttpRequests rules are evaluated in order — the most specific rules must come before broader ones.",
          "A request rejected by Spring Security never reaches your controller code at all.",
        ]}
      />
    </>
  )
}
