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

const hikariProps = `spring.datasource.hikari.maximum-pool-size=10
spring.datasource.hikari.minimum-idle=10
spring.datasource.hikari.connection-timeout=30000
spring.datasource.hikari.idle-timeout=600000`

const poolSteps: FlowStep[] = [
  { id: "borrow", label: "1. Borrow a connection", detail: "A repository call needs a database connection — HikariCP hands one out from the pool instead of opening a fresh one.", icon: undefined },
  { id: "use", label: "2. Use it", detail: "The query runs over that connection, exactly as if it had been opened fresh.", icon: undefined },
  { id: "return", label: "3. Return it to the pool", detail: "When the query finishes, the connection goes back into the pool — ready to be borrowed again immediately, not closed.", icon: undefined, tone: "success" },
]

const secondDataSource = `@Configuration
public class ReportingDataSourceConfig {

    @Bean
    @ConfigurationProperties(prefix = "app.reporting.datasource")
    public DataSourceProperties reportingDataSourceProperties() {
        return new DataSourceProperties();
    }

    @Bean
    public DataSource reportingDataSource(
        @Qualifier("reportingDataSourceProperties") DataSourceProperties props
    ) {
        return props.initializeDataSourceBuilder().build();
    }
}`

const reportingProps = `# The PRIMARY datasource — Spring Boot auto-configures this one
spring.datasource.url=jdbc:postgresql://primary-db:5432/shop

# A SECOND datasource — entirely manual, under your own prefix
app.reporting.datasource.url=jdbc:postgresql://reporting-db:5432/analytics
app.reporting.datasource.username=reporting_reader`

export default function MultipleDataSourcesLesson() {
  return (
    <>
      <p>
        Opening a fresh database connection for every query is expensive — the TCP handshake, authentication, and
        session setup all cost real time, repeated on every single call. <strong>Connection pooling</strong> avoids
        that entirely, and it's already running under the hood of every Spring Boot app you've built so far in this
        course.
      </p>

      <h2>HikariCP is already there, working</h2>
      <p>
        Spring Boot auto-configures <strong>HikariCP</strong> as the default connection pool the moment{" "}
        <code>spring-boot-starter-data-jpa</code> and a JDBC driver are on the classpath — the same auto-configuration
        pattern from the Fundamentals module, just applied to something you'd never notice unless you went looking
        for it.
      </p>
      <StepFlowDiagram title="Borrowing a connection from the pool" steps={poolSteps} autoPlayMs={1500} />

      <AnalogyCard title="A connection pool is a car-sharing fleet, not a personal car for every trip.">
        Buying (and parking) a new car for every single errand would be absurd — you take one from a shared fleet,
        use it, and return it for the next person. Opening a fresh database connection per query is the "buy a new
        car" approach; a pool keeps a fixed set of already-open connections ready to be checked out and returned
        instantly.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Instead of opening a brand-new database connection for every query, Spring Boot keeps a pool of ready-to-use connections and reuses them.</p>}
        developer={
          <p>
            HikariCP maintains a pool of open JDBC connections sized between{" "}
            <code>minimum-idle</code> and <code>maximum-pool-size</code>. Repository calls borrow a connection from
            the pool, use it, and return it — never actually closing the underlying TCP connection to the database
            between queries.
          </p>
        }
        interview={
          <p>
            Pool sizing is a genuine tuning problem, not "bigger is always better." A commonly cited starting
            formula is <code>connections ≈ (core_count × 2) + effective_spindle_count</code> — the intuition being
            that a database server has a finite amount of real parallelism, and too large a pool just means more
            connections competing for the same limited CPU and I/O rather than more actual throughput. In practice,
            most teams start conservative (Hikari's own default is 10) and tune based on observed contention rather
            than guessing a large number up front.
          </p>
        }
      />

      <h2>Tuning the pool explicitly</h2>
      <CodeBlock language="properties" filename="application.properties" code={hikariProps} />

      <Callout variant="tip">
        <code>connection-timeout</code> is how long a request waits for a free connection before giving up — set it
        deliberately rather than leaving it at a very long default. A pool that's genuinely exhausted should fail
        fast and loudly, not leave requests hanging indefinitely.
      </Callout>

      <h2>Wiring up a second database</h2>
      <p>
        Sometimes one app genuinely needs two databases — a primary transactional store, and a separate read-only
        reporting database, say. Spring Boot auto-configures exactly one <code>DataSource</code> automatically; a
        second one is entirely manual, using the same <code>@Bean</code>-method pattern from the Beans &
        ApplicationContext lesson.
      </p>
      <CodeBlock language="properties" filename="application.properties" code={reportingProps} />
      <CodeBlock filename="ReportingDataSourceConfig.java" code={secondDataSource} />

      <Callout variant="warning">
        With two <code>DataSource</code> beans in the context, Spring can no longer guess which one is "the" default
        — every repository, <code>JdbcTemplate</code>, or <code>EntityManager</code> that needs a specific one must
        be wired explicitly, usually with <code>@Qualifier</code> or a dedicated <code>@Primary</code> designation on
        one of them, exactly like disambiguating multiple bean implementations back in the Core Annotations lesson.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="setting maximum-pool-size far too high, assuming it helps"
        wrong={`spring.datasource.hikari.maximum-pool-size=200\n# "more connections = more throughput," right?`}
        right={`spring.datasource.hikari.maximum-pool-size=10\n# start conservative, tune based on measured contention`}
        explanation={
          <p>
            An oversized pool doesn't add real parallelism past what the database server can actually process — it
            mostly adds contention, and can push the database itself past its own connection limits when several app
            instances each hold a large pool simultaneously.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why does Spring Boot need explicit @Qualifier or @Primary once a second DataSource bean is added?"
        options={[
          { id: "a", text: "It doesn't — Spring merges both into one automatically" },
          { id: "b", text: "With more than one bean of the same type, Spring can no longer resolve an injection by type alone" },
          { id: "c", text: "Only the first DataSource defined is ever usable" },
          { id: "d", text: "Auto-configuration disables itself entirely once you add a second DataSource" },
        ]}
        correctId="b"
        explanation="This is the same ambiguous-bean situation from the Core Annotations lesson, applied to DataSource specifically — with two beans of the same type, Spring needs a qualifier or a @Primary designation to know which one an injection point actually wants."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Diagnose a slow-starting app under load"
        hint={<p>A connection-timeout error under concurrent load usually points at a pool that's too small for the actual concurrent demand — check maximum-pool-size against real traffic.</p>}
      >
        Under heavy concurrent traffic, requests start failing with a HikariCP connection-timeout error. Given what
        this lesson covered, what's the first configuration value you'd investigate?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why is a smaller, well-tuned connection pool often better than a very large one?"
        answer={
          <p>
            A database server has a genuinely finite amount of usable parallelism — a fixed number of CPU cores and
            a fixed I/O capacity. Once the pool size exceeds what the database can actually process concurrently,
            additional connections don't add real throughput; they mostly add contention, context-switching
            overhead, and memory pressure on the database server itself, sometimes making things measurably slower
            rather than faster. It also compounds across instances: if five instances of your app each run a
            200-connection pool, that's a thousand connections competing for the database's limited real capacity,
            which can exhaust the database's own connection limit entirely. A pool sized closer to the workload's
            actual concurrency need — informed by monitoring, not guessing — is almost always the better outcome.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "HikariCP is auto-configured as Spring Boot's default connection pool — already running without extra setup.",
          "Pooled connections are borrowed and returned, not opened and closed per query — a significant performance win.",
          "A bigger pool isn't automatically better — past the database's real capacity, it adds contention instead of throughput.",
          "A second DataSource is wired manually with its own @Bean method, since only one is auto-configured.",
          "Multiple DataSource beans require explicit @Qualifier or @Primary to resolve injection ambiguity.",
        ]}
      />
    </>
  )
}
