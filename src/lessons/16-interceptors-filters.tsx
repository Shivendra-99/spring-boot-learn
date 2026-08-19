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

const pipelineSteps: FlowStep[] = [
  { id: "filter-in", label: "1. Servlet Filter (inbound)", detail: "Filters run first, wrapping the entire DispatcherServlet — including requests that never even match a Spring route.", icon: undefined },
  { id: "dispatcher", label: "2. DispatcherServlet", detail: "Spring's front controller takes over, identifies the target handler method.", icon: undefined },
  { id: "prehandle", label: "3. Interceptor.preHandle", detail: "Runs after the handler is identified but before it's invoked — can inspect the request or even short-circuit it.", icon: undefined },
  { id: "controller", label: "4. Your controller method", detail: "The actual endpoint logic runs.", icon: undefined },
  { id: "posthandle", label: "5. Interceptor.postHandle", detail: "Runs after the handler returns, before the response is finalized — can still modify the model for a view-based app.", icon: undefined },
  { id: "aftercompletion", label: "6. Interceptor.afterCompletion", detail: "Runs after the full response is rendered — the right place for logging duration, even if an exception occurred.", icon: undefined, tone: "success" },
  { id: "filter-out", label: "7. Servlet Filter (outbound)", detail: "Control returns back through the filter chain on the way out, in reverse order.", icon: undefined },
]

const interceptorCode = `@Component
public class TimingInterceptor implements HandlerInterceptor {

    private static final Logger log = LoggerFactory.getLogger(TimingInterceptor.class);
    private static final String START_TIME = "startTime";

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
        req.setAttribute(START_TIME, System.currentTimeMillis());
        return true; // false would stop the request right here
    }

    @Override
    public void afterCompletion(HttpServletRequest req, HttpServletResponse res, Object handler, Exception ex) {
        long start = (long) req.getAttribute(START_TIME);
        long durationMs = System.currentTimeMillis() - start;
        log.info("{} {} took {}ms", req.getMethod(), req.getRequestURI(), durationMs);
    }
}`

const registrationCode = `@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final TimingInterceptor timingInterceptor;

    public WebConfig(TimingInterceptor timingInterceptor) {
        this.timingInterceptor = timingInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(timingInterceptor)
                .addPathPatterns("/api/**");
    }
}`

export default function InterceptorsFiltersLesson() {
  return (
    <>
      <p>
        Sometimes you need to run code around every request — timing it, logging it, checking a header — without
        touching every controller method individually. Two mechanisms do this, and they sit at genuinely different
        points in the pipeline.
      </p>

      <h2>Two different layers</h2>
      <p>
        A <strong>Servlet Filter</strong> is part of the raw servlet API — it wraps the entire{" "}
        <code>DispatcherServlet</code> itself, and runs for every request that hits the servlet container, whether or
        not Spring ever finds a matching route for it. A <strong>HandlerInterceptor</strong> is Spring MVC-specific —
        it only runs for requests that the <code>DispatcherServlet</code> has already matched to a handler, but in
        exchange it knows exactly which controller method is about to run.
      </p>

      <StepFlowDiagram title="Where each one sits in the pipeline" steps={pipelineSteps} autoPlayMs={1500} />

      <AnalogyCard title="A Filter is building security; an Interceptor is a floor receptionist.">
        Building security checks everyone who walks in the front door — before anyone knows which office they're
        headed to. A floor receptionist only sees people already headed to a specific office on their floor, but
        knows exactly which meeting they're walking into and can act accordingly. Both add a checkpoint; they just
        operate with different amounts of context.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Both let you run code before and after a request. Filters see everything at the servlet level; interceptors see requests Spring has already matched to a controller.</p>}
        developer={
          <p>
            <code>HandlerInterceptor</code> exposes three hooks: <code>preHandle</code> (before the controller
            method), <code>postHandle</code> (after it returns, before the response is committed for view-based
            apps), and <code>afterCompletion</code> (after the response is fully rendered, always called even on an
            exception). Interceptors are registered against specific path patterns via{" "}
            <code>WebMvcConfigurer</code>.
          </p>
        }
        interview={
          <p>
            Because Filters operate below Spring MVC, they have no awareness of the matched{" "}
            <code>HandlerMethod</code> or Spring-specific context like the current <code>Authentication</code>{" "}
            (unless placed after Spring Security's own filters in the chain). Interceptors, running inside the
            <code>DispatcherServlet</code>'s dispatch logic, do have that context — which is why framework-level,
            Spring-aware cross-cutting concerns (audit logging tied to the authenticated user, for instance) are
            usually implemented as interceptors, while broader infrastructure concerns (CORS, gzip compression,
            request/response logging independent of Spring) are implemented as filters.
          </p>
        }
      />

      <h2>A practical interceptor: request timing</h2>
      <CodeBlock filename="TimingInterceptor.java" code={interceptorCode} />

      <Callout variant="info">
        <code>afterCompletion</code> is the right hook for timing, not <code>postHandle</code> —{" "}
        <code>postHandle</code> is skipped entirely if the controller threw an exception, but{" "}
        <code>afterCompletion</code> always runs, so a slow request that ends in an error still gets logged
        accurately.
      </Callout>

      <p>An interceptor does nothing until it's registered — this is the step people forget.</p>
      <CodeBlock filename="WebConfig.java" code={registrationCode} />

      <h2>Common mistakes</h2>
      <CommonMistake
        title="writing an interceptor and never registering it"
        wrong={`@Component\npublic class TimingInterceptor implements HandlerInterceptor {\n    // ... never added to the registry — silently does nothing\n}`}
        right={`@Override\npublic void addInterceptors(InterceptorRegistry registry) {\n    registry.addInterceptor(timingInterceptor).addPathPatterns("/api/**");\n}`}
        explanation={
          <p>
            Marking a class <code>@Component</code> makes it a bean, but Spring MVC has no reason to know it's meant
            to run on every request unless it's explicitly registered in <code>addInterceptors</code>. It compiles
            fine and simply never fires — a quiet, easy-to-miss mistake.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="A request never matches any @GetMapping or other handler — it 404s at the DispatcherServlet level. Which mechanism still ran for it?"
        options={[
          { id: "a", text: "A HandlerInterceptor's preHandle" },
          { id: "b", text: "A registered Servlet Filter" },
          { id: "c", text: "Neither ran" },
          { id: "d", text: "Only postHandle" },
        ]}
        correctId="b"
        explanation="Filters wrap the entire servlet, including requests that never resolve to a Spring MVC handler at all. Interceptors only run once a handler has actually been matched — a 404 never gets that far."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Filter or interceptor?"
        hint={<p>It needs to run for every request the servlet receives, with no dependency on Spring having matched a route — that's the Filter case.</p>}
      >
        You need to add a unique correlation ID header to every response, including ones that 404 because no route
        matched. Would you implement this as a Servlet Filter or a HandlerInterceptor, and why?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why does afterCompletion always run, even when the controller throws an exception, while postHandle doesn't?"
        answer={
          <p>
            They're designed for different purposes in the interceptor lifecycle. <code>postHandle</code> exists to
            let you modify the model or view before it's rendered — which only makes sense if the handler actually
            succeeded and produced something to render, so it's skipped on an exception. <code>afterCompletion</code>{" "}
            exists specifically for cleanup and observability — releasing a resource, logging a duration, closing
            something opened in <code>preHandle</code> — work that needs to happen regardless of whether the request
            succeeded or failed. Spring guarantees it runs in both cases, and passes the exception (or{" "}
            <code>null</code>) as a parameter so the handler can tell which happened.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Servlet Filters wrap the entire DispatcherServlet — they run for every request, matched route or not.",
          "HandlerInterceptors only run for requests Spring has already matched to a controller method.",
          "preHandle runs before the controller; postHandle after success only; afterCompletion always, even on error.",
          "Interceptors need explicit registration via WebMvcConfigurer.addInterceptors — being a @Component isn't enough.",
          "Use afterCompletion, not postHandle, for anything that must run regardless of success or failure.",
        ]}
      />
    </>
  )
}
