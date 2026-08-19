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

const dtoWithConstraints = `public record CreateProductRequest(

    @NotBlank(message = "name is required")
    String name,

    @NotNull
    @DecimalMin(value = "0.01", message = "price must be positive")
    BigDecimal price,

    @Email
    String supplierContact,

    @Size(max = 500)
    String description
) {}`

const controllerWithValid = `@PostMapping("/products")
public ResponseEntity<Product> create(
    @Valid @RequestBody CreateProductRequest request
) {
    // If we get here, every constraint above already passed.
    Product created = productService.create(request);
    return ResponseEntity.status(HttpStatus.CREATED).body(created);
}`

const validationSteps: FlowStep[] = [
  { id: "receive", label: "1. Body arrives", detail: "@RequestBody deserializes the JSON into a CreateProductRequest, before any validation runs.", icon: undefined },
  { id: "check", label: "2. @Valid triggers constraint checks", detail: "Every constraint annotation on the record is evaluated against the deserialized object.", icon: undefined },
  { id: "fail", label: "3a. Any constraint fails", detail: "Spring throws MethodArgumentNotValidException — your controller method body never runs at all.", icon: undefined, tone: "warning" },
  { id: "pass", label: "3b. Every constraint passes", detail: "The method body runs, and every field is guaranteed to already satisfy its constraints.", icon: undefined, tone: "success" },
]

const customValidator = `@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = SkuFormatValidator.class)
public @interface ValidSku {
    String message() default "must match format AA-1234";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}

public class SkuFormatValidator implements ConstraintValidator<ValidSku, String> {
    public boolean isValid(String value, ConstraintValidatorContext ctx) {
        return value != null && value.matches("[A-Z]{2}-\\\\d{4}");
    }
}`

export default function BeanValidationLesson() {
  return (
    <>
      <p>
        <code>@RequestBody</code> guarantees the incoming JSON is well-formed enough to become a Java object. It
        says nothing about whether the <em>values</em> make sense — a blank name, a negative price, a malformed
        email would all sail straight through. <strong>Bean Validation</strong> closes that gap.
      </p>

      <h2>Constraints live right on the DTO</h2>
      <p>
        Jakarta Bean Validation (the successor to the older <code>javax.validation</code> spec) provides a set of
        constraint annotations you attach directly to fields — declaring the rules right where the data is defined,
        instead of scattered validation logic buried inside a service method.
      </p>
      <CodeBlock filename="CreateProductRequest.java" code={dtoWithConstraints} />

      <AnalogyCard title="Bean Validation is a bouncer checking IDs at the door, not a detective investigating after the fact.">
        The bouncer doesn't let anyone in and figure out later whether they were allowed — the check happens right at
        the entrance, before anyone sets foot inside. <code>@Valid</code> works the same way: bad data is rejected at
        the door of your controller, before it ever reaches your business logic.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>You mark fields with rules like "can't be blank" or "must be a positive number," and Spring checks them automatically before your code runs.</p>}
        developer={
          <p>
            Constraint annotations like <code>@NotBlank</code>, <code>@Size</code>, and <code>@Email</code> come
            from Jakarta Bean Validation, implemented by Hibernate Validator (auto-configured by{" "}
            <code>spring-boot-starter-validation</code>). Adding <code>@Valid</code> to a controller parameter tells
            Spring MVC to run those checks immediately after deserialization.
          </p>
        }
        interview={
          <p>
            A failed <code>@Valid</code> check on a <code>@RequestBody</code> parameter throws{" "}
            <code>MethodArgumentNotValidException</code>, which by default Spring Boot converts into a 400 response
            with a default (fairly raw) error body. In practice, this exception is almost always caught by a{" "}
            <code>@RestControllerAdvice</code> handler — covered in the next lesson — to reshape it into your API's
            own consistent error format instead of Spring's default one.
          </p>
        }
      />

      <h2>Turning validation on for one endpoint</h2>
      <p>
        The constraints on the DTO do nothing by themselves — <code>@Valid</code> is what actually triggers the
        check for a given parameter.
      </p>
      <CodeBlock filename="ProductController.java" code={controllerWithValid} />
      <StepFlowDiagram title="What @Valid actually does" steps={validationSteps} autoPlayMs={1500} />

      <Callout variant="warning">
        Forgetting <code>@Valid</code> is the single most common mistake here — every constraint annotation you wrote
        is silently ignored, and invalid data flows straight into your business logic with no error at all.
      </Callout>

      <h2>Writing your own constraint</h2>
      <p>
        The built-in constraints cover common cases, but domain-specific rules — a product SKU format, say — need a
        custom one. It's more setup than a built-in annotation, but it plugs into exactly the same{" "}
        <code>@Valid</code> pipeline once written.
      </p>
      <CodeBlock filename="ValidSku.java + SkuFormatValidator.java" code={customValidator} />

      <h2>Common mistakes</h2>
      <CommonMistake
        title="forgetting @Valid on the parameter"
        wrong={`public ResponseEntity<Product> create(\n    @RequestBody CreateProductRequest request  // constraints never checked!\n) { ... }`}
        right={`public ResponseEntity<Product> create(\n    @Valid @RequestBody CreateProductRequest request\n) { ... }`}
        explanation={
          <p>
            Bean Validation constraints are entirely inert without <code>@Valid</code> (or <code>@Validated</code> on
            the class, for method-level validation elsewhere). The annotations still compile and look correct — they
            just never run.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="A request body fails a @NotBlank check on a @Valid @RequestBody parameter. What happens to the controller method?"
        options={[
          { id: "a", text: "It runs normally, with the field set to an empty string" },
          { id: "b", text: "It runs, but a warning is logged" },
          { id: "c", text: "It never runs — Spring throws MethodArgumentNotValidException first" },
          { id: "d", text: "It runs with the field set to null" },
        ]}
        correctId="c"
        explanation="A failed @Valid check short-circuits the request entirely. The controller method body is never invoked — Spring throws the exception before your code sees the data at all."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Add the missing constraints"
        hint={<p>@Min(1) on quantity, and @NotBlank plus @Size(min = 2, max = 100) or similar on shippingAddress.</p>}
      >
        A <code>PlaceOrderRequest</code> record has <code>int quantity</code> (must be at least 1) and{" "}
        <code>String shippingAddress</code> (required, reasonable length). Add the constraint annotations for both.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Where does @Valid actually run in the request pipeline, and why does that matter?"
        answer={
          <p>
            It runs as part of argument resolution — after <code>@RequestBody</code> has deserialized the JSON into
            an object, but strictly before the controller method itself is invoked. That ordering matters: it means
            your service and business logic can trust that anything reaching them through a validated DTO already
            satisfies its declared constraints, and never needs to re-check basic things like "is this blank" or "is
            this a valid email format" defensively. It also means validation failures are caught in one consistent
            place — the Spring MVC layer — rather than scattered as ad hoc checks throughout the business logic.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Bean Validation constraints (@NotBlank, @Size, @Email, and more) live directly on the DTO's fields.",
          "@Valid on a @RequestBody parameter triggers those checks before the controller method runs.",
          "A failed check throws MethodArgumentNotValidException — your method body never executes.",
          "Custom constraints are possible for domain-specific rules, plugging into the same @Valid pipeline.",
          "Forgetting @Valid silently disables every constraint annotation — it's the most common mistake here.",
        ]}
      />
    </>
  )
}
