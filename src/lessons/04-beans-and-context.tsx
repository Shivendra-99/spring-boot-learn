import { Warehouse, Sparkles, Cable, Hammer, Trash2, Users } from "lucide-react"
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

const componentBean = `@Service
public class InvoiceService {
    // Annotated → Spring finds it via component scanning
    // and registers it as a bean automatically.
}`

const beanMethod = `@Configuration
public class PdfConfig {

    // You don't own PdfGenerator's source code, so you
    // can't put @Component on it. A @Bean method registers
    // it with the container anyway.
    @Bean
    public PdfGenerator pdfGenerator() {
        return new PdfGenerator(PdfSettings.compact());
    }
}`

const lifecycleSteps: FlowStep[] = [
  { id: "instantiate", label: "1. Instantiate", detail: "The container calls the constructor, injecting any dependencies the bean needs.", icon: Hammer },
  { id: "populate", label: "2. Populate", detail: "Any @Autowired setters or fields (if used) are filled in after construction.", icon: Cable },
  { id: "postconstruct", label: "3. @PostConstruct runs", detail: "A method you mark @PostConstruct runs once, right after the bean is fully wired — a good place for setup logic.", icon: Sparkles },
  { id: "inuse", label: "4. In use", detail: "The bean sits in the ApplicationContext, ready to be injected anywhere it's needed, for as long as the app runs.", icon: Warehouse, tone: "success" },
  { id: "predestroy", label: "5. @PreDestroy runs", detail: "On shutdown, a method marked @PreDestroy runs once, before the bean is discarded — good for cleanup like closing connections.", icon: Trash2 },
]

export default function BeansAndContextLesson() {
  return (
    <>
      <p>
        You've seen the words "bean" and "container" a few times already. This lesson makes them concrete: what a
        bean literally is, who creates it, and where it lives for the lifetime of your application.
      </p>

      <h2>What is a bean, really?</h2>
      <p>
        A <strong>bean</strong> is just an object — but one that the <strong>Spring container</strong> created,
        configured, and now manages, instead of one you created yourself with <code>new</code>. Nothing about the
        object itself is special; a bean is a completely ordinary Java object at runtime. What makes it a "bean" is
        who's responsible for its lifecycle.
      </p>

      <AnalogyCard title="The ApplicationContext is a warehouse, not a factory floor.">
        Beans aren't created on demand every time someone wants one — most are built once, at startup, and stored.
        The <code>ApplicationContext</code> is the warehouse that holds them. When a class needs a dependency, it
        doesn't build one — it asks the warehouse, and the warehouse hands over the one it already has in stock.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>A bean is an object Spring created and is keeping track of for you, instead of you creating it yourself.</p>}
        developer={
          <p>
            The <code>ApplicationContext</code> is Spring's IoC container — it holds bean definitions, instantiates
            and wires beans according to those definitions, manages their scope and lifecycle, and hands them out
            whenever another bean declares a dependency on them.
          </p>
        }
        interview={
          <p>
            <code>ApplicationContext</code> extends <code>BeanFactory</code>, adding things like event publishing,
            internationalization support, and easier integration with Spring's AOP features. In practice, almost
            every Spring Boot app interacts exclusively with <code>ApplicationContext</code> — <code>BeanFactory</code>{" "}
            is the lower-level interface it builds on.
          </p>
        }
      />

      <h2>Two ways a class becomes a bean</h2>
      <p>The overwhelming majority of beans in a typical app come from a stereotype annotation on the class itself:</p>
      <CodeBlock filename="InvoiceService.java" code={componentBean} />
      <p>
        But sometimes you need to register something as a bean that you didn't write — a third-party class you can't
        add an annotation to. For that, a <code>@Bean</code>-annotated method inside a <code>@Configuration</code>{" "}
        class does the same job explicitly:
      </p>
      <CodeBlock filename="PdfConfig.java" code={beanMethod} />

      <Callout variant="info">
        Both paths end at the exact same place: an object registered in the <code>ApplicationContext</code>, ready to
        be injected anywhere. <code>@Component</code>-family annotations are for code you own; <code>@Bean</code>{" "}
        methods are for everything else — third-party classes, or objects that need custom construction logic.
      </Callout>

      <h2>What happens between "created" and "destroyed"</h2>
      <p>Every singleton bean goes through the same five stages over the life of your application.</p>
      <StepFlowDiagram title="The bean lifecycle" steps={lifecycleSteps} autoPlayMs={1500} />

      <h2>The default scope surprises people</h2>
      <p>
        By default, every bean is a <strong>singleton</strong>: the container creates exactly <em>one</em> instance,
        and every class that injects it gets that same shared instance. There's no "new one per request" unless you
        explicitly ask for it with a different scope.
      </p>
      <div className="not-prose flex items-start gap-3 rounded-lg border px-4 py-3 text-sm">
        <Users className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-muted-foreground">
          If ten different classes inject the same <code>@Service</code>, all ten hold a reference to the identical
          object in memory — not ten separate copies.
        </p>
      </div>

      <Callout variant="warning">
        Because singletons are shared, they must be stateless (or carefully thread-safe) — storing per-request data
        in an instance field of a singleton bean is a classic source of hard-to-reproduce bugs under concurrent
        traffic.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="assuming a new instance is created every time"
        wrong={`@Service\npublic class CartService {\n    private List<Item> items = new ArrayList<>();\n    // shared across EVERY request — a bug\n}`}
        right={`@Service\npublic class CartService {\n    // no mutable per-user state here;\n    // take the cart as a method parameter instead\n}`}
        explanation={
          <p>
            A singleton bean is created once and reused forever. Storing user-specific or request-specific mutable
            state in one of its fields means every user shares — and corrupts — the same data.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="By default, how many instances of a @Service bean does Spring create?"
        options={[
          { id: "a", text: "One per HTTP request" },
          { id: "b", text: "One, shared by the whole application" },
          { id: "c", text: "A new one every time it's injected" },
          { id: "d", text: "It depends on the number of CPU cores" },
        ]}
        correctId="b"
        explanation="The default bean scope is singleton — exactly one instance is created and shared across the entire application, not per-request or per-injection."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="@Component or @Bean method?"
        hint={<p>Ask: do you own this class's source code, and can you add an annotation to it?</p>}
      >
        You need to register <code>ObjectMapper</code> (a class from the Jackson library, which you didn't write) as
        a bean with custom settings. Would you reach for a stereotype annotation, or a <code>@Bean</code> method
        inside a <code>@Configuration</code> class — and why?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What's the difference between the Spring IoC container and the ApplicationContext?"
        answer={
          <p>
            They're closely related but not identical terms. "The IoC container" is the general concept — the thing
            responsible for creating and wiring beans. <code>ApplicationContext</code> is Spring's actual interface
            for that container, and the one virtually every Spring Boot app uses directly. It extends a more basic
            interface, <code>BeanFactory</code>, adding features like publishing application events, resolving
            messages for i18n, and integrating more smoothly with AOP. In casual conversation "the container" and
            "the ApplicationContext" are used interchangeably, since Boot apps never interact with a bare{" "}
            <code>BeanFactory</code> directly.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "A bean is just an object whose lifecycle Spring manages — nothing special about the object itself.",
          "@Component (and @Service, @Repository, @Controller) register your own classes as beans automatically.",
          "@Bean methods in a @Configuration class register objects you can't annotate directly, like third-party classes.",
          "Every singleton bean goes through instantiate → populate → @PostConstruct → in use → @PreDestroy.",
          "The default scope is singleton — one shared instance for the whole app, so avoid mutable per-request state in one.",
        ]}
      />
    </>
  )
}
