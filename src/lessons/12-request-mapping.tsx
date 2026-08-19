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

const combinedExample = `@GetMapping("/products/{id}")
public Product getOne(
    @PathVariable Long id,
    @RequestParam(required = false) String fields
) {
    return productService.findById(id, fields);
}

// GET /products/7                → id=7, fields=null
// GET /products/7?fields=name    → id=7, fields="name"`

const walkthroughSteps: WalkthroughStep[] = [
  { id: "path", label: "@PathVariable — from the URL structure", detail: "{id} in the mapping is a placeholder. Spring extracts whatever segment sits in that position of the actual URL and converts it to Long.", lines: [1, 3] },
  { id: "param", label: "@RequestParam — from the query string", detail: "fields is optional here (required = false), read from anything after the ? in the URL, like ?fields=name.", lines: [4, 4] },
  { id: "call", label: "Both arrive as normal method parameters", detail: "By the time your method body runs, id and fields are just plain typed Java values — no parsing code needed.", lines: [5, 5] },
]

const defaultExample = `@GetMapping("/products")
public List<Product> search(
    @RequestParam(defaultValue = "0") int page,
    @RequestParam(defaultValue = "20") int size
) {
    return productService.search(page, size);
}

// GET /products              → page=0,  size=20
// GET /products?page=2       → page=2,  size=20
// GET /products?page=2&size=50 → page=2, size=50`

export default function RequestMappingLesson() {
  return (
    <>
      <p>
        Most real endpoints need more than just a static URL — they need to know <em>which</em> product, or filter
        results based on what the client asked for. Two annotations cover almost every case: one reads from the
        URL's structure, the other from its query string.
      </p>

      <h2>Two different parts of a URL</h2>
      <p>
        Take <code>{"/products/7?fields=name"}</code>. The <code>7</code> is part of the URL's <em>path</em> — it
        identifies which resource. <code>fields=name</code> is a <em>query parameter</em> — it modifies how that
        resource is returned. <code>@PathVariable</code> reads the first kind; <code>@RequestParam</code> reads the
        second.
      </p>
      <CodeBlock filename="ProductController.java" code={combinedExample} />
      <CodeWalkthrough
        title="Matching @PathVariable and @RequestParam"
        filename="ProductController.java"
        code={combinedExample}
        steps={walkthroughSteps}
        autoPlayMs={2600}
      />

      <AnalogyCard title="The path is the street address; the query string is special delivery instructions.">
        <code>/products/7</code> is like an address — it says exactly which building you're going to, and there's
        only one right answer. <code>?fields=name</code> is more like a note taped to the door: "leave it on the
        porch," "ring twice." It doesn't change which building you're delivering to, just how the delivery happens
        once you're there.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>@PathVariable reads a value baked into the URL itself; @RequestParam reads values after the ? in the URL.</p>}
        developer={
          <p>
            <code>@PathVariable</code> binds a named placeholder from the <code>@GetMapping</code> (or similar)
            template to a method parameter, converting it to the declared type. <code>@RequestParam</code> binds a
            query string key the same way, and supports <code>required</code> and <code>defaultValue</code> to make a
            parameter optional.
          </p>
        }
        interview={
          <p>
            Both annotations use the same underlying <code>WebDataBinder</code> conversion service that powers most
            of Spring MVC's argument resolution — the same mechanism that later binds an entire <code>@RequestBody</code>{" "}
            object (next lesson). If the URL segment or query value can't convert to the declared parameter type — a
            non-numeric string for a <code>Long id</code>, for instance — Spring responds with a 400 before your
            method body ever runs, rather than throwing a runtime exception inside it.
          </p>
        }
      />

      <h2>Optional parameters with sensible defaults</h2>
      <p>
        Pagination is the classic case: most callers won't specify a page or size, so give both a default instead of
        forcing every request to include them.
      </p>
      <CodeBlock filename="ProductController.java" code={defaultExample} />

      <Callout variant="tip">
        <code>required = false</code> without a <code>defaultValue</code> leaves the parameter as <code>null</code>{" "}
        (for object types) if it's absent — make sure your parameter type can actually hold <code>null</code>, or
        provide a <code>defaultValue</code> instead, which is almost always the cleaner choice for primitives like{" "}
        <code>int</code>.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="a placeholder name that doesn't match the parameter name"
        wrong={`@GetMapping("/products/{productId}")\npublic Product getOne(@PathVariable Long id) { }  // mismatch!`}
        right={`@GetMapping("/products/{id}")\npublic Product getOne(@PathVariable Long id) { }\n\n// or, explicit either way:\n@GetMapping("/products/{productId}")\npublic Product getOne(@PathVariable("productId") Long id) { }`}
        explanation={
          <p>
            By default, Spring matches a <code>@PathVariable</code> to the placeholder with the <em>same name</em> in
            the URL template. If they don't match and you haven't given an explicit name in the annotation, Spring
            can't resolve the binding and the app fails at startup rather than misbehaving silently.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question={'A client requests GET /products?page=2 but the size parameter has defaultValue = "20" and isn\'t in the URL. What happens?'}
        options={[
          { id: "a", text: "The request fails with a 400 error" },
          { id: "b", text: "size is bound to null" },
          { id: "c", text: "size is bound to 20, the declared default" },
          { id: "d", text: "The endpoint ignores the page parameter too" },
        ]}
        correctId="c"
        explanation="defaultValue supplies a fallback whenever the query parameter is absent from the request — the method receives size = 20 without any extra code."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Design the mapping"
        hint={<p>The category comes from the path (/categories/{'{categoryId}'}/products); minPrice and inStock are optional filters, so they belong in the query string.</p>}
      >
        Design a method signature for: "list products in a given category, optionally filtered by a minimum price and
        whether they're in stock" — reachable as{" "}
        <code>{"GET /categories/{categoryId}/products?minPrice=10&inStock=true"}</code>.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why put a resource identifier in the path instead of always using a query parameter?"
        answer={
          <p>
            It's a REST convention rooted in how URLs are meant to identify resources: <code>/products/7</code>{" "}
            says "this URL <em>is</em> product 7" — the identity is part of the address itself, which is what makes
            it cacheable and bookmarkable as a specific thing. <code>/products?id=7</code> technically works
            identically from Spring's perspective, but it reads as "products, filtered to id 7," which is a
            different semantic — a query, not an identity. The convention matters most for consistency across an
            API's URL design, not because Spring enforces one over the other.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "@PathVariable reads a value from the URL's structure — use it for resource identity.",
          "@RequestParam reads a value from the query string — use it for optional filters, pagination, and sorting.",
          "Both convert automatically to the declared parameter type, returning a 400 on a mismatch before your code runs.",
          "required = false leaves an absent parameter null; defaultValue gives it a concrete fallback instead.",
          "@PathVariable matches by name to the URL template placeholder unless you name it explicitly.",
        ]}
      />
    </>
  )
}
