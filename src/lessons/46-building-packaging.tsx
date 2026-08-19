import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const buildCommand = `./mvnw package

# Produces target/order-service-1.4.2.jar — a single,
# executable file with everything needed to run it.`

const jarContents = `order-service-1.4.2.jar
├── org/springframework/boot/loader/   ← Spring Boot's own bootstrap classes
├── BOOT-INF/
│   ├── classes/                        ← YOUR compiled application code
│   └── lib/                            ← every dependency, bundled as .jar files
└── META-INF/MANIFEST.MF                ← tells the JVM to start via Spring Boot's loader`

const versionedBuild = `<project>
    <groupId>com.example</groupId>
    <artifactId>order-service</artifactId>
    <version>1.4.2</version>   <!-- bumped deliberately, per release -->
</project>

<!-- NEVER this in a deployed artifact: -->
<!-- <version>1.4.2-SNAPSHOT</version> -->`

export default function BuildingPackagingLesson() {
  return (
    <>
      <p>
        <code>mvn package</code> has run silently in the background of every lesson so far in this course. This
        lesson finally looks at what it actually produces, and why that specific shape is what makes a Spring Boot
        app runnable anywhere with nothing else installed.
      </p>

      <h2>The executable "fat jar"</h2>
      <CodeBlock language="bash" filename="terminal" code={buildCommand} />
      <p>
        A normal Java library jar contains just your compiled classes — running it assumes a JVM classpath already
        set up with every dependency, and typically an external server for a web app. Spring Boot's Maven plugin
        instead produces a self-contained "fat jar": your code, every dependency, and an{" "}
        <strong>embedded Tomcat</strong> (the same one from the Spring MVC lesson at the very start of this course),
        all bundled into one file.
      </p>
      <CodeBlock code={jarContents} />

      <AnalogyCard title="A fat jar is a fully-stocked moving truck, not a house with an empty pantry.">
        Moving into a house with an empty pantry means you need groceries delivered separately before you can cook
        anything. A moving truck that already has the pantry stocked, the stove installed, and the utilities
        connected means you're cooking dinner the moment it arrives — nothing external to set up first.{" "}
        <code>java -jar app.jar</code> is exactly that: everything needed to run is already inside.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Building a Spring Boot app produces one file containing your code, every library it needs, and even a built-in web server — you just run it directly.</p>}
        developer={
          <p>
            The Spring Boot Maven/Gradle plugin repackages the standard build output into a nested-jar structure:{" "}
            <code>BOOT-INF/classes</code> for your code, <code>BOOT-INF/lib</code> for dependencies, with a custom{" "}
            <code>Launcher</code> class (referenced in the manifest) that knows how to load classes from that nested
            structure — something the standard JVM classloader can't do unaided.
          </p>
        }
        interview={
          <p>
            The reason a plain <code>java -cp</code> classpath approach can't just point at the fat jar directly is
            that the JVM's default classloader doesn't know how to read classes and jars nested{" "}
            <em>inside</em> another jar — <code>BOOT-INF/lib/some-dependency.jar</code> isn't on a classpath the
            standard loader understands. Spring Boot's own <code>JarLauncher</code>, specified in the manifest's{" "}
            <code>Main-Class</code>, is a custom classloader that knows how to unpack and load from that nested
            structure at runtime — which is what makes <code>java -jar app.jar</code> work at all.
          </p>
        }
      />

      <h2>When you'd still build a WAR</h2>
      <p>
        A WAR (Web Application Archive) is the traditional Java EE deployment format — built to be deployed{" "}
        <em>into</em> an already-running, externally managed server like Tomcat or WildFly, rather than bundling its
        own. It's still relevant specifically when deploying into infrastructure that already standardizes on an
        external application server — a legacy enterprise environment, most commonly — where a fleet of shared
        servers hosts many separate WAR-packaged applications. For a new Spring Boot service with no such
        constraint, the executable jar is the default, simpler choice covered throughout this entire course.
      </p>

      <h2>Versioning what actually ships</h2>
      <CodeBlock language="xml" filename="pom.xml (excerpt)" code={versionedBuild} />
      <Callout variant="warning" title="Never deploy a -SNAPSHOT version">
        A <code>SNAPSHOT</code> version is Maven's convention for "still under active development" — it can be
        rebuilt with different actual content under the exact same version number, meaning{" "}
        <code>1.4.2-SNAPSHOT</code> deployed today might not be identical to <code>1.4.2-SNAPSHOT</code> deployed
        yesterday. A deployed, production artifact needs a fixed, immutable version — bump it deliberately, per
        release, so "what's actually running" is always a precise, reproducible answer.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="deploying a SNAPSHOT-versioned artifact to production"
        wrong={`<version>1.4.2-SNAPSHOT</version>\n// deployed to production — which exact build is this, really?`}
        right={`<version>1.4.2</version>\n// fixed, reproducible — this exact artifact, and only this one`}
        explanation={
          <p>
            A SNAPSHOT version can be rebuilt with different content while keeping the identical version string,
            which means "what version is running in production" stops being a reliable, reproducible answer —
            genuinely dangerous the moment you need to correlate a production incident with a specific build.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why can't the standard JVM classloader run a Spring Boot fat jar directly, the way it runs a normal jar?"
        options={[
          { id: "a", text: "Fat jars use a different file extension entirely" },
          { id: "b", text: "Dependencies are nested inside BOOT-INF/lib, which the default classloader doesn't know how to read" },
          { id: "c", text: "Fat jars are encrypted by default" },
          { id: "d", text: "There's no actual difference — any jar runs identically" },
        ]}
        correctId="b"
        explanation="The standard classloader expects a flat classpath, not jars nested inside another jar. Spring Boot's own JarLauncher, referenced in the manifest, is what knows how to load classes from that nested BOOT-INF structure."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Decide: jar or WAR?"
        hint={<p>A brand-new service with no existing infrastructure constraint should default to the executable jar — WAR is for fitting into an already-standardized external server environment.</p>}
      >
        A team is building a brand-new service, with no existing application server infrastructure to fit into.
        Based on this lesson, would you package it as an executable jar or a WAR, and why?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What problem does the embedded server solve that a traditional WAR deployment doesn't?"
        answer={
          <p>
            A traditional WAR deployment couples the application to whatever server version and configuration is
            already installed on the target machine — every application deployed to that server shares the exact
            same Tomcat (or WildFly, or another) version, and upgrading the server potentially affects every
            application on it simultaneously. An embedded server ships as part of the application artifact itself:
            each service carries its own server version, upgraded independently, tested together with the exact
            application code it runs alongside. This is a meaningful piece of what makes independent service
            deployment (the whole premise of the Microservices module) practical — no shared server to coordinate
            upgrades against across teams.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "mvn package produces an executable fat jar — your code, every dependency, and an embedded server, bundled together.",
          "A custom JarLauncher, not the standard JVM classloader, is what makes running that nested structure possible.",
          "WAR deployment still matters for fitting into an already-standardized external application server environment.",
          "Never deploy a SNAPSHOT-versioned artifact — bump the version deliberately so production is always reproducible.",
          "An embedded server decouples each service's server version from every other service — no shared upgrade coordination needed.",
        ]}
      />
    </>
  )
}
