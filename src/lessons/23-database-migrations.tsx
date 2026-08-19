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

const migrationFile = `-- src/main/resources/db/migration/V1__create_products_table.sql
CREATE TABLE products (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price NUMERIC(10, 2) NOT NULL
);

-- src/main/resources/db/migration/V2__add_active_flag.sql
ALTER TABLE products ADD COLUMN active BOOLEAN NOT NULL DEFAULT true;`

const flywayProps = `spring.jpa.hibernate.ddl-auto=validate
spring.flyway.enabled=true
spring.flyway.locations=classpath:db/migration`

const startupSteps: FlowStep[] = [
  { id: "check", label: "1. Check the history table", detail: "Flyway looks at flyway_schema_history — a table it manages — to see which migrations have already run.", icon: undefined },
  { id: "find", label: "2. Find pending migrations", detail: "It compares that history against the migration files on the classpath, sorted by version number.", icon: undefined },
  { id: "apply", label: "3. Apply them in order", detail: "Each pending migration runs, in strict version order — V1, then V2, then V3, never out of sequence.", icon: undefined },
  { id: "record", label: "4. Record success", detail: "Each successfully applied migration is recorded in the history table, including a checksum of its contents.", icon: undefined, tone: "success" },
]

export default function DatabaseMigrationsLesson() {
  return (
    <>
      <p>
        <code>ddl-auto=update</code> feels convenient — Hibernate looks at your entities and adjusts the schema to
        match. It's also unpredictable in exactly the situation where predictability matters most: a real,
        already-populated production database. Migrations replace that guesswork with an explicit, version-controlled
        history of every schema change.
      </p>

      <h2>Schema changes as files, not inferred automatically</h2>
      <p>
        Flyway (this course's choice — Liquibase is a common alternative, covered briefly below) works from plain
        SQL files, following a strict naming convention: a version number, a description, and the{" "}
        <code>.sql</code> extension.
      </p>
      <CodeBlock language="sql" filename="db/migration/" code={migrationFile} />

      <AnalogyCard title="Migrations are a database's commit history, not a live auto-sync.">
        Git doesn't guess what changed in your code and silently rewrite history to match — every change is an
        explicit, ordered commit you can review, replay, and reason about later. Migrations do the same for your
        schema: every change is a numbered, reviewable file, applied in a fixed order, instead of Hibernate inferring
        "what probably changed" against a live production table.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Instead of letting the framework guess how to change your database, you write out each schema change as a numbered file, and Flyway applies them in order.</p>}
        developer={
          <p>
            Flyway auto-configures with <code>spring-boot-starter-data-jpa</code> plus the Flyway dependency, reads
            SQL files from <code>classpath:db/migration</code> by default, and runs any pending migrations
            automatically on application startup — before your app finishes initializing.
          </p>
        }
        interview={
          <p>
            Flyway tracks applied migrations in a <code>flyway_schema_history</code> table it creates and manages
            itself, storing each migration's version, description, and a checksum of its content. If an already-applied
            migration file is modified after the fact, the checksum no longer matches, and Flyway refuses to start
            the application rather than silently applying an altered migration — this is precisely why editing an
            already-run migration is treated as an error condition, not just bad practice.
          </p>
        }
      />

      <h2>What happens on startup</h2>
      <StepFlowDiagram title="Flyway on application startup" steps={startupSteps} autoPlayMs={1600} />
      <CodeBlock language="properties" filename="application.properties" code={flywayProps} />

      <Callout variant="tip">
        Notice <code>ddl-auto=validate</code> alongside Flyway, not <code>update</code> — Hibernate's job becomes
        purely to confirm your entities match the schema Flyway already built, never to change anything itself.
        Schema changes go through exactly one path: a new migration file.
      </Callout>

      <h2>The one rule that matters most</h2>
      <Callout variant="warning" title="Never edit a migration that's already been applied">
        Once <code>V2__add_active_flag.sql</code> has run anywhere — your machine, a teammate's, staging — editing
        it directly is a checksum mismatch waiting to happen the next time anyone else runs the app. Need to change
        something? Write a new migration, <code>V3__...</code>, that alters what <code>V2</code> did. The history is
        append-only, exactly like commits in version control.
      </Callout>

      <h2>Flyway vs Liquibase, briefly</h2>
      <div className="not-prose overflow-x-auto rounded-lg border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted/50">
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">Flyway</th>
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">Liquibase</th>
            </tr>
          </thead>
          <tbody className="text-muted-foreground">
            <tr>
              <td className="border-b px-3 py-2">Plain SQL files (primarily)</td>
              <td className="border-b px-3 py-2">XML, YAML, JSON, or SQL changesets</td>
            </tr>
            <tr>
              <td className="border-b px-3 py-2">Simpler, more direct — you write the SQL</td>
              <td className="border-b px-3 py-2">More abstraction — can generate rollback scripts automatically</td>
            </tr>
            <tr>
              <td className="border-b px-3 py-2">Great default choice for most teams</td>
              <td className="border-b px-3 py-2">Worth it when automatic rollback generation matters more than simplicity</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="editing an already-applied migration file"
        wrong={`-- V2__add_active_flag.sql, edited after it already ran elsewhere\nALTER TABLE products ADD COLUMN active BOOLEAN NOT NULL DEFAULT false; -- changed true → false`}
        right={`-- V3__change_active_default.sql — a NEW file\nALTER TABLE products ALTER COLUMN active SET DEFAULT false;`}
        explanation={
          <p>
            Anyone who already applied the original <code>V2</code> now has a checksum mismatch the next time they
            run the app, and Flyway refuses to start rather than risk applying a silently altered migration. Always
            add a new migration to change something, never edit history.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What does Flyway do if it detects that an already-applied migration file's content has changed?"
        options={[
          { id: "a", text: "It silently re-applies the updated version" },
          { id: "b", text: "It ignores the change and continues normally" },
          { id: "c", text: "It fails to start, due to a checksum mismatch" },
          { id: "d", text: "It automatically creates a rollback migration" },
        ]}
        correctId="c"
        explanation="Flyway stores a checksum for every applied migration. A changed file no longer matches its recorded checksum, and Flyway refuses to start rather than risk silently applying an altered migration."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Write the next migration"
        hint={<p>V3__add_sku_to_products.sql, using ALTER TABLE products ADD COLUMN sku VARCHAR(50).</p>}
      >
        Your <code>products</code> table (currently at V2) needs a new required <code>sku</code> column. Name the
        migration file and write the SQL, following the conventions from this lesson.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why is spring.jpa.hibernate.ddl-auto=update considered risky for a production application?"
        answer={
          <p>
            Because Hibernate infers schema changes from your current entity mappings and applies them directly to
            the live database, with no review step, no explicit history, and — critically — no safety net against
            destructive inference. Renaming a field, for instance, looks to Hibernate exactly like removing one field
            and adding another; depending on the dialect and Hibernate version, that can mean silently dropping a
            column (and its data) instead of renaming it. Migrations replace that inference with an explicit,
            reviewed, version-controlled SQL file for every change — the same reason teams don't let a tool
            auto-rewrite their application code without a code review either.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Flyway applies numbered SQL migration files in strict order, tracked in a flyway_schema_history table.",
          "Pair it with ddl-auto=validate — Hibernate only checks the schema matches, never changes it.",
          "Never edit an already-applied migration — write a new one instead, exactly like an append-only commit history.",
          "A checksum mismatch on an edited migration fails the application at startup rather than applying it silently.",
          "Liquibase is a common alternative, trading Flyway's SQL simplicity for more abstraction and automatic rollback generation.",
        ]}
      />
    </>
  )
}
