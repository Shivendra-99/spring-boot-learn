import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const messyController = `@GetMapping("/products/{id}")
public ResponseEntity<Product> getOne(@PathVariable Long id) {
    try {
        Product product = productService.findById(id);
        return ResponseEntity.ok(product);
    } catch (ProductNotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
    }
}
// Now imagine writing this try/catch in every single controller method.`

const globalHandler = `public record ErrorResponse(String code, String message) {}

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(ProductNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ProductNotFoundException ex) {
        var body = new ErrorResponse("NOT_FOUND", ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
            .map(err -> err.getField() + ": " + err.getDefaultMessage())
            .collect(Collectors.joining(", "));
        var body = new ErrorResponse("VALIDATION_FAILED", message);
        return ResponseEntity.badRequest().body(body);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex) {
        var body = new ErrorResponse("INTERNAL_ERROR", "Something went wrong");
        return ResponseEntity.internalServerError().body(body);
    }
}`

const cleanController = `@GetMapping("/products/{id}")
public Product getOne(@PathVariable Long id) {
    // No try/catch here at all — if the product isn't found,
    // this simply throws, and ApiExceptionHandler catches it.
    return productService.findById(id);
}`

export default function ExceptionHandlingLesson() {
  return (
    <>
      <p>
        You just met <code>MethodArgumentNotValidException</code> — thrown automatically by <code>@Valid</code>{" "}
        failures. Without anything to catch it, Spring's default behavior takes over: a generic, not-very-helpful
        error response. This lesson is about taking control of that response, once, for the entire application.
      </p>

      <h2>The problem with per-method try/catch</h2>
      <p>
        The instinct is to wrap risky logic in a try/catch, right in the controller. It works — but doesn't scale.
        Every controller method that can fail needs its own copy of the same boilerplate.
      </p>
      <CodeBlock filename="ProductController.java (before)" code={messyController} />

      <AnalogyCard title="@RestControllerAdvice is a building's fire alarm system, not a smoke detector in every room.">
        You could put a separate smoke detector — and a separate person responsible for reacting to it — in every
        single room of a building. Or you could wire the whole building into one central system, so any smoke,
        anywhere, triggers the same well-tested response. <code>@RestControllerAdvice</code> is that central system
        for exceptions thrown anywhere in your controllers.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Instead of writing try/catch in every controller method, one special class catches errors from your whole app and turns them into consistent responses.</p>}
        developer={
          <p>
            <code>@ExceptionHandler</code> on a method inside a <code>@RestControllerAdvice</code>-annotated class
            catches exceptions of the declared type thrown from <em>any</em> controller in the application, and lets
            you map each one to a specific <code>ResponseEntity</code>.
          </p>
        }
        interview={
          <p>
            <code>@ControllerAdvice</code> (and its REST-flavored sibling <code>@RestControllerAdvice</code>, which
            adds <code>@ResponseBody</code>) integrates through the same <code>HandlerExceptionResolver</code> chain
            the <code>DispatcherServlet</code> consults after a handler method throws — mentioned back in the Spring
            MVC lesson. Handler methods are matched by exception type specificity: a handler for a specific exception
            subclass takes priority over one for a more general supertype like <code>Exception</code>.
          </p>
        }
      />

      <h2>One class, every controller covered</h2>
      <p>Notice the exception-type specificity: a specific business exception, a framework exception from validation, and a catch-all fallback.</p>
      <CodeBlock filename="ApiExceptionHandler.java" code={globalHandler} />

      <p>With this in place, every controller gets dramatically simpler — just let exceptions propagate.</p>
      <CodeBlock filename="ProductController.java (after)" code={cleanController} />

      <Callout variant="tip">
        This is exactly what turns last lesson's raw <code>MethodArgumentNotValidException</code> into your API's
        own consistent <code>{"{ code, message }"}</code> shape — one handler, reused for every validation failure
        across the entire application.
      </Callout>

      <h2>Designing the error shape itself</h2>
      <p>
        The one design decision that matters most here isn't the annotation — it's picking one consistent JSON shape
        for every error response, so API consumers can write generic error-handling code once, instead of parsing a
        different structure per endpoint.
      </p>

      <Callout variant="warning">
        A catch-all <code>@ExceptionHandler(Exception.class)</code> is useful as a last resort, but be careful what
        it exposes. Returning a raw exception message to the client can leak internal details — stack traces, SQL
        fragments, class names — that are genuinely useful to an attacker probing your API.
      </Callout>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="one giant catch-all handler for everything"
        wrong={`@ExceptionHandler(Exception.class)\npublic ResponseEntity<?> handleEverything(Exception ex) {\n    return ResponseEntity.status(500).body(ex.getMessage());  // leaks internals, wrong status for most cases\n}`}
        right={`Specific handlers for specific exceptions,\nplus a narrow catch-all as the last resort.`}
        explanation={
          <p>
            A validation failure and a database connection error are not the same problem and shouldn't get the same
            status code or the same message. Handling <code>Exception</code> as the only case forces every distinct
            failure into one generic (usually 500) response, hiding information the client actually needs to react
            correctly.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="A ProductNotFoundException and a general Exception handler both exist in the same @RestControllerAdvice. Which one handles a thrown ProductNotFoundException?"
        options={[
          { id: "a", text: "The Exception handler, since it's declared to catch everything" },
          { id: "b", text: "Both run, in declaration order" },
          { id: "c", text: "The more specific ProductNotFoundException handler" },
          { id: "d", text: "Neither — it falls through to Spring's default error page" },
        ]}
        correctId="c"
        explanation="Spring matches the most specific applicable exception handler, not the first one declared or the most general one. A handler for the exact thrown type (or its closest matching supertype) wins over a broader catch-all."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Add a new handler"
        hint={<p>@ExceptionHandler(InsufficientStockException.class), returning ResponseEntity.status(HttpStatus.CONFLICT) with your ErrorResponse body.</p>}
      >
        Your service throws a custom <code>InsufficientStockException</code> when an order exceeds available stock.
        Add a handler for it to <code>ApiExceptionHandler</code> that returns <code>409 Conflict</code> with a
        message.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="What's the difference between @ExceptionHandler on a single controller and inside a @RestControllerAdvice class?"
        answer={
          <p>
            The annotation itself works identically either way — the difference is scope. An{" "}
            <code>@ExceptionHandler</code> method defined directly inside a controller only catches exceptions thrown
            by that specific controller's own handler methods. The same annotation inside a class marked{" "}
            <code>@RestControllerAdvice</code> applies globally, catching matching exceptions thrown from any
            controller in the application. In practice, most real applications use the global form almost
            exclusively, reserving a controller-local handler only for genuinely controller-specific error behavior.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "@RestControllerAdvice + @ExceptionHandler centralizes error handling across every controller in the app.",
          "Spring matches the most specific applicable exception handler, not declaration order.",
          "Design one consistent error response shape, reused by every handler.",
          "A broad Exception catch-all is a useful last resort, but shouldn't leak internal details to the client.",
          "With centralized handling in place, controller methods can let exceptions propagate instead of catching them locally.",
        ]}
      />
    </>
  )
}
