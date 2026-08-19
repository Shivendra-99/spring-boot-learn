import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const pageableRepo = `public interface ProductRepository extends JpaRepository<Product, Long> {
    // Pageable and Sort are already supported —
    // nothing extra to write for a JpaRepository.
}`

const controllerExample = `@GetMapping("/products")
public Page<Product> search(
    @RequestParam(defaultValue = "0") int page,
    @RequestParam(defaultValue = "20") int size,
    @RequestParam(defaultValue = "name") String sortBy
) {
    Pageable pageable = PageRequest.of(page, size, Sort.by(sortBy));
    return productRepository.findAll(pageable);
}`

const pageResponse = `{
  "content": [ { "id": 1, "name": "Keyboard" }, ... ],
  "totalElements": 143,
  "totalPages": 8,
  "number": 0,
  "size": 20,
  "first": true,
  "last": false
}`

export default function PaginationSortingLesson() {
  return (
    <>
      <p>
        <code>findAll()</code> on a table with a hundred thousand rows loads every single one into memory before
        your API even responds. <code>Pageable</code> and <code>Sort</code> exist specifically to prevent that — and
        they're already wired into <code>JpaRepository</code> with nothing extra to implement.
      </p>

      <h2>Pageable comes for free</h2>
      <CodeBlock filename="ProductRepository.java" code={pageableRepo} />
      <p>
        Every <code>JpaRepository</code> already has <code>findAll(Pageable pageable)</code> available — you don't
        add it, it's inherited. The work is entirely in constructing the right <code>Pageable</code> from the
        incoming request.
      </p>

      <AnalogyCard title="Pagination is ordering one course at a time, not the entire menu at once.">
        A restaurant doesn't bring every dish on the menu to your table simultaneously — you order a page (one
        course) at a time, and can ask for the next one when you're ready. <code>Pageable</code> is that same
        ordering discipline applied to a database query: fetch a bounded slice, not the whole table.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Instead of loading every row in a table, Pageable lets you load one page's worth at a time — like page 2 of 20 results.</p>}
        developer={
          <p>
            <code>PageRequest.of(page, size, sort)</code> builds a <code>Pageable</code>, passed straight into any
            <code>JpaRepository</code>'s inherited <code>findAll(Pageable)</code> (or a custom derived/annotated
            query method that also accepts one). The result is a <code>Page&lt;T&gt;</code>, which carries the
            content plus metadata: total elements, total pages, and whether this is the first or last page.
          </p>
        }
        interview={
          <p>
            Under the hood, Spring Data JPA translates a <code>Pageable</code> into a{" "}
            <code>LIMIT</code>/<code>OFFSET</code> (or equivalent) SQL clause, plus — for a{" "}
            <code>Page&lt;T&gt;</code> specifically, as opposed to the lighter <code>Slice&lt;T&gt;</code> — a second{" "}
            <code>COUNT</code> query to populate <code>totalElements</code>. That second query is real, measurable
            overhead on a very large table; <code>Slice&lt;T&gt;</code> skips it and only tells you whether a next
            page exists, which is often all a "load more" UI actually needs.
          </p>
        }
      />

      <h2>Wiring it to the API</h2>
      <CodeBlock filename="ProductController.java" code={controllerExample} />
      <p>Notice the same <code>@RequestParam</code> pattern from earlier in this course — page, size, and sort are just query parameters with sensible defaults.</p>
      <CodeBlock language="json" filename="GET /products?page=0&size=20 → response" code={pageResponse} />

      <Callout variant="warning" title="Never let size be unbounded">
        Without a maximum, a client requesting <code>?size=1000000</code> can force a single request to load and
        serialize an enormous amount of data — a genuine and easy denial-of-service vector. Cap it explicitly (a
        hard maximum, or clamp the requested value server-side) rather than trusting client input directly.
      </Callout>

      <h2>When offset pagination isn't enough</h2>
      <p>
        <code>LIMIT</code>/<code>OFFSET</code> pagination gets slower the deeper you page — the database still has
        to scan and discard every row before the offset. For very large tables with deep pagination (an infinite
        scroll feed, for instance), <strong>keyset (cursor) pagination</strong> — filtering by "give me rows after
        this specific id/timestamp" instead of counting offsets — avoids that cost entirely, at the price of losing
        the ability to jump directly to an arbitrary page number.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="trusting an unbounded page size from the client"
        wrong={`@RequestParam(defaultValue = "20") int size\n// client sends ?size=5000000 — no cap, no problem for them`}
        right={`int size = Math.min(request.size(), 100);  // hard cap\n// or reject with a 400 if size exceeds the max`}
        explanation={
          <p>
            A default value alone doesn't stop a client from explicitly overriding it to something enormous. Cap the
            effective size server-side regardless of what's requested.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why does Page<T> (unlike Slice<T>) typically run a second database query?"
        options={[
          { id: "a", text: "To fetch the page content in a different format" },
          { id: "b", text: "To compute totalElements and totalPages via a COUNT query" },
          { id: "c", text: "To validate the requested page number" },
          { id: "d", text: "It doesn't — this is a myth" },
        ]}
        correctId="b"
        explanation="Page<T> needs to report total counts, which requires a separate COUNT query alongside the actual data fetch. Slice<T> skips this and only reports whether more results exist, avoiding that extra query."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Cap the page size"
        hint={<p>int effectiveSize = Math.min(size, 100); then build the Pageable with effectiveSize instead of the raw parameter.</p>}
      >
        The <code>search</code> method above accepts an unbounded <code>size</code> parameter. Rewrite it to cap the
        effective page size at 100, regardless of what the client requests.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why does deep offset-based pagination get slower as the page number increases?"
        answer={
          <p>
            <code>LIMIT 20 OFFSET 100000</code> doesn't let the database jump straight to row 100,000 — depending on
            the query plan, it typically still has to scan through (or at least index-walk past) all 100,000 rows
            before it can start returning the 20 you actually asked for, then discard the rest. The deeper the page,
            the more work gets thrown away. Keyset pagination avoids this because it filters directly —{" "}
            <code>WHERE id &gt; :lastSeenId LIMIT 20</code> — which a database index can satisfy directly without
            scanning past anything, at a fixed cost regardless of how "deep" into the dataset you are.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "JpaRepository already supports Pageable and Sort — nothing extra to implement for basic pagination.",
          "PageRequest.of(page, size, sort) builds a Pageable; findAll(pageable) returns a Page<T>.",
          "Page<T> runs an extra COUNT query for totals; Slice<T> skips it if you only need \"is there a next page.\"",
          "Always cap the effective page size server-side — never trust an unbounded client-supplied size.",
          "Keyset (cursor) pagination avoids the growing cost of deep offset pagination on very large tables.",
        ]}
      />
    </>
  )
}
