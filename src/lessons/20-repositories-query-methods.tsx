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

const derivedMethods = `public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findByNameContainingIgnoreCase(String keyword);

    List<Product> findByPriceLessThanAndActiveTrue(BigDecimal maxPrice);

    Optional<Product> findByName(String name);

    long countByActiveTrue();
}`

const walkthroughSteps: WalkthroughStep[] = [
  { id: "prefix", label: "findBy — this is a query", detail: "Spring Data JPA recognizes this prefix (also count, exists, delete) as a signal to generate a query, not delegate to a hand-written method.", lines: 3 },
  { id: "property", label: "NameContainingIgnoreCase — the condition", detail: "Parsed against the entity's actual fields: filter where name contains the given text, case-insensitively.", lines: 3 },
  { id: "combine", label: "PriceLessThanAndActiveTrue — combining conditions", detail: "And/Or chain multiple conditions in one method name — parsed left to right, matching entity fields each time.", lines: 5 },
  { id: "fail-fast", label: "A typo here fails at startup", detail: "If a property name in the method doesn't match a real field on the entity, Spring Data JPA throws immediately when building the ApplicationContext — not at request time.", lines: [3, 5] },
]

const queryAnnotation = `public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query("SELECT p FROM Product p WHERE p.price BETWEEN :min AND :max")
    List<Product> findInPriceRange(@Param("min") BigDecimal min, @Param("max") BigDecimal max);

    @Query(value = "SELECT * FROM products WHERE name ILIKE %:keyword%", nativeQuery = true)
    List<Product> searchNative(@Param("keyword") String keyword);
}`

export default function RepositoriesQueryMethodsLesson() {
  return (
    <>
      <p>
        <code>JpaRepository</code> hands you <code>save</code>, <code>findById</code>, and <code>findAll</code> for
        free. The moment you need something more specific — "products under $50 that are active" — you have three
        options, roughly in order of how often you'll reach for them.
      </p>

      <h2>Option one: name the method correctly, write nothing else</h2>
      <p>
        Spring Data JPA parses the method name itself and builds a matching query — no annotation, no SQL, no JPQL.
      </p>
      <CodeBlock filename="ProductRepository.java" code={derivedMethods} />
      <CodeWalkthrough
        title="Parsing findByPriceLessThanAndActiveTrue"
        filename="ProductRepository.java"
        code={derivedMethods}
        steps={walkthroughSteps}
        autoPlayMs={2800}
      />

      <AnalogyCard title="A derived query method name is a very literal order at a counter, not a conversation.">
        You don't explain what you want in a paragraph — you say the exact words in the exact order the system
        expects, and it assembles precisely that. Say it slightly wrong and it doesn't guess what you meant; it tells
        you immediately, before you've even placed the order (in this case, before the app even finishes starting).
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Name a repository method a certain way — like findByPrice — and Spring writes the SQL for you, based purely on the name.</p>}
        developer={
          <p>
            Method names are parsed against a fixed grammar of keywords (<code>findBy</code>,{" "}
            <code>And</code>/<code>Or</code>, <code>LessThan</code>, <code>ContainingIgnoreCase</code>,{" "}
            <code>OrderBy</code>, and more), matched against the entity's actual field names, and compiled into a
            JPQL query once at startup.
          </p>
        }
        interview={
          <p>
            This parsing happens eagerly, when the <code>ApplicationContext</code> is built — every derived query
            method is validated against the entity's metamodel before the application finishes starting. That fail-fast
            behavior is a deliberate design choice: a typo in a query method name surfaces immediately as a startup
            error, rather than as a runtime exception the first time some code path happens to call it.
          </p>
        }
      />

      <h2>Option two: @Query, when the method name would get unwieldy</h2>
      <p>
        Past two or three conditions, a derived method name gets long and hard to read. <code>@Query</code> lets you
        write the actual JPQL (or, when you need something JPQL can't express, raw SQL) directly.
      </p>
      <CodeBlock filename="ProductRepository.java" code={queryAnnotation} />

      <Callout variant="info">
        JPQL queries (the default) are written against your <em>entities and their fields</em>, not your database
        table and column names — which is what keeps them portable across different databases.{" "}
        <code>nativeQuery = true</code> opts into raw SQL when you need database-specific features, at the cost of
        that portability.
      </Callout>

      <h2>Option three: Specifications, for truly dynamic queries</h2>
      <p>
        When the filters themselves are only known at runtime — an admin search screen with a dozen optional
        criteria, say — the JPA Criteria API (usually wrapped through Spring Data's{" "}
        <code>Specification&lt;T&gt;</code>) lets you build a query programmatically, combining only the conditions
        that actually apply for a given request. It's more setup than the first two options, worth reaching for
        specifically once conditions become genuinely dynamic rather than a fixed, known set.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="a derived method name that doesn't match any real field"
        wrong={`List<Product> findByPricee(BigDecimal price);  // typo — "Pricee" isn't a field`}
        right={`List<Product> findByPrice(BigDecimal price);`}
        explanation={
          <p>
            This fails the application at startup with a clear error naming the unresolvable property — a genuine
            advantage over string-based query approaches, where the same typo might not surface until that exact
            method is called in production.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="When is a derived query method's name actually validated against the entity's fields?"
        options={[
          { id: "a", text: "The first time the method is called at runtime" },
          { id: "b", text: "Never — it's only checked if it throws a SQL error" },
          { id: "c", text: "At startup, when Spring Data JPA builds the repository proxy" },
          { id: "d", text: "At compile time, by the Java compiler" },
        ]}
        correctId="c"
        explanation="Spring Data JPA parses and validates every derived query method against the entity's metamodel while building the ApplicationContext — a mismatch fails the app immediately at startup, not on first use."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Write the method signature"
        hint={<p><code>{"List<Order> findByStatusAndCreatedAtAfter(OrderStatus status, LocalDateTime after);"}</code></p>}
      >
        Using derived query method naming, write a method that finds all <code>Order</code> entities with a given{" "}
        <code>status</code> that were created after a given <code>LocalDateTime</code>.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="When would you reach for @Query instead of a derived query method?"
        answer={
          <p>
            Two main triggers. First, readability: a derived method name expressing four or five combined conditions
            becomes genuinely hard to parse at a glance —{" "}
            <code>findByActiveTrueAndPriceLessThanAndCategoryNameAndCreatedAtAfter</code> technically works, but{" "}
            <code>@Query</code> with a real JPQL string is far easier to read and maintain. Second, capability: some
            queries — aggregations, joins expressed a specific way, database-specific functions via{" "}
            <code>nativeQuery = true</code> — simply can't be expressed through the derived-name grammar at all,
            and need an explicit query. For queries whose actual filter set varies per request, a{" "}
            <code>Specification</code> is usually the better fit than either.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Derived query methods build a query from the method name alone — no SQL or annotation needed.",
          "The name is parsed and validated against the entity's fields at startup, failing fast on a typo.",
          "@Query lets you write explicit JPQL (portable) or native SQL (database-specific) when a name would be unwieldy.",
          "Specifications (the Criteria API) suit genuinely dynamic queries where the filter set varies per request.",
          "Reach for each in order: derived method name first, @Query when it gets unwieldy, Specification when truly dynamic.",
        ]}
      />
    </>
  )
}
