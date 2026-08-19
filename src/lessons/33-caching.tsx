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

const cacheableExample = `@Configuration
@EnableCaching
public class CachingConfig {}

@Service
public class ProductService {

    @Cacheable("products")
    public Product findById(Long id) {
        System.out.println("Hitting the database for " + id); // only prints on a miss
        return productRepository.findById(id).orElseThrow();
    }

    @CachePut(value = "products", key = "#product.id")
    public Product update(Product product) {
        return productRepository.save(product); // always runs, refreshes the cache entry
    }

    @CacheEvict(value = "products", key = "#id")
    public void delete(Long id) {
        productRepository.deleteById(id); // removes the now-stale cache entry
    }
}`

const lookupSteps: FlowStep[] = [
  { id: "call", label: "1. findById(7) is called", detail: "The proxy intercepts the call before the real method body runs.", icon: undefined },
  { id: "check", label: "2. Check the cache for key 7", detail: "The \"products\" cache is checked for an entry matching this argument.", icon: undefined },
  { id: "hit", label: "3a. Cache hit", detail: "The stored value is returned immediately — the real method body, including the database call, never executes.", icon: undefined, tone: "success" },
  { id: "miss", label: "3b. Cache miss", detail: "The real method runs, hits the database, and the returned value is stored in the cache before being returned.", icon: undefined, tone: "warning" },
]

export default function CachingLesson() {
  return (
    <>
      <p>
        Some data barely ever changes but gets read constantly — a product catalog, a list of categories, a
        configuration table. Recomputing or re-querying it on every single call is wasted work.{" "}
        <code>@Cacheable</code> stores the result the first time and returns it directly on every subsequent call,
        skipping the real method entirely.
      </p>

      <h2>Three annotations, three different jobs</h2>
      <CodeBlock filename="ProductService.java" code={cacheableExample} />
      <StepFlowDiagram title="What @Cacheable does around findById" steps={lookupSteps} autoPlayMs={1500} />

      <AnalogyCard title="@Cacheable is a sticky note with yesterday's answer; @CacheEvict is throwing it away.">
        Instead of recalculating the same answer from scratch every time someone asks, you write it on a sticky note
        and hand that over next time — much faster, as long as the answer hasn't changed. The moment the real answer
        changes, the sticky note becomes actively wrong until you throw it away (<code>@CacheEvict</code>) or write a
        fresh one (<code>@CachePut</code>).
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>@Cacheable remembers a method's answer so it doesn't have to redo the work next time — until something tells it the answer might be stale.</p>}
        developer={
          <p>
            <code>@Cacheable</code> checks the named cache before running the method body, using the method's
            arguments as the key by default; a hit skips the method entirely. <code>@CachePut</code> always runs the
            method, but also updates the cache with the fresh result. <code>@CacheEvict</code> always runs the
            method and removes an entry, forcing the next read to be a genuine miss.
          </p>
        }
        interview={
          <p>
            Without an explicit cache provider configured, Spring Boot's default is an in-memory{" "}
            <code>ConcurrentMapCache</code> — genuinely fine for a single-instance app or local development, but
            wrong for a multi-instance production deployment, since each instance would hold its own separate,
            unsynchronized cache. A real distributed cache (Redis is the common choice) or a more capable in-process
            cache with eviction policies (Caffeine) is what production apps actually configure — auto-configuration
            picks up whichever caching library is on the classpath, following the same pattern as every other
            auto-configured concern in this course.
          </p>
        }
      />

      <Callout variant="warning" title="A shared, unbounded cache eventually becomes a memory leak">
        <code>ConcurrentMapCache</code> has no default eviction policy at all — every distinct key ever cached stays
        in memory forever unless explicitly evicted. Even for a quick prototype, an unbounded cache on a method with
        a large or unbounded key space (user IDs, arbitrary search terms) can grow without limit.
      </Callout>

      <h2>The part people forget: keeping the cache correct</h2>
      <p>
        <code>@Cacheable</code> alone is a trap without a plan for invalidation — the moment{" "}
        <code>update</code> or <code>delete</code> exists and doesn't touch the cache, reads start returning stale
        data indefinitely. The example above pairs every write path with the matching cache operation:{" "}
        <code>update</code> refreshes the entry, <code>delete</code> removes it.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="updating the database without touching the cache"
        wrong={`public Product update(Product product) {\n    return productRepository.save(product);\n    // cache still has the OLD product — no annotation at all\n}`}
        right={`@CachePut(value = "products", key = "#product.id")\npublic Product update(Product product) {\n    return productRepository.save(product);\n}`}
        explanation={
          <p>
            Without <code>@CachePut</code> or <code>@CacheEvict</code> on the write path, every subsequent{" "}
            <code>findById</code> call for that same key keeps returning the stale cached value — the database is
            correct, but nothing tells the cache it's now out of date.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Which annotation always executes the method body, unlike @Cacheable?"
        options={[
          { id: "a", text: "@Cacheable" },
          { id: "b", text: "@CachePut" },
          { id: "c", text: "@EnableCaching" },
          { id: "d", text: "None of them ever skip the method body" },
        ]}
        correctId="b"
        explanation="@CachePut always runs the method and then updates the cache with the fresh result — unlike @Cacheable, which skips the method entirely on a cache hit. @CacheEvict also always runs the method, but removes an entry rather than storing one."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Add the missing cache operation"
        hint={<p>@CacheEvict(value = "products", allEntries = true) — clearing the whole cache is often simpler and safer than trying to evict every individual affected key.</p>}
      >
        A <code>bulkDiscountAllProducts()</code> method updates every row in the <code>products</code> table in one
        SQL statement, without loading individual entities. What cache annotation would you add, and why can't a
        single-key <code>@CacheEvict</code> handle this case?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why is the default ConcurrentMapCache unsuitable for a multi-instance deployment?"
        answer={
          <p>
            It's a plain in-memory map, local to a single JVM — each running instance of the application maintains
            its own completely independent copy, with no communication between them. Update a product through
            instance A, and instances B and C still have the stale entry cached, with nothing evicting it, since the{" "}
            <code>@CacheEvict</code> call on instance A only clears instance A's own local cache. A shared cache like
            Redis solves this by being one external store every instance reads from and writes to, so an eviction on
            any instance is immediately visible to all of them.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "@Cacheable skips the method entirely on a cache hit, returning the stored value directly.",
          "@CachePut always runs the method and refreshes the cache with the result — use it on update paths.",
          "@CacheEvict always runs the method and removes a cache entry — use it on delete paths.",
          "The default ConcurrentMapCache is in-memory and per-instance — wrong for multi-instance production deployments.",
          "Every write path needs a matching cache operation, or reads will keep returning stale data indefinitely.",
        ]}
      />
    </>
  )
}
