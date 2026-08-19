import { FileCode2, Terminal, FlaskConical, Settings2, Layers } from "lucide-react"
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"

const propertiesFile = `server.port=8081

spring.datasource.url=jdbc:postgresql://localhost:5432/shop
spring.datasource.username=shop_app
spring.datasource.password=\${DB_PASSWORD}

logging.level.org.springframework.web=DEBUG

app.mail.from-address=orders@shop.example
app.mail.retry-count=3`

const yamlFile = `server:
  port: 8081

spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/shop
    username: shop_app
    password: \${DB_PASSWORD}

logging:
  level:
    org.springframework.web: DEBUG

app:
  mail:
    from-address: orders@shop.example
    retry-count: 3`

const precedenceSteps: FlowStep[] = [
  { id: "cli", label: "1. Command-line arguments", detail: "--server.port=9090 passed when starting the jar. Highest priority — always wins.", icon: Terminal, tone: "warning" },
  { id: "env", label: "2. Environment variables", detail: "SERVER_PORT=9090 in the shell or container. Common for secrets and deploy-time overrides.", icon: Settings2 },
  { id: "profile", label: "3. application-{profile}.properties", detail: "Only loaded when that profile is active — e.g. application-prod.properties.", icon: Layers },
  { id: "base", label: "4. application.properties", detail: "The base file, always loaded, providing defaults for everything not overridden above it.", icon: FileCode2, tone: "success" },
]

export default function ApplicationPropertiesLesson() {
  return (
    <>
      <p>
        Hardcoding a database URL or a server port directly into Java code means recompiling every time it needs to
        change. Spring Boot's answer is <strong>externalized configuration</strong> — settings live outside your
        code, and Spring reads them in at startup.
      </p>

      <h2>Where configuration lives</h2>
      <p>
        By convention, Spring Boot looks for <code>application.properties</code> or <code>application.yml</code> in{" "}
        <code>src/main/resources</code>. Both formats configure the exact same underlying settings — pick whichever
        reads better to you, or whichever your team has already standardized on.
      </p>

      <div className="not-prose">
        <Tabs defaultValue="properties">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="properties">application.properties</TabsTrigger>
            <TabsTrigger value="yaml">application.yml</TabsTrigger>
          </TabsList>
          <TabsContent value="properties" className="mt-3">
            <CodeBlock language="properties" filename="application.properties" code={propertiesFile} />
          </TabsContent>
          <TabsContent value="yaml" className="mt-3">
            <CodeBlock language="yaml" filename="application.yml" code={yamlFile} />
          </TabsContent>
        </Tabs>
      </div>

      <AnalogyCard title="Configuration is a dashboard, not a decision baked into the machine.">
        Imagine your app is a machine with dials on the outside — port number, database address, log verbosity.
        Hardcoding a value is welding the dial in place. Externalized configuration keeps every dial turnable from
        outside the machine, without opening it up and rewiring anything.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Configuration files hold settings — like the port number or database address — outside your Java code, so you can change them without recompiling.</p>}
        developer={
          <p>
            Spring Boot binds properties into a unified <code>Environment</code> abstraction at startup, resolved
            from multiple sources (files, environment variables, command-line args) according to a defined precedence
            order, then makes them available via <code>@Value</code> or <code>@ConfigurationProperties</code>.
          </p>
        }
        interview={
          <p>
            Property resolution uses <strong>relaxed binding</strong>: <code>app.mail.from-address</code> in a
            properties file, <code>APP_MAIL_FROM_ADDRESS</code> as an environment variable, and{" "}
            <code>app.mail.fromAddress</code> as a camelCase Java field are all treated as the same logical property.
            This is what lets the same configuration key work naturally across files, shell environments, and Java
            naming conventions.
          </p>
        }
      />

      <h2>What wins when the same setting is set twice</h2>
      <p>
        It's common to set a default in <code>application.properties</code> and override it at deploy time. Spring
        Boot resolves conflicts using a defined precedence order — here are the four you'll hit most often, highest
        priority first.
      </p>
      <StepFlowDiagram title="Property source precedence (simplified)" steps={precedenceSteps} autoPlayMs={1600} />

      <Callout variant="info">
        This is a simplified subset — Spring Boot actually defines over a dozen property sources. In practice,
        remembering "command line beats environment variables beats profile-specific file beats base file" covers
        the vast majority of real situations.
      </Callout>

      <h2>Reading a value back into your code</h2>
      <p>
        The <code>{"${...}"}</code> placeholder syntax in the properties file above (<code>{"${DB_PASSWORD}"}</code>)
        pulls from an environment variable at startup — exactly how a database password should be supplied, never
        committed as plain text.
      </p>

      <Callout variant="warning" title="Never commit real secrets to application.properties">
        A password or API key written directly into a config file gets committed to version control the moment
        someone runs <code>git add .</code>. Use environment variable placeholders, or a dedicated secrets manager,
        for anything sensitive.
      </Callout>

      <div className="not-prose flex items-start gap-3 rounded-lg border px-4 py-3 text-sm">
        <FlaskConical className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-muted-foreground">
          The next lesson on <strong>Profiles</strong> covers exactly how to have a different{" "}
          <code>application.properties</code> per environment — this lesson is just the mechanics of one file.
        </p>
      </div>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="committing real secrets to the repo"
        wrong={`spring.datasource.password=hunter2`}
        right={`spring.datasource.password=\${DB_PASSWORD}`}
        explanation={
          <p>
            The right-hand version reads the actual value from an environment variable set outside the codebase —
            the file itself never contains the secret, so it's safe to commit.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Between a command-line argument and application.properties setting the same key, which one wins?"
        options={[
          { id: "a", text: "application.properties always wins" },
          { id: "b", text: "The command-line argument wins" },
          { id: "c", text: "Spring throws a startup error on conflict" },
          { id: "d", text: "Whichever was declared first in the file" },
        ]}
        correctId="b"
        explanation="Command-line arguments sit at the top of Spring Boot's property source precedence — they override environment variables, which override profile-specific files, which override the base application.properties."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Externalize a hardcoded value"
        hint={<p>Move the value into application.properties under a key like app.api.timeout-ms, then read it with @Value("${'${app.api.timeout-ms}'}").</p>}
      >
        A teammate hardcoded <code>private static final int TIMEOUT_MS = 5000;</code> directly in a Java class. How
        would you externalize it so it can change per environment without a rebuild?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What is 'relaxed binding' and why does it matter?"
        answer={
          <p>
            Relaxed binding is Spring Boot's rule for treating equivalent property names across different naming
            conventions as the same logical property. <code>app.mail.from-address</code> in a properties file,{" "}
            <code>APP_MAIL_FROM_ADDRESS</code> as a shell environment variable, and a camelCase{" "}
            <code>fromAddress</code> Java field are all resolved to the same value. It matters because environment
            variables can't contain dots or mixed case reliably across every operating system and shell — relaxed
            binding is what lets the exact same configuration key work naturally as a file property, a container
            environment variable, and a Java field, without three different names to remember.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "application.properties and application.yml configure the same settings — pick one format per project.",
          "Spring Boot resolves the same key from multiple sources: command line, environment variables, profile files, base file.",
          "Command-line arguments have the highest precedence; the base application.properties has the lowest.",
          "Never write real secrets directly into a config file — use an environment variable placeholder instead.",
          "Relaxed binding lets one logical property work as app.foo-bar, APP_FOO_BAR, and fooBar interchangeably.",
        ]}
      />
    </>
  )
}
