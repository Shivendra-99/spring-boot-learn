import { ScanSearch, ListChecks, CircleCheck, CircleX, Bug } from "lucide-react"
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

const simplifiedAutoConfig = `@AutoConfiguration
@ConditionalOnClass(DataSource.class)          // only if a DataSource type is on the classpath
public class DataSourceAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean(DataSource.class) // only if YOU haven't defined one already
    public DataSource dataSource(DataSourceProperties props) {
        return props.initializeDataSourceBuilder().build();
    }
}`

const overrideExample = `@Configuration
public class MyDataSourceConfig {

    @Bean
    public DataSource dataSource() {
        // Your bean exists now — DataSourceAutoConfiguration's
        // @ConditionalOnMissingBean sees this and backs off entirely.
        return new HikariDataSource(myCustomHikariConfig());
    }
}`

const evalSteps: FlowStep[] = [
  { id: "scan", label: "1. Classpath scan", detail: "At startup, Spring Boot checks which auto-configuration candidates exist (each starter registers its own).", icon: ScanSearch },
  { id: "conditions", label: "2. Evaluate conditions", detail: "Each candidate's @ConditionalOnClass, @ConditionalOnProperty, etc. are checked against your classpath and config.", icon: ListChecks },
  { id: "check-existing", label: "3. Check for your own bean", detail: "@ConditionalOnMissingBean asks: has the developer already defined a bean of this type?", icon: CircleX },
  { id: "decide", label: "4a. No bean yet → register default", detail: "The auto-configuration's own @Bean method runs, providing a sensible default.", icon: CircleCheck, tone: "success" },
]

export default function AutoConfigurationLesson() {
  return (
    <>
      <p>
        Add <code>spring-boot-starter-data-jpa</code> and a database driver, and a working{" "}
        <code>DataSource</code> just... exists. No one wrote that bean. This lesson demystifies exactly how — and
        why it's not actually magic, just a lot of well-organized conditional logic.
      </p>

      <h2>The mechanism, stripped down</h2>
      <p>
        Every starter you add brings along <strong>auto-configuration classes</strong> — ordinary{" "}
        <code>@Configuration</code> classes with <code>@Bean</code> methods, gated behind conditional annotations.
        Here's a simplified version of the real one that configures your database connection.
      </p>
      <CodeBlock filename="DataSourceAutoConfiguration.java (simplified)" code={simplifiedAutoConfig} />

      <AnalogyCard title="Auto-configuration is a very well-prepared substitute teacher.">
        It shows up ready to run the class using the standard lesson plan — but the moment the real teacher (you)
        leaves a note on the desk saying "I've got this one," the substitute steps back immediately and lets you
        teach it your way. It never overrides you; it only fills in when nobody else is planning to.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Spring Boot looks at what libraries you added and fills in sensible default setup for you — but only for the parts you haven't already configured yourself.</p>}
        developer={
          <p>
            Auto-configuration classes are ordinary <code>@Configuration</code> classes, discovered via an entry in{" "}
            <code>META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports</code>, each
            guarded by <code>@Conditional</code>-family annotations that check the classpath, existing beans, and
            configuration properties before registering anything.
          </p>
        }
        interview={
          <p>
            The key annotation is <code>@ConditionalOnMissingBean</code> — auto-configuration classes are processed
            after user-defined <code>@Configuration</code> classes specifically so this condition can check whether
            you've already supplied a bean of that type. This ordering is what makes the whole system a "fill the
            gaps" mechanism rather than an "override the developer" one.
          </p>
        }
      />

      <h2>Taking over from auto-configuration</h2>
      <p>
        The moment you define your own bean of a type auto-configuration also provides, yours wins — automatically,
        with nothing to disable or turn off.
      </p>
      <CodeBlock filename="MyDataSourceConfig.java" code={overrideExample} />

      <h2>The decision, step by step</h2>
      <StepFlowDiagram title="Evaluating one auto-configuration candidate" steps={evalSteps} autoPlayMs={1700} />

      <Callout variant="tip" title="You can see exactly what happened">
        Run your app with <code>--debug</code>, and Spring Boot prints a full auto-configuration report: every
        candidate that matched (and why), and every one that was excluded (and why not). It turns "magic" into a
        readable log.
      </Callout>

      <div className="not-prose flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
        <Bug className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-muted-foreground">
          The Actuator's <code>/actuator/conditions</code> endpoint (covered later, in the Production section) shows
          the exact same report at runtime, without needing a restart with a debug flag.
        </p>
      </div>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="assuming auto-configuration always overrides your bean"
        wrong={`"I defined my own DataSource but Spring Boot\nkeeps overriding it with its own default."`}
        right={`It's actually the reverse: your bean wins,\nand auto-configuration backs off silently.`}
        explanation={
          <p>
            If your custom bean isn't taking effect, the real cause is almost always something else — a typo in a{" "}
            <code>@Bean</code> method's return type, the bean living in a package outside component scanning, or two
            conflicting <code>@Configuration</code> classes. Auto-configuration itself is specifically designed to
            never fight you for a bean you've already provided.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="You define your own DataSource bean. What does Spring Boot's auto-configured DataSource do?"
        options={[
          { id: "a", text: "It overrides your bean, since it runs first" },
          { id: "b", text: "Both beans are registered, causing a startup error" },
          { id: "c", text: "It backs off entirely, thanks to @ConditionalOnMissingBean" },
          { id: "d", text: "It merges the two configurations together" },
        ]}
        correctId="c"
        explanation="@ConditionalOnMissingBean checks whether a bean of that type already exists before registering the default. Since your bean is processed first, the auto-configured one simply doesn't register."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Diagnose a missing auto-configuration"
        hint={<p>@ConditionalOnClass means the relevant library has to actually be on the classpath — check the build file, not just the code.</p>}
      >
        A teammate added <code>spring-boot-starter-data-jpa</code> but says "the DataSource auto-configuration isn't
        kicking in." What's the first condition you'd check, based on the simplified auto-configuration class shown
        above?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="How would you find out which auto-configuration classes actually ran for a given Spring Boot app?"
        answer={
          <p>
            Two practical ways. Run the application with the <code>--debug</code> flag (or set{" "}
            <code>debug=true</code> in application.properties) — Spring Boot logs a full auto-configuration report on
            startup, listing every candidate under "Positive matches" and "Negative matches," with the specific
            condition that decided each one. Alternatively, if Actuator is on the classpath, hitting the{" "}
            <code>/actuator/conditions</code> endpoint returns the same report as structured JSON, queryable at
            runtime without restarting the app.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Auto-configuration classes are ordinary @Configuration classes, shipped by starters, gated by conditions.",
          "@ConditionalOnClass checks the classpath; @ConditionalOnMissingBean checks whether you already defined a bean.",
          "Your own beans are processed before auto-configuration, so they always win without any extra setup.",
          "Run with --debug (or check /actuator/conditions) to see exactly what matched and what didn't.",
          "Auto-configuration is designed to fill gaps, never to fight a bean you've already defined.",
        ]}
      />
    </>
  )
}
