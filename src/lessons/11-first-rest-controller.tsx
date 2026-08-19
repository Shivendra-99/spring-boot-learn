import { Terminal } from "lucide-react"
import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const fullController = `@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public List<Product> getAll() {
        return productService.findAll();
    }

    @GetMapping("/{id}")
    public Product getOne(@PathVariable Long id) {
        return productService.findById(id);
    }

    @PostMapping
    public Product create(@RequestBody Product product) {
        return productService.save(product);
    }
}`

const curlExample = `curl http://localhost:8080/api/products/7

{
  "id": 7,
  "name": "Mechanical Keyboard",
  "price": 89.99
}`

export default function FirstRestControllerLesson() {
  return (
    <>
      <p>
        You've seen the front controller that routes every request. Now the part you'll write constantly: the
        controller class itself, and the small set of annotations that turn a plain Java method into a working REST
        endpoint.
      </p>

      <h2>@Controller vs @RestController</h2>
      <p>
        A plain <code>@Controller</code> method's return value is treated as a <em>view name</em> — Spring looks for
        a template with that name and renders it as HTML. That's the original use case for Spring MVC.{" "}
        <code>@RestController</code> is a shorthand for <code>@Controller</code> + <code>@ResponseBody</code> applied
        to every method in the class: instead of resolving a view, the return value is serialized directly into the
        response body — as JSON, via Jackson, with zero configuration required.
      </p>

      <AnalogyCard title="@ResponseBody is the difference between mailing a letter and reading it aloud over the phone.">
        A plain <code>@Controller</code> method hands back the name of a document to go fetch and mail (a view
        template). <code>@ResponseBody</code> skips the document entirely — it just reads the actual data straight
        back to whoever's asking, right now, in a format they can parse immediately.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>@RestController is what you put on a class so its methods return real data (usually JSON) instead of a web page.</p>}
        developer={
          <p>
            <code>@RestController</code> combines <code>@Controller</code> and <code>@ResponseBody</code>. Return
            values are passed through Spring's <code>HttpMessageConverter</code> chain — by default,{" "}
            <code>MappingJackson2HttpMessageConverter</code> — which serializes any Java object to JSON automatically,
            based on the request's <code>Accept</code> header.
          </p>
        }
        interview={
          <p>
            Content negotiation happens via <code>HttpMessageConverter</code> implementations registered with the{" "}
            <code>DispatcherServlet</code>. Jackson's converter is auto-configured the moment it's on the classpath
            (which <code>spring-boot-starter-web</code> already includes), and is selected based on the request's{" "}
            <code>Accept</code> header — matching this course's earlier look at how auto-configuration inspects the
            classpath and backs off if you supply your own <code>ObjectMapper</code> bean.
          </p>
        }
      />

      <h2>A complete, working controller</h2>
      <p>Every HTTP verb has a matching mapping annotation — this one class shows the three you'll use most.</p>
      <CodeBlock filename="ProductController.java" code={fullController} />

      <div className="not-prose overflow-x-auto rounded-lg border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted/50">
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">HTTP verb</th>
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">Annotation</th>
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">Typical use</th>
            </tr>
          </thead>
          <tbody className="text-muted-foreground">
            <tr className="even:bg-muted/20">
              <td className="border-b px-3 py-2">GET</td>
              <td className="border-b px-3 py-2 font-mono-code text-[13px]">@GetMapping</td>
              <td className="border-b px-3 py-2">Read one or many resources</td>
            </tr>
            <tr className="even:bg-muted/20">
              <td className="border-b px-3 py-2">POST</td>
              <td className="border-b px-3 py-2 font-mono-code text-[13px]">@PostMapping</td>
              <td className="border-b px-3 py-2">Create a new resource</td>
            </tr>
            <tr className="even:bg-muted/20">
              <td className="border-b px-3 py-2">PUT</td>
              <td className="border-b px-3 py-2 font-mono-code text-[13px]">@PutMapping</td>
              <td className="border-b px-3 py-2">Replace a resource entirely</td>
            </tr>
            <tr className="even:bg-muted/20">
              <td className="border-b px-3 py-2">PATCH</td>
              <td className="border-b px-3 py-2 font-mono-code text-[13px]">@PatchMapping</td>
              <td className="border-b px-3 py-2">Partially update a resource</td>
            </tr>
            <tr className="even:bg-muted/20">
              <td className="border-b px-3 py-2">DELETE</td>
              <td className="border-b px-3 py-2 font-mono-code text-[13px]">@DeleteMapping</td>
              <td className="border-b px-3 py-2">Remove a resource</td>
            </tr>
          </tbody>
        </table>
      </div>

      <Callout variant="tip">
        <code>@RequestMapping("/api/products")</code> on the class prefixes every method's mapping — that's why{" "}
        <code>getOne</code>'s <code>@GetMapping("/{"{id}"}")</code> actually answers{" "}
        <code>GET /api/products/{"{id}"}</code>, not just <code>/{"{id}"}</code>.
      </Callout>

      <h2>Trying it for real</h2>
      <p>Once the app is running, hitting the endpoint from a terminal is the fastest sanity check there is.</p>
      <CodeBlock language="bash" filename="terminal" code={curlExample} />
      <div className="not-prose flex items-start gap-3 rounded-lg border px-4 py-3 text-sm">
        <Terminal className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-muted-foreground">
          No Postman, no frontend, no extra setup required — <code>curl</code> (or just pasting the URL into a
          browser, for a GET) is enough to confirm a REST endpoint actually works.
        </p>
      </div>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="mixing @Controller and manual @ResponseBody inconsistently"
        wrong={`@Controller\npublic class ProductController {\n    @GetMapping("/api/products")\n    public List<Product> getAll() { ... }  // returns a view name?! bug\n}`}
        right={`@RestController\npublic class ProductController {\n    @GetMapping("/api/products")\n    public List<Product> getAll() { ... }  // serialized to JSON\n}`}
        explanation={
          <p>
            With plain <code>@Controller</code> and no <code>@ResponseBody</code>, Spring tries to resolve the
            returned object as a view name — which fails, since a <code>List&lt;Product&gt;</code> obviously isn't
            one. For a pure REST API, reach for <code>@RestController</code> from the start instead of adding{" "}
            <code>@ResponseBody</code> to every method by hand.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What does @ResponseBody actually change about how a controller method's return value is handled?"
        options={[
          { id: "a", text: "It makes the method run asynchronously" },
          { id: "b", text: "It skips view resolution and serializes the return value directly into the response body" },
          { id: "c", text: "It validates the return value" },
          { id: "d", text: "It changes the HTTP status code to 200" },
        ]}
        correctId="b"
        explanation="Without @ResponseBody, a controller's return value is resolved as a view name. With it, the value is passed through an HttpMessageConverter (Jackson, by default) and written straight into the response body."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Add the missing endpoint"
        hint={<p>@DeleteMapping({'"/{id}"'}) with a @PathVariable Long id parameter, calling productService.delete(id).</p>}
      >
        <code>ProductController</code> above has create, read-one, and read-all — but no delete. Write the method
        signature (annotation and parameters) for <code>DELETE /api/products/{"{id}"}</code>.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="How does Spring know to serialize a returned Java object as JSON specifically, and not XML or plain text?"
        answer={
          <p>
            Spring picks from its registered <code>HttpMessageConverter</code> list by matching the request's{" "}
            <code>Accept</code> header against what each converter can produce — this is HTTP content negotiation,
            not something specific to Spring. Jackson's JSON converter is auto-configured whenever Jackson is on the
            classpath (which it is by default with <code>spring-boot-starter-web</code>), and JSON happens to be the
            overwhelmingly common default clients request. If a client sent <code>Accept: application/xml</code> and
            an XML converter were also registered, the exact same controller method would return XML instead, with
            no code changes required.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "@RestController = @Controller + @ResponseBody applied to every method in the class.",
          "@GetMapping, @PostMapping, @PutMapping, @PatchMapping, and @DeleteMapping map to their matching HTTP verbs.",
          "@RequestMapping on the class prefixes every method's own mapping.",
          "Jackson serializes returned Java objects to JSON automatically — no manual serialization code needed.",
          "curl (or a browser, for GET) is often the fastest way to sanity-check a new endpoint.",
        ]}
      />
    </>
  )
}
