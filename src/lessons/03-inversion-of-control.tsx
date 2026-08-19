import { Hammer, Cable, ShieldCheck } from "lucide-react"
import { AnalogyCard } from "@/components/lesson/analogy-card"
import { BeanWiringDemo } from "@/components/lesson/bean-wiring-demo"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"
import { IocLoopDiagram } from "@/components/diagram/ioc-loop-diagram"
import { StepFlowDiagram, type FlowStep } from "@/components/diagram/step-flow-diagram"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"

const tightlyCoupled = `@Service
public class OrderService {

    // OrderService builds its own dependency —
    // it is now permanently glued to this ONE implementation.
    private final PaymentClient paymentClient = new StripePaymentClient();

    public void placeOrder(Order order) {
        paymentClient.charge(order.total());
    }
}`

const injected = `@Service
public class OrderService {

    private final PaymentClient paymentClient;

    // Spring supplies whatever bean implements PaymentClient.
    // OrderService never calls "new" — it just declares what it needs.
    public OrderService(PaymentClient paymentClient) {
        this.paymentClient = paymentClient;
    }

    public void placeOrder(Order order) {
        paymentClient.charge(order.total());
    }
}`

const manualSteps: FlowStep[] = [
  { id: "m1", label: "OrderService needs a PaymentClient", detail: "It decides, itself, exactly which class to build.", icon: Hammer },
  { id: "m2", label: "new StripePaymentClient()", detail: "The concrete class is hardcoded directly into OrderService.", icon: Hammer },
  { id: "m3", label: "Locked in", detail: "Swapping providers, or testing with a fake, now means editing OrderService itself.", icon: Hammer, tone: "warning" },
]

const injectedSteps: FlowStep[] = [
  { id: "i1", label: "OrderService declares a need", detail: "Its constructor asks for any PaymentClient — it doesn't know or care which one.", icon: Cable },
  { id: "i2", label: "Spring supplies it", detail: "At startup, the container looks up the PaymentClient bean and passes it in.", icon: Cable, tone: "success" },
  { id: "i3", label: "Free to swap or fake", detail: "Change the implementation, or inject a test double — OrderService's code never changes.", icon: ShieldCheck, tone: "success" },
]

export default function InversionOfControlLesson() {
  return (
    <>
      <p>
        This is the single idea everything else in Spring is built on top of. Once it clicks, annotations like{" "}
        <code>@Autowired</code>, <code>@Service</code>, and <code>@Component</code> stop feeling like magic — they're
        just the syntax for one straightforward principle.
      </p>

      <h2>First, the big picture</h2>
      <p>
        Normally in Java, if class A needs class B, class A creates it — <code>new B()</code>. <strong>Inversion of
        Control</strong> flips that: A no longer creates B. Something else — a container — creates B and hands it to
        A. <strong>Dependency Injection</strong> is the specific technique Spring uses to do the handing-over. Watch
        the loop below — it's the same cycle every bean in your app goes through.
      </p>
      <IocLoopDiagram />

      <AnalogyCard title="A restaurant kitchen doesn't grow its own vegetables.">
        A chef (your class) doesn't drive to a farm and grow tomatoes before cooking. A supplier (the Spring
        container) delivers exactly the ingredients the kitchen asked for. The chef never learns to farm — they just
        declare "I need tomatoes," and trust the delivery to show up. If the supplier switches farms, the chef never
        notices.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Instead of a class building the things it needs, Spring builds them and hands them over.</p>}
        developer={
          <p>
            A class declares its dependencies — usually as constructor parameters — instead of instantiating them
            with <code>new</code>. The Spring <code>ApplicationContext</code> resolves those dependencies at startup
            and injects them, so the class never needs to know which concrete implementation it received.
          </p>
        }
        interview={
          <p>
            IoC is the principle; DI is one implementation of it (others include the service locator pattern, which
            Spring also supports but discourages). Spring's container performs DI via reflection at
            bean-instantiation time, resolving constructor parameters (or setter/field targets) against its registry
            of bean definitions, based on type and, when ambiguous, qualifier metadata.
          </p>
        }
      />

      <h2>Why does this actually matter?</h2>
      <p>
        Compare the same class written two ways. Toggle between the tabs and look at what changes when a class
        builds its own dependency versus declaring one.
      </p>
      <div className="not-prose">
        <Tabs defaultValue="manual">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="manual">Manual instantiation</TabsTrigger>
            <TabsTrigger value="injected">Dependency injection</TabsTrigger>
          </TabsList>
          <TabsContent value="manual" className="mt-3 space-y-3">
            <CodeBlock filename="OrderService.java (tightly coupled)" code={tightlyCoupled} />
            <StepFlowDiagram title="What happens" steps={manualSteps} autoPlayMs={1100} />
          </TabsContent>
          <TabsContent value="injected" className="mt-3 space-y-3">
            <CodeBlock filename="OrderService.java (injected)" code={injected} />
            <StepFlowDiagram title="What happens" steps={injectedSteps} autoPlayMs={1100} />
          </TabsContent>
        </Tabs>
      </div>

      <Callout variant="warning">
        The tightly-coupled version isn't "wrong" Java — it compiles and runs fine. The problem only shows up later:
        when you need a test double, a second payment provider, or a mock for a unit test, and discover the only way
        to change it is editing <code>OrderService</code> itself.
      </Callout>

      <h2>Watch it happen</h2>
      <p>
        There's no live Java running in this page, so instead: click through what the container actually does the
        moment it builds one bean and wires its one dependency.
      </p>
      <BeanWiringDemo />

      <Callout variant="tip" title="Testability is the payoff you'll feel first">
        With a dependency injected through the constructor, a unit test can pass in a fake <code>PaymentClient</code>{" "}
        that never makes a real network call — no test framework magic required, just plain Java.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="field injection instead of constructor injection"
        wrong={`@Autowired\nprivate PaymentClient paymentClient;`}
        right={`private final PaymentClient paymentClient;\n\npublic OrderService(PaymentClient paymentClient) {\n    this.paymentClient = paymentClient;\n}`}
        explanation={
          <p>
            Field injection hides the class's real dependencies (you have to read every field to know what it needs),
            can't be marked <code>final</code>, and makes the class much harder to construct in a plain unit test.
            Constructor injection makes every dependency visible in one signature and impossible to leave unset.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What does Dependency Injection actually change about how OrderService gets a PaymentClient?"
        options={[
          { id: "a", text: "OrderService no longer needs a PaymentClient at all" },
          { id: "b", text: "OrderService declares what it needs; Spring decides which implementation to supply" },
          { id: "c", text: "PaymentClient becomes a static utility class" },
          { id: "d", text: "It has no effect on testing" },
        ]}
        correctId="b"
        explanation="DI doesn't remove the dependency — it inverts who's responsible for creating it. OrderService declares the need (via its constructor); the Spring container resolves and supplies the actual instance."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Refactor to constructor injection"
        hint={
          <p>
            Add a <code>private final EmailSender emailSender</code> field, then a constructor that takes an{" "}
            <code>EmailSender</code> parameter and assigns it.
          </p>
        }
      >
        This class currently builds its own dependency: <code>private final EmailSender emailSender = new
        SmtpEmailSender();</code>. Rewrite it to use constructor injection instead, the same way{" "}
        <code>OrderService</code> did above.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Is Dependency Injection the same thing as Inversion of Control?"
        answer={
          <p>
            No — IoC is the broader principle: control over object creation is inverted, moved out of the class
            itself. DI is <em>one way</em> to implement that principle, and the way Spring primarily uses. Other
            valid implementations exist, like the service locator pattern, where a class asks a central registry for
            its dependencies by name at runtime instead of having them injected up front. Spring supports both
            historically, but DI — especially constructor injection — is the recommended, idiomatic approach because
            it keeps dependencies explicit and testable.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Inversion of Control: a class no longer creates the objects it depends on.",
          "Dependency Injection is Spring's implementation of IoC — dependencies are supplied, not self-created.",
          "Constructor injection makes dependencies explicit, immutable, and easy to test.",
          "Field injection (@Autowired on a field) hides dependencies and complicates testing — avoid it.",
          "The payoff is real: swap implementations or inject test doubles without touching the class that uses them.",
        ]}
      />
    </>
  )
}
