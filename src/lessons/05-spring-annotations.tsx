import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const stereotypes = `@Component        // generic — any Spring-managed bean
@Service          // business logic layer
@Repository       // data access layer (adds exception translation)
@Controller       // web layer, returns view names
@RestController   // web layer, returns response bodies directly`

const wiringExample = `public interface NotificationSender {
    void send(String message);
}

@Service("email")
public class EmailSender implements NotificationSender { /* ... */ }

@Service("sms")
public class SmsSender implements NotificationSender { /* ... */ }

@Service
public class AlertService {

    private final NotificationSender sender;

    // Two beans implement NotificationSender — @Qualifier
    // tells Spring exactly which one to inject here.
    public AlertService(@Qualifier("email") NotificationSender sender) {
        this.sender = sender;
    }
}`

const valueExample = `@Component
public class MailProperties {

    @Value("\${mail.from-address}")
    private String fromAddress;

    @Value("\${mail.retry-count:3}")  // ":3" is the default if unset
    private int retryCount;
}`

export default function SpringAnnotationsLesson() {
  return (
    <>
      <p>
        Open almost any Spring Boot file and you'll see a wall of <code>@Something</code> above class and method
        declarations. They look intimidating in bulk, but each one is doing one narrow, specific job. This lesson is
        the map.
      </p>

      <h2>The stereotype annotations</h2>
      <p>
        These mark a class as a Spring-managed bean. Functionally, component scanning treats all of them
        identically — the names exist to communicate <em>intent</em> to other developers (and tooling) about what
        layer a class belongs to.
      </p>
      <CodeBlock language="java" code={stereotypes} />

      <AnalogyCard title="Stereotype annotations are job titles on a name badge, not different employment contracts.">
        A "Service" and a "Repository" both work for the same company (they're both beans, managed the same way).
        The title on their badge just tells other people what kind of work to expect from them — it doesn't change
        their paycheck or their contract.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Most annotations either say "make this a bean" or "here's a setting" or "wire this dependency in."</p>}
        developer={
          <p>
            Stereotype annotations (<code>@Component</code> and its specializations) drive component scanning.{" "}
            <code>@Autowired</code> and constructor parameters drive dependency injection. <code>@Configuration</code>{" "}
            + <code>@Bean</code> registers beans explicitly. <code>@Value</code> pulls a single external property
            into a field.
          </p>
        }
        interview={
          <p>
            <code>@Repository</code> is the one stereotype with a real behavioral difference beyond semantics: Spring
            wraps repository beans with a <code>PersistenceExceptionTranslationPostProcessor</code>-backed proxy that
            converts platform-specific exceptions (e.g. a JDBC <code>SQLException</code>) into Spring's unified{" "}
            <code>DataAccessException</code> hierarchy, so calling code doesn't need to catch a vendor-specific type.
          </p>
        }
      />

      <h2>Disambiguating when there's more than one implementation</h2>
      <p>
        Constructor injection works by matching on <em>type</em>. That breaks down the moment two beans implement the
        same interface — Spring has no way to guess which one you meant, and refuses to start rather than pick
        arbitrarily. <code>@Qualifier</code> resolves the ambiguity by name.
      </p>
      <CodeBlock filename="AlertService.java" code={wiringExample} />

      <Callout variant="tip">
        The alternative to <code>@Qualifier</code> is marking one implementation <code>@Primary</code> — that makes
        it the default choice whenever no qualifier is given, while still allowing a specific injection point to ask
        for the other one explicitly.
      </Callout>

      <h2>Pulling in a single configuration value</h2>
      <p>
        For one-off values, <code>@Value</code> reads directly from your <code>application.properties</code> (you'll
        see the full configuration picture in the next lesson).
      </p>
      <CodeBlock filename="MailProperties.java" code={valueExample} />

      <h2>Common mistakes</h2>
      <CommonMistake
        title="forgetting the annotation entirely"
        wrong={`public class InvoiceService {\n    // no annotation — Spring never sees this class\n}`}
        right={`@Service\npublic class InvoiceService {\n    // now it's a bean\n}`}
        explanation={
          <p>
            A class with no stereotype annotation and no matching <code>@Bean</code> method is just a plain Java
            class as far as Spring is concerned. Anything that tries to inject it fails at startup with{" "}
            <code>NoSuchBeanDefinitionException</code>.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Two classes implement the same interface, both annotated @Service. What happens if a third class injects that interface with no @Qualifier?"
        options={[
          { id: "a", text: "Spring picks the first one it finds alphabetically" },
          { id: "b", text: "Spring starts fine and injects null" },
          { id: "c", text: "The application fails to start with an ambiguous-dependency error" },
          { id: "d", text: "Both beans are merged into one" },
        ]}
        correctId="c"
        explanation="Spring refuses to guess. Without @Qualifier or one implementation marked @Primary, startup fails with a NoUniqueBeanDefinitionException rather than silently picking one."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Pick the right stereotype"
        hint={<p>Think about which layer directly talks to the database, and which specific benefit that annotation adds.</p>}
      >
        You're writing a class that runs raw JPQL queries against the database. Which stereotype annotation should it
        get, and what real (not just naming) benefit does that specific choice give you?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Is there any functional difference between @Component and @Service?"
        answer={
          <p>
            None that affects how the bean behaves at runtime — both are registered as beans by component scanning in
            exactly the same way. The distinction is purely for readability and intent: <code>@Service</code> tells
            another developer (or a static analysis tool) "this class holds business logic," while{" "}
            <code>@Component</code> makes no claim about role. Some tools and architectural linters do use the
            specific annotation to enforce layering rules, but Spring's core container treats them identically.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "@Component, @Service, @Repository, @Controller, and @RestController all register a bean — they differ in intent, not mechanism.",
          "@Repository additionally translates database exceptions into Spring's unified DataAccessException hierarchy.",
          "@Qualifier picks a specific bean by name when multiple beans implement the same interface.",
          "@Primary marks a default implementation, used whenever no @Qualifier is given.",
          "@Value reads a single external property into a field, with an optional default via the \":\" syntax.",
        ]}
      />
    </>
  )
}
