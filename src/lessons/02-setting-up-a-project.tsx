import { FolderTree, FileCode2, Settings2, TestTube2, PlayCircle } from "lucide-react"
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
import { StepFlowDiagram, type FlowStep } from "@/components/diagram/step-flow-diagram"

const structureSteps: FlowStep[] = [
  { id: "src", label: "src/main/java/.../ShopApplication.java", detail: "Your base package and the class with main() — everything Spring scans starts from here.", icon: FileCode2 },
  { id: "resources", label: "src/main/resources/application.properties", detail: "Configuration for your app — database URL, server port, and anything else you externalize.", icon: Settings2 },
  { id: "test", label: "src/test/java/...", detail: "A matching test source root, with one generated test that just checks the context loads.", icon: TestTube2 },
  { id: "build", label: "pom.xml or build.gradle", detail: "Your build file — declares the Spring Boot version, starters, and the plugin that builds a runnable jar.", icon: FolderTree },
]

const appClass = `package com.example.shop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ShopApplication {

    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}`

const walkthroughSteps: WalkthroughStep[] = [
  { id: "package", label: "The base package", detail: "com.example.shop is the root Spring scans from. Anything outside this package tree is invisible to component scanning by default.", lines: 1 },
  { id: "annotation", label: "@SpringBootApplication", detail: "Marks this as the app's entry point and configuration root — it's what triggers component scanning and auto-configuration.", lines: 7 },
  { id: "class", label: "The class itself", detail: "A completely ordinary Java class. Nothing about it is magic on its own — the annotation above it is what matters.", lines: 8 },
  { id: "main", label: "public static void main", detail: "The normal Java entry point every JVM program needs.", lines: [10, 12] },
  { id: "run", label: "SpringApplication.run(...)", detail: "This one line builds the ApplicationContext, runs auto-configuration, starts the embedded server, and blocks the thread keeping your app alive.", lines: 11 },
]

const runOutput = `mvn spring-boot:run

...
Tomcat started on port 8080 (http)
Started ShopApplication in 1.412 seconds`

export default function SettingUpAProjectLesson() {
  return (
    <>
      <p>
        Almost nobody writes a Spring Boot project's skeleton by hand. <strong>Spring Initializr</strong> — available
        at start.spring.io, and built directly into IntelliJ and VS Code — generates it for you from a few choices.
        Understanding what it hands you matters more than clicking through the wizard.
      </p>

      <h2>The choices that matter</h2>
      <p>Four decisions shape everything Initializr generates:</p>
      <ul>
        <li><strong>Build tool</strong> — Maven or Gradle. Both work identically well; Maven's XML is more verbose but ubiquitous, Gradle's script is terser.</li>
        <li><strong>Language</strong> — Java, Kotlin, or Groovy. This course uses Java throughout.</li>
        <li><strong>Spring Boot version</strong> — pick the latest stable release unless you have a specific reason not to.</li>
        <li><strong>Dependencies</strong> — the starters you need up front: Spring Web, Spring Data JPA, a database driver, and so on.</li>
      </ul>

      <AnalogyCard title="Initializr is a form that orders your starter kitchen, not the whole restaurant.">
        You pick which appliances to have delivered — a web server, a database connector, a security layer — and
        Initializr ships a kitchen with exactly those appliances already plumbed in and turned on. You still cook the
        actual food; it just saves you from installing the stove yourself.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Spring Initializr is a website that generates a starter Spring Boot project for you, based on what you pick.</p>}
        developer={
          <p>
            Initializr produces a build file (<code>pom.xml</code> or <code>build.gradle</code>) with the Spring Boot
            parent/plugin configured and your chosen starters declared, plus a minimal main application class and an
            empty <code>application.properties</code>.
          </p>
        }
        interview={
          <p>
            The generated <code>pom.xml</code> inherits from <code>spring-boot-starter-parent</code>, which manages
            dependency versions so you don't specify a version per-artifact — every Spring Boot-compatible library
            version is resolved against the Boot release you chose, avoiding version conflicts between starters.
          </p>
        }
      />

      <h2>What actually gets generated</h2>
      <StepFlowDiagram title="The generated project structure" steps={structureSteps} autoPlayMs={1600} />

      <Callout variant="info">
        Everything under <code>src/main/java/com/example/shop</code> (or wherever your base package is) gets scanned
        by Spring automatically. Everything outside it does not — that's the single most common reason a bean
        "mysteriously" doesn't get picked up.
      </Callout>

      <h2>The one class that starts everything</h2>
      <p>This is the entire generated application class — walk through what each part is responsible for.</p>
      <CodeWalkthrough title="ShopApplication.java" filename="ShopApplication.java" code={appClass} steps={walkthroughSteps} autoPlayMs={2800} />

      <h2>Running it</h2>
      <p>
        With the Maven wrapper Initializr includes (<code>mvnw</code>), you don't even need Maven installed globally
        — it downloads the right version for you.
      </p>
      <CodeBlock language="bash" filename="terminal" code={runOutput} />

      <div className="not-prose flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
        <PlayCircle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-muted-foreground">
          "Started ShopApplication in 1.412 seconds" is your confirmation: the ApplicationContext loaded, every bean
          wired successfully, and the embedded Tomcat is listening on port 8080.
        </p>
      </div>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="creating classes outside the base package"
        wrong={`com.example.shop.ShopApplication\ncom.other.package.ProductService  ← never found`}
        right={`com.example.shop.ShopApplication\ncom.example.shop.service.ProductService  ← found`}
        explanation={
          <p>
            <code>@ComponentScan</code> (bundled inside <code>@SpringBootApplication</code>) only looks at the
            package the main class is in, and everything nested below it. A class in a sibling or unrelated package
            is invisible to it and never becomes a bean.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why does it matter which package your @SpringBootApplication class lives in?"
        options={[
          { id: "a", text: "It doesn't matter at all" },
          { id: "b", text: "Component scanning starts from that package and only looks downward" },
          { id: "c", text: "It determines the server port" },
          { id: "d", text: "It changes which build tool you can use" },
        ]}
        correctId="b"
        explanation="@ComponentScan (part of @SpringBootApplication) scans the main class's package and everything nested below it. Classes outside that tree are never picked up as beans."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Spot the structural bug"
        hint={<p>Compare the package of the class with @SpringBootApplication to the package of the class that isn't being found.</p>}
      >
        A teammate says their <code>@Service</code> class isn't being injected anywhere — Spring throws{" "}
        <code>NoSuchBeanDefinitionException</code>. The main class is in <code>com.example.shop</code>. Where's the
        first place you'd check?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What does spring-boot-starter-parent actually do in the pom.xml?"
        answer={
          <p>
            It's a parent POM that centralizes dependency and plugin version management for the entire Spring Boot
            ecosystem. Because your project inherits from it, you can declare a starter like{" "}
            <code>spring-boot-starter-web</code> without specifying a version — the parent POM has already pinned a
            version of every Spring-compatible library that's known to work together for your chosen Boot release.
            It also configures sensible default compiler settings and the Spring Boot Maven plugin used to build the
            executable jar.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Spring Initializr generates a build file, a main class, and empty config — nothing more.",
          "Component scanning only looks at the main class's package and everything nested inside it.",
          "spring-boot-starter-parent centralizes dependency versions so starters don't conflict.",
          "SpringApplication.run() builds the context, runs auto-configuration, and starts the embedded server.",
          "\"Started ... in N seconds\" in the logs means every bean wired successfully.",
        ]}
      />
    </>
  )
}
