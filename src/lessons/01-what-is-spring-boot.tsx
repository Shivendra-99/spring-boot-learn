import { PackagePlus, Wand2, Server, Rocket } from "lucide-react"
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

const pomSnippet = `<parent>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-parent</artifactId>
  <version>3.5.0</version>
</parent>

<dependencies>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
  </dependency>
</dependencies>`

const mainClass = `@SpringBootApplication
public class ShopApplication {
    public static void main(String[] args) {
        SpringApplication.run(ShopApplication.class, args);
    }
}

@RestController
class HelloController {
    @GetMapping("/hello")
    public String hello() {
        return "Hello, Spring Boot!";
    }
}`

const bootSteps: FlowStep[] = [
  { id: "starter", label: "1. Add a starter", detail: "spring-boot-starter-web pulls in Spring MVC, an embedded Tomcat, and Jackson for JSON — all in one dependency.", icon: PackagePlus },
  { id: "autoconfig", label: "2. Auto-configuration runs", detail: "Because Spring MVC is on the classpath, Spring Boot registers a DispatcherServlet and sensible default beans for you.", icon: Wand2 },
  { id: "server", label: "3. Embedded server starts", detail: "No separate Tomcat install needed — it's bundled inside your app and starts when main() runs.", icon: Server },
  { id: "ready", label: "4. Your app is live", detail: "SpringApplication.run() finishes, and http://localhost:8080/hello is already answering requests.", icon: Rocket, tone: "success" },
]

export default function WhatIsSpringBootLesson() {
  return (
    <>
      <p>
        If you've written plain Java before, you already know the pain: wiring objects together by hand, configuring
        a web server, and writing the same setup code in every new project. <strong>Spring Boot</strong> exists to
        make that first hour of a project — and every hour after it — dramatically less painful.
      </p>

      <h2>Spring, Spring Framework, Spring Boot — untangling the names</h2>
      <p>
        <strong>Spring Framework</strong> is the underlying toolkit: dependency injection, web MVC, data access,
        security, and more. It's powerful, but for years it meant a lot of manual configuration — XML files, or
        verbose Java config classes — before you could run anything. <strong>Spring Boot</strong> is built on top of
        Spring Framework. It doesn't replace any of that power; it adds <em>opinionated defaults</em> so you get a
        working, production-ready application almost immediately, and only override the defaults when you actually
        need something different.
      </p>

      <AnalogyCard title="Spring Framework is a fully-stocked workshop. Spring Boot is a shed someone already built for you.">
        Spring Framework hands you every tool you could want — but you still have to decide what to build and bolt
        the pieces together yourself. Spring Boot looks at what you're trying to build (a web API, say), picks
        sensible tools for you, and assembles a working structure. You can still swap out any piece — it's not
        locked shut — but you don't start from a pile of lumber.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Spring Boot is a way to start a Java web application in minutes instead of hours, with almost no setup.</p>}
        developer={
          <p>
            Spring Boot is a layer on top of the Spring Framework that provides auto-configuration, a curated set of
            "starter" dependencies, and an embedded servlet container, so a production-ready application can run from
            a single <code>main</code> method with minimal explicit configuration.
          </p>
        }
        interview={
          <p>
            Spring Boot's auto-configuration mechanism inspects the classpath and existing bean definitions at
            startup, then conditionally registers beans via <code>@Conditional</code>-family annotations (
            <code>@ConditionalOnClass</code>, <code>@ConditionalOnMissingBean</code>, and others). It embeds a
            servlet container rather than requiring a separately deployed WAR, and packages the application as a
            self-contained executable "fat jar."
          </p>
        }
      />

      <h2>What problem it actually solves</h2>
      <p>
        Before Spring Boot, starting a new Spring web project meant configuring a <code>DispatcherServlet</code> by
        hand, wiring a view resolver, setting up a database connection pool, and deploying a WAR file to an
        externally installed Tomcat — often 100+ lines of configuration before you'd written a single feature. Spring
        Boot collapses almost all of that into two things: a dependency you add, and an annotation you put on your
        main class.
      </p>

      <Callout variant="info" title="The starter + auto-configuration combo">
        Add <code>spring-boot-starter-web</code> to your build file, and Spring Boot notices Spring MVC is now on the
        classpath. It registers a <code>DispatcherServlet</code>, a JSON converter, an embedded Tomcat, and dozens of
        other beans — all without you writing a single line of configuration for them.
      </Callout>

      <CodeBlock language="xml" filename="pom.xml (excerpt)" code={pomSnippet} />

      <h2>From an empty project to a running endpoint</h2>
      <p>Here's genuinely everything needed to answer HTTP requests in a Spring Boot app — walk through what happens when it starts.</p>
      <CodeBlock filename="ShopApplication.java" code={mainClass} />
      <StepFlowDiagram title="What happens when main() runs" steps={bootSteps} autoPlayMs={1500} />

      <Callout variant="tip" title="@SpringBootApplication is doing a lot by itself">
        That one annotation is actually three combined: <code>@Configuration</code> (this class can define beans),{" "}
        <code>@EnableAutoConfiguration</code> (turn on the auto-configuration magic), and <code>@ComponentScan</code>{" "}
        (find every <code>@Component</code> in this package and below). You'll meet all three individually in later
        lessons.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="thinking Spring Boot is a separate framework from Spring"
        wrong={`"I'll learn Spring Boot instead of Spring."`}
        right={`Spring Boot IS Spring — with defaults\napplied. Learning one teaches the other.`}
        explanation={
          <p>
            Every Spring Boot app is a Spring application underneath. Dependency injection, the{" "}
            <code>ApplicationContext</code>, beans — all of it is plain Spring Framework. Spring Boot just removes
            the setup tax on top of it.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What is the main thing Spring Boot adds on top of the Spring Framework?"
        options={[
          { id: "a", text: "A completely new dependency injection system" },
          { id: "b", text: "Auto-configuration, starter dependencies, and an embedded server" },
          { id: "c", text: "A replacement for the Java language" },
          { id: "d", text: "A requirement to use XML configuration" },
        ]}
        correctId="b"
        explanation="Spring Boot doesn't replace Spring's core concepts — it adds opinionated auto-configuration, curated starter dependencies, and an embedded server so you get a running app with minimal setup."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Pick the right starter"
        hint={<p>Think about what "starter" name would bundle a web server, a JSON converter, and Spring MVC together.</p>}
      >
        You're building a REST API that needs to accept and return JSON over HTTP. Which single Spring Boot starter
        dependency gets you there fastest?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="If Spring Boot just adds defaults, why not configure everything by hand and stick with plain Spring?"
        answer={
          <p>
            You could — nothing Spring Boot does is impossible in plain Spring, since it's built entirely from
            standard Spring Framework features. The value is speed and consistency: instead of every project
            reinventing its own web server setup, JSON configuration, and dependency wiring, Spring Boot encodes the
            sensible default once. You still have full control — every auto-configured bean can be overridden by
            defining your own — you just don't pay the setup cost unless you actually deviate from the default.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Spring Boot is built on top of the Spring Framework, not a replacement for it.",
          "Starters are curated dependency bundles — one starter often replaces a dozen manual dependencies.",
          "Auto-configuration inspects the classpath and registers sensible default beans automatically.",
          "The embedded server means your app is a self-contained, runnable jar — no external Tomcat install.",
          "@SpringBootApplication combines @Configuration, @EnableAutoConfiguration, and @ComponentScan.",
        ]}
      />
    </>
  )
}
