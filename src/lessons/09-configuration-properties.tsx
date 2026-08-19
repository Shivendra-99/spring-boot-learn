import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CodeWalkthrough, type WalkthroughStep } from "@/components/lesson/code-walkthrough"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const scatteredValues = `@Service
public class MailService {

    @Value("\${app.mail.from-address}")
    private String fromAddress;

    @Value("\${app.mail.retry-count:3}")
    private int retryCount;

    @Value("\${app.mail.timeout-ms:5000}")
    private long timeoutMs;

    // Every new mail setting means another @Value field here.
}`

const yamlBlock = `app:
  mail:
    from-address: orders@shop.example
    retry-count: 3
    timeout-ms: 5000`

const propertiesClass = `@ConfigurationProperties(prefix = "app.mail")
public record MailProperties(
    String fromAddress,
    int retryCount,
    long timeoutMs
) {}`

const usageClass = `@Service
public class MailService {

    private final MailProperties mailProperties;

    public MailService(MailProperties mailProperties) {
        this.mailProperties = mailProperties;
    }

    public void send(String to, String body) {
        // mailProperties.fromAddress(), .retryCount(), .timeoutMs()
        // all type-checked, all in one place
    }
}`

const walkthroughSteps: WalkthroughStep[] = [
  { id: "annotation", label: "@ConfigurationProperties(prefix = ...)", detail: "Tells Spring which top-level key in application.yml this record maps to — everything nested under app.mail.", lines: 1 },
  { id: "record", label: "A plain Java record", detail: "Each record component becomes one bound property. No getters or setters to write — records generate them.", lines: [2, 6] },
  { id: "binding", label: "Relaxed binding does the matching", detail: "fromAddress binds from from-address in YAML — the same camelCase/kebab-case matching from application.properties.", lines: 3 },
]

export default function ConfigurationPropertiesLesson() {
  return (
    <>
      <p>
        <code>@Value</code> works fine for one or two settings. Once a feature grows to five, ten, or twenty related
        properties, it turns into scattered, repetitive, string-key-typo-prone noise.{" "}
        <code>@ConfigurationProperties</code> is the fix — bind an entire block of configuration to one type-safe
        object.
      </p>

      <h2>The problem it replaces</h2>
      <CodeBlock filename="MailService.java (before)" code={scatteredValues} />

      <Callout variant="warning">
        Every one of those <code>@Value</code> strings is checked at runtime, not compile time. Misspell{" "}
        <code>app.mail.form-address</code> and Java won't catch it — you'll only find out when the field silently
        stays <code>null</code>.
      </Callout>

      <AnalogyCard title="@ConfigurationProperties is a labeled shipping container, not loose boxes.">
        Sending twenty individual boxes (each a <code>@Value</code>) means twenty chances to lose one, mislabel one,
        or send it to the wrong address. A single container with a manifest — one object holding every related
        setting — arrives as one unit, and the manifest itself tells you if something's missing.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Instead of pulling in settings one at a time, you group related settings into one object that Spring fills in for you automatically.</p>}
        developer={
          <p>
            <code>@ConfigurationProperties(prefix = "...")</code> on a class (or a Java record, since Spring Boot 3)
            binds every matching key under that prefix to a constructor parameter or field, using the same relaxed
            binding rules that power <code>@Value</code> — so <code>from-address</code> in YAML matches{" "}
            <code>fromAddress</code> in Java automatically.
          </p>
        }
        interview={
          <p>
            Records are the preferred target as of Spring Boot 3: constructor binding is used automatically (no{" "}
            <code>@ConstructorBinding</code> needed, since a record only has one canonical constructor), the object
            is immutable, and validation annotations like <code>@NotBlank</code> can be applied directly to record
            components when the class is also annotated <code>@Validated</code>, failing startup fast if
            configuration is missing or malformed.
          </p>
        }
      />

      <h2>The same settings, bound as one object</h2>
      <CodeBlock language="yaml" filename="application.yml" code={yamlBlock} />
      <CodeWalkthrough
        title="MailProperties.java"
        filename="MailProperties.java"
        code={propertiesClass}
        steps={walkthroughSteps}
        autoPlayMs={2600}
      />

      <p>Inject it exactly like any other bean — no more scattered strings, and every field is type-checked at compile time.</p>
      <CodeBlock filename="MailService.java (after)" code={usageClass} />

      <Callout variant="tip">
        For this binding to run, the properties class needs to become a bean — either annotate it{" "}
        <code>@Component</code> directly, or add <code>@ConfigurationPropertiesScan</code> on your main application
        class to have Spring find every <code>@ConfigurationProperties</code> class automatically.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="a prefix that doesn't match the actual YAML structure"
        wrong={`@ConfigurationProperties(prefix = "mail")  // top-level "mail:", not "app.mail:"`}
        right={`@ConfigurationProperties(prefix = "app.mail")  // matches\n// app:\n//   mail:\n//     from-address: ...`}
        explanation={
          <p>
            The prefix has to exactly match the nested path in your configuration file. Get it wrong and every field
            silently binds to its default value (or stays unset) instead of failing loudly — always double-check the
            prefix against the actual YAML nesting.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why are Java records the preferred type for @ConfigurationProperties in modern Spring Boot?"
        options={[
          { id: "a", text: "Records are faster at runtime than regular classes" },
          { id: "b", text: "Records use constructor binding automatically and are immutable, with no boilerplate getters/setters" },
          { id: "c", text: "Only records support relaxed binding" },
          { id: "d", text: "Regular classes are no longer supported at all" },
        ]}
        correctId="b"
        explanation="A record's single canonical constructor is used for binding automatically, its fields are immutable by nature, and it needs no manually written getters or setters — all of which fit configuration objects well."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Group scattered settings"
        hint={<p>Group them under one prefix like app.rate-limit, with fields like requestsPerMinute and burstSize.</p>}
      >
        A class currently has <code>@Value("${'${rate.limit.requests-per-minute}'}")</code> and{" "}
        <code>@Value("${'${rate.limit.burst-size}'}")</code> as two separate fields. Sketch the{" "}
        <code>@ConfigurationProperties</code> record you'd replace them with.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="How does Spring know to bind app.mail.from-address in YAML to a fromAddress field in Java?"
        answer={
          <p>
            This is the same relaxed binding mechanism used everywhere in Spring Boot's configuration system, not
            something specific to <code>@ConfigurationProperties</code>. Kebab-case (<code>from-address</code>),
            camelCase (<code>fromAddress</code>), and even environment-variable style (<code>FROM_ADDRESS</code>) are
            all normalized to the same canonical form internally before matching, so a configuration key written
            naturally for its source format (hyphenated in YAML, upper-snake in a shell) still lands on the correctly
            named Java field without any extra mapping code.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "@ConfigurationProperties binds a whole block of related configuration to one type-safe object.",
          "Prefer a Java record — constructor binding is automatic, and the result is immutable.",
          "The prefix must exactly match the nested structure of your properties/YAML file.",
          "The class needs to be a bean itself — via @Component or @ConfigurationPropertiesScan.",
          "It replaces scattered, typo-prone @Value calls with one compile-time-checked object.",
        ]}
      />
    </>
  )
}
