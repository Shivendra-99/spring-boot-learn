import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const requestBodyExample = `public record CreateProductRequest(String name, BigDecimal price) {}

@PostMapping("/products")
public Product create(@RequestBody CreateProductRequest request) {
    return productService.create(request.name(), request.price());
}

// POST /products
// { "name": "Mechanical Keyboard", "price": 89.99 }
// → Jackson deserializes the JSON body straight into the record`

const responseEntityExample = `@PostMapping("/products")
public ResponseEntity<ProductDto> create(@RequestBody CreateProductRequest request) {
    Product created = productService.create(request.name(), request.price());
    URI location = URI.create("/products/" + created.getId());
    return ResponseEntity.created(location).body(ProductDto.from(created));
}

// Response: 201 Created
// Location: /products/42
// Body: { "id": 42, "name": "Mechanical Keyboard", "price": 89.99 }`

const entityVsDto = `@Entity
public class Product {
    @Id @GeneratedValue
    private Long id;
    private String name;
    private BigDecimal price;
    @OneToMany(mappedBy = "product", fetch = FetchType.LAZY)
    private List<Review> reviews;   // lazy — dangerous to serialize directly
    private BigDecimal internalCostBasis; // never meant to leave the server
}

public record ProductDto(Long id, String name, BigDecimal price) {
    public static ProductDto from(Product product) {
        return new ProductDto(product.getId(), product.getName(), product.getPrice());
    }
}`

export default function RequestResponseBodiesLesson() {
  return (
    <>
      <p>
        <code>@PathVariable</code> and <code>@RequestParam</code> handle small pieces of data in a URL. Creating or
        updating a resource usually means sending a whole structured object — a JSON body — and that's a different
        annotation entirely.
      </p>

      <h2>Reading a JSON body</h2>
      <p>
        <code>@RequestBody</code> tells Spring to take the entire HTTP request body and deserialize it into the
        parameter's type, using the same Jackson machinery that serializes responses, just running in reverse.
      </p>
      <CodeBlock filename="ProductController.java" code={requestBodyExample} />

      <AnalogyCard title="@RequestBody is unpacking a shipped box; @PathVariable is reading the shipping label.">
        The address on the label (the URL) tells you where the package is going and roughly what it is — one item,
        identified. What's actually inside the box — the full structured contents — is the request body. You open the
        box (<code>@RequestBody</code>) to get the real data, but you already knew where it was headed from the label
        alone.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>@RequestBody takes the JSON someone sent and turns it into a real Java object you can use directly.</p>}
        developer={
          <p>
            <code>@RequestBody</code> routes the raw request body through Spring's{" "}
            <code>HttpMessageConverter</code> chain in reverse — Jackson's converter deserializes JSON into the
            declared parameter type. Combined with <code>@Valid</code> (next lesson), this is also where incoming
            data gets validated before it reaches your business logic.
          </p>
        }
        interview={
          <p>
            <code>@RequestBody</code> and <code>@ResponseBody</code> use the same <code>HttpMessageConverter</code>{" "}
            abstraction in opposite directions — one reads the request's <code>Content-Type</code> to pick a
            converter for deserialization, the other reads the request's <code>Accept</code> header to pick one for
            serialization. Understanding that symmetry is what makes content negotiation (JSON vs. XML vs. anything
            else) make sense as one mechanism instead of two unrelated ones.
          </p>
        }
      />

      <h2>Controlling exactly what comes back</h2>
      <p>
        Returning a plain object always answers with <code>200 OK</code>. A successful creation should really answer{" "}
        <code>201 Created</code>, with a <code>Location</code> header pointing at the new resource — and{" "}
        <code>ResponseEntity&lt;T&gt;</code> is what gives you that control.
      </p>
      <CodeBlock filename="ProductController.java" code={responseEntityExample} />

      <Callout variant="tip">
        <code>ResponseEntity</code> has convenience factory methods for the common cases —{" "}
        <code>ResponseEntity.ok(body)</code>, <code>ResponseEntity.created(uri).body(...)</code>,{" "}
        <code>ResponseEntity.noContent().build()</code> — so you rarely need the fully explicit{" "}
        <code>new ResponseEntity&lt;&gt;(body, headers, status)</code> constructor.
      </Callout>

      <h2>Why the response type usually isn't your @Entity</h2>
      <p>
        It's tempting to return the JPA entity directly and skip writing a separate type. It causes real problems
        once the app grows past a toy example.
      </p>
      <CodeBlock filename="Product.java vs ProductDto.java" code={entityVsDto} />

      <Callout variant="warning" title="Three concrete risks of serializing an @Entity directly">
        A lazy-loaded field like <code>reviews</code> can throw a <code>LazyInitializationException</code> if
        serialized outside an open transaction, or silently trigger an extra query if it doesn't. A field like{" "}
        <code>internalCostBasis</code> that should never leave the server gets exposed to every API consumer with no
        extra effort required. And renaming a database column now breaks your public API contract, since the two are
        no longer decoupled at all.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="always returning 200 OK regardless of what happened"
        wrong={`@PostMapping("/products")\npublic Product create(@RequestBody CreateProductRequest req) {\n    return productService.create(req);  // always 200\n}`}
        right={`@PostMapping("/products")\npublic ResponseEntity<Product> create(@RequestBody CreateProductRequest req) {\n    Product created = productService.create(req);\n    return ResponseEntity.status(HttpStatus.CREATED).body(created);\n}`}
        explanation={
          <p>
            A REST client relies on status codes to know what actually happened without parsing the body. Always
            answering 200 — even for a successful create, or a delete — pushes that responsibility onto the response
            body instead, which most HTTP tooling and client libraries don't expect.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="After successfully creating a resource, what's the most correct HTTP status to return?"
        options={[
          { id: "a", text: "200 OK" },
          { id: "b", text: "201 Created" },
          { id: "c", text: "204 No Content" },
          { id: "d", text: "302 Found" },
        ]}
        correctId="b"
        explanation="201 Created specifically communicates that a new resource now exists, and is conventionally paired with a Location header pointing at it — 200 OK is more appropriate for reads or updates that don't create anything new."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Pick the right status code"
        hint={<p>A successful DELETE with nothing meaningful to return conventionally uses 204 No Content.</p>}
      >
        Your <code>DELETE /products/{"{id}"}</code> endpoint successfully removes a product and has nothing useful to
        return in the body. Which <code>ResponseEntity</code> factory method and status code fits best?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What specifically can go wrong if you return a JPA @Entity directly from a REST controller?"
        answer={
          <p>
            A few distinct failure modes, not just one. If the entity has a lazy-loaded association and it's
            serialized after the transaction (and therefore the Hibernate session) has closed, you get a{" "}
            <code>LazyInitializationException</code>. If it's still open, Jackson touching that lazy field can
            trigger an unplanned extra query, hurting performance in a way that's easy to miss in testing. Beyond
            exceptions, there's a design problem: every field on the entity — including ones never meant to be
            public — becomes part of your API's contract, and a schema change (renaming a column, adding a
            relationship) now silently changes what your API returns. A dedicated DTO, mapped explicitly, avoids all
            three at once.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "@RequestBody deserializes the entire HTTP request body into a Java object via Jackson.",
          "ResponseEntity<T> gives full control over status code and headers, not just the body.",
          "201 Created (with a Location header) is the conventional response to a successful create.",
          "Returning a JPA @Entity directly risks lazy-loading exceptions and leaks internal fields as public API.",
          "A DTO decouples your API's public shape from your database schema, letting each evolve independently.",
        ]}
      />
    </>
  )
}
