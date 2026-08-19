import { Mail, Signpost, FileJson } from "lucide-react"
import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"
import { RequestFlowDiagram } from "@/components/diagram/request-flow-diagram"
import { StepFlowDiagram, type FlowStep } from "@/components/diagram/step-flow-diagram"

const controllerExample = `@RestController
public class ProductController {

    @GetMapping("/products/{id}")
    public Product getProduct(@PathVariable Long id) {
        return productService.findById(id);
    }
}

// No servlet configuration anywhere in this codebase.
// spring-boot-starter-web already registered the
// DispatcherServlet, and it found this method on its own.`

const journeySteps: FlowStep[] = [
  { id: "arrive", label: "1. Request arrives", detail: "GET /products/7 hits the embedded Tomcat, which hands it to the one servlet Spring Boot registered: the DispatcherServlet.", icon: Mail },
  { id: "map", label: "2. HandlerMapping finds a match", detail: "Spring compares the URL and HTTP method against every @RequestMapping-family method it found during startup, and picks getProduct.", icon: Signpost },
  { id: "invoke", label: "3. Your method runs", detail: "7 is extracted from the URL and passed as the id parameter. getProduct executes and returns a Product object.", icon: FileJson, tone: "success" },
]

export default function SpringMvcDispatcherLesson() {
  return (
    <>
      <p>
        Every REST endpoint you write in this module runs through the exact same front door first, whether you think
        about it or not. Understanding what that front door does makes everything from routing to error handling
        click into place faster.
      </p>

      <h2>One servlet handles everything</h2>
      <p>
        Spring MVC uses the <strong>front controller pattern</strong>: instead of the servlet container routing
        requests directly to many different servlets, a single servlet — the <code>DispatcherServlet</code> —
        receives <em>every</em> incoming request first, and delegates internally to whichever piece of your code
        should handle it. Spring Boot registers this servlet for you automatically the moment{" "}
        <code>spring-boot-starter-web</code> is on the classpath — the same auto-configuration mechanism from the
        Fundamentals module.
      </p>
      <RequestFlowDiagram />

      <AnalogyCard title="The DispatcherServlet is the reception desk, not the departments themselves.">
        A visitor to a large office building doesn't wander the halls looking for the right department — they stop
        at reception first. Reception looks at what they need and sends them to exactly the right floor and room.
        Your <code>@RestController</code> methods are the departments; the <code>DispatcherServlet</code> is the one
        desk every visitor passes through first.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>One piece of Spring's code receives every web request first, then hands it off to the right method in your code.</p>}
        developer={
          <p>
            The <code>DispatcherServlet</code> is Spring MVC's front controller. It consults a{" "}
            <code>HandlerMapping</code> to find the controller method matching the request's URL and HTTP verb, then
            invokes it and writes the return value to the response — as JSON for a <code>@RestController</code>, or
            via a resolved view template for a plain <code>@Controller</code>.
          </p>
        }
        interview={
          <p>
            Spring Boot's <code>DispatcherServletAutoConfiguration</code> registers the servlet against the{" "}
            <code>/</code> path by default, mapped through the embedded container (Tomcat, by default). Internally it
            delegates through a configurable chain — <code>HandlerMapping</code> to locate the handler,{" "}
            <code>HandlerAdapter</code> to invoke it uniformly regardless of method signature, and{" "}
            <code>HandlerExceptionResolver</code> for errors — which is also the extension point{" "}
            <code>@ControllerAdvice</code> plugs into, covered later in this module.
          </p>
        }
      />

      <h2>A request's actual journey</h2>
      <CodeBlock filename="ProductController.java" code={controllerExample} />
      <StepFlowDiagram title="GET /products/7, step by step" steps={journeySteps} autoPlayMs={1600} />

      <Callout variant="info">
        Nothing in <code>ProductController</code> registers a route with the servlet container directly. The{" "}
        <code>@GetMapping</code> annotation is metadata — the <code>DispatcherServlet</code> reads it once at
        startup to build its internal routing table, then matches every incoming request against that table.
      </Callout>

      <h2>Where REST fits into "MVC"</h2>
      <p>
        Spring MVC predates REST APIs being the default — it was built to render server-side HTML views, which is
        where the "View" in MVC comes from. A plain <code>@Controller</code> method's return value is treated as a
        view name to render. <code>@RestController</code> (covered in depth next lesson) short-circuits that: it adds{" "}
        <code>@ResponseBody</code> to every method, so the return value is serialized straight into the response body
        instead of being resolved as a view. Same front controller, same routing — just a different final step.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="two methods mapped to the same URL and verb"
        wrong={`@GetMapping("/products/{id}")\npublic Product getProduct(...) { }\n\n@GetMapping("/products/{id}")\npublic Product getProductAgain(...) { }`}
        right={`Only one method should ever match a given\n(URL, HTTP verb) combination.`}
        explanation={
          <p>
            The <code>HandlerMapping</code> needs exactly one unambiguous match. Two methods mapped identically fail
            the application at startup with an <code>IllegalStateException</code> about ambiguous mapping — it's
            caught immediately, not something that silently misroutes at runtime.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What's the first piece of Spring code that touches every incoming HTTP request?"
        options={[
          { id: "a", text: "The matched @RestController method" },
          { id: "b", text: "The DispatcherServlet" },
          { id: "c", text: "Whatever @Service class the controller calls" },
          { id: "d", text: "The embedded Tomcat's HTTP parser only, nothing from Spring" },
        ]}
        correctId="b"
        explanation="The DispatcherServlet is the front controller — every request passes through it first, and it's responsible for finding and invoking the right handler method."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Trace a request"
        hint={<p>Follow the same five stops as the diagram above: request → DispatcherServlet → HandlerMapping → your method → response.</p>}
      >
        A <code>DELETE /products/12</code> request comes in. List, in order, the stops it makes before your{" "}
        <code>deleteProduct</code> method actually runs.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why does Spring MVC use a single front controller instead of mapping requests directly to individual servlets?"
        answer={
          <p>
            A single entry point lets Spring apply consistent, centralized behavior to every request before any
            application code runs — request logging, exception handling, content negotiation, and security checks
            all hook into the <code>DispatcherServlet</code>'s pipeline rather than needing to be duplicated in every
            individual handler. It also decouples URL routing from the servlet API entirely: your{" "}
            <code>@GetMapping</code>-annotated methods are plain Java, with no direct dependency on{" "}
            <code>HttpServlet</code>, which is what makes them easy to unit test without a running server.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "The DispatcherServlet is Spring MVC's single front controller — every request passes through it first.",
          "Spring Boot auto-registers it the moment spring-boot-starter-web is on the classpath.",
          "HandlerMapping matches the incoming URL and HTTP verb against your @RequestMapping-family methods.",
          "@RestController adds @ResponseBody so return values become the response body instead of a view name.",
          "Two methods mapped to the same URL and verb fail fast at startup, not silently at request time.",
        ]}
      />
    </>
  )
}
