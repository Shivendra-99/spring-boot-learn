import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const dockerfile = `# ---- Stage 1: build the jar ----
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY mvnw pom.xml ./
COPY .mvn/ .mvn/
RUN ./mvnw dependency:go-offline
COPY src ./src
RUN ./mvnw package -DskipTests

# ---- Stage 2: run it, without the JDK or build tools ----
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --create-home appuser
USER appuser
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]`

const buildpacksCommand = `./mvnw spring-boot:build-image -Dspring-boot.build-image.imageName=shop/order-service

# No Dockerfile needed at all — the Spring Boot Maven plugin
# uses Cloud Native Buildpacks to produce an equivalent image.`

const layeredJarNote = `# Inside a Spring Boot fat jar, layers.idx separates:
# - dependencies      (change rarely)
# - spring-boot-loader (changes almost never)
# - snapshot-dependencies
# - application        (YOUR code — changes on every build)
#
# A layered Dockerfile copies each layer as a SEPARATE step,
# so Docker's build cache only invalidates the "application"
# layer on a typical code change — not the dependencies layer too.`

export default function DockerizingLesson() {
  return (
    <>
      <p>
        "Works on my machine" is a real problem the moment a service needs to run identically across a developer's
        laptop, a CI pipeline, and production. A container packages the application together with everything it
        needs to run, so the same image behaves the same way everywhere.
      </p>

      <h2>A multi-stage Dockerfile</h2>
      <p>
        The build tools (Maven, the JDK) aren't needed once the jar exists — only to produce it. A multi-stage build
        keeps them out of the final image entirely, shrinking it and reducing its attack surface.
      </p>
      <CodeBlock filename="Dockerfile" code={dockerfile} />

      <AnalogyCard title="A container image is a sealed, labeled shipping crate, not loose cargo on a shared boat.">
        Loose cargo on a shared boat can shift, get mixed up with other cargo, or depend on conditions specific to
        that particular boat. A sealed crate — packed once, labeled precisely — arrives and opens identically
        regardless of which ship, truck, or warehouse handles it next. A container image is exactly that seal: the
        application, its runtime, and its dependencies, packed once and guaranteed to behave the same everywhere.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Docker packages your app together with everything it needs to run, so it behaves exactly the same on any machine — your laptop, a teammate's, or a production server.</p>}
        developer={
          <p>
            A multi-stage <code>Dockerfile</code> builds the jar in one stage (with the JDK and build tools present)
            and copies only the finished artifact into a second, minimal runtime stage — the final image never
            contains Maven, the JDK's compiler, or the source code, only a JRE and the runnable jar.
          </p>
        }
        interview={
          <p>
            Running as a non-root user (<code>USER appuser</code> above) matters specifically in a containerized
            deployment: a process running as root inside a container that's compromised, or that escapes container
            isolation through a kernel vulnerability, has root privileges on whatever it escaped into. It's a small
            addition with a real security payoff, and it's exactly the kind of default-secure practice production
            container images should never skip.
          </p>
        }
      />

      <h2>Skipping the Dockerfile entirely</h2>
      <p>
        Spring Boot's Maven and Gradle plugins can build an equivalent, production-ready image directly, using{" "}
        <strong>Cloud Native Buildpacks</strong> — no hand-written <code>Dockerfile</code> at all.
      </p>
      <CodeBlock language="bash" filename="terminal" code={buildpacksCommand} />

      <Callout variant="tip">
        Buildpacks are a genuinely good default for most teams — they follow security and layering best practices
        automatically, and stay up to date without anyone maintaining a <code>Dockerfile</code> by hand. Reach for a
        hand-written <code>Dockerfile</code> specifically when you need something buildpacks don't support out of
        the box — a particular base image, extra system packages, non-standard build steps.
      </Callout>

      <h2>Why rebuilds can be slow — and how layering fixes it</h2>
      <p>
        Docker caches each build step (layer) and only re-runs steps whose inputs changed. A naive{" "}
        <code>COPY . .</code> followed by one build step invalidates the entire cache on <em>any</em> source change,
        including changes that don't touch dependencies at all — meaning every rebuild re-downloads and re-resolves
        every dependency from scratch.
      </p>
      <CodeBlock code={layeredJarNote} />
      <p>
        A Spring Boot fat jar's internal layers separate rarely-changing dependencies from your actual application
        code. Structuring the <code>Dockerfile</code> (or letting buildpacks handle it) to copy and cache each layer
        separately means a typical code change only invalidates the small "application" layer — dependencies stay
        cached, and rebuilds become dramatically faster.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="running the application as root inside the container"
        wrong={`FROM eclipse-temurin:21-jre\nCOPY target/*.jar app.jar\nENTRYPOINT ["java", "-jar", "app.jar"]  // runs as root by default`}
        right={`FROM eclipse-temurin:21-jre\nRUN useradd --system --create-home appuser\nUSER appuser\nCOPY target/*.jar app.jar\nENTRYPOINT ["java", "-jar", "app.jar"]`}
        explanation={
          <p>
            Without an explicit <code>USER</code> instruction, a container's process runs as root by default — a
            real, avoidable escalation of risk if the container is ever compromised, for essentially zero added
            complexity to switch to a dedicated non-root user.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why does a multi-stage Dockerfile produce a smaller, more secure final image than a single-stage one?"
        options={[
          { id: "a", text: "It doesn't — multi-stage builds are purely about build speed" },
          { id: "b", text: "Build tools like the JDK compiler and Maven never end up in the final runtime image" },
          { id: "c", text: "It automatically compresses the jar file" },
          { id: "d", text: "It removes the need for a base image entirely" },
        ]}
        correctId="b"
        explanation="The build stage (with the full JDK and build tools) is discarded after producing the jar — only the finished artifact is copied into a minimal runtime stage, keeping build tooling and source code out of what actually ships."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Diagnose slow rebuilds"
        hint={<p>Check whether the Dockerfile copies and builds everything in one undifferentiated step — separating dependency resolution from the application code copy fixes it.</p>}
      >
        A teammate's <code>Dockerfile</code> does <code>COPY . .</code> followed immediately by{" "}
        <code>RUN ./mvnw package</code>, as a single step. Every rebuild takes several minutes, even for a
        one-line code change. What's the likely cause, based on this lesson?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What's the practical advantage of Cloud Native Buildpacks over a hand-written Dockerfile, for a typical Spring Boot service?"
        answer={
          <p>
            A hand-written <code>Dockerfile</code> is something a team has to design correctly (multi-stage, proper
            layering, a non-root user) and then keep maintained as best practices evolve — base image updates,
            security patches, new layering techniques all require someone to notice and update the file. Buildpacks
            encode those best practices centrally, in the buildpack itself rather than in every team's individual{" "}
            <code>Dockerfile</code>: layering, a non-root user, and reasonably current base images all happen by
            default, and improve automatically as the buildpack is updated, with zero changes required to the
            application's own build configuration. The tradeoff is less fine-grained control — a team needing a very
            specific base image or unusual build steps will eventually outgrow what a buildpack can express and need
            a hand-written <code>Dockerfile</code> after all.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "A multi-stage Dockerfile keeps build tools (the JDK, Maven) out of the final runtime image entirely.",
          "Cloud Native Buildpacks (mvn spring-boot:build-image) can produce a production-ready image with no Dockerfile at all.",
          "Always run the containerized process as a non-root user — a real security default, not an optional extra.",
          "A Spring Boot jar's internal layers separate stable dependencies from your frequently-changing application code.",
          "Structuring layer copies to match that separation keeps most rebuilds fast, invalidating only the small application layer.",
        ]}
      />
    </>
  )
}
