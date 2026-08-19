import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const unitTest = `@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @InjectMocks
    private OrderService orderService;

    @Test
    void placeOrder_savesAndReturnsTheOrder() {
        when(orderRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        Order result = orderService.placeOrder(new OrderRequest("sku-1", 2));

        assertThat(result.getQuantity()).isEqualTo(2);
        verify(orderRepository).save(any());
    }
}`

const webMvcTest = `@WebMvcTest(OrderController.class)
class OrderControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean  // a fake OrderService — no real Spring context beyond the web layer
    private OrderService orderService;

    @Test
    void getOrder_returns404WhenMissing() throws Exception {
        when(orderService.findById(99L)).thenThrow(new OrderNotFoundException(99L));

        mockMvc.perform(get("/api/orders/99"))
            .andExpect(status().isNotFound());
    }
}`

const dataJpaTest = `@DataJpaTest  // boots ONLY the JPA layer, against an in-memory database
class OrderRepositoryTest {

    @Autowired
    private OrderRepository orderRepository;

    @Test
    void findByStatus_returnsOnlyMatchingOrders() {
        orderRepository.save(new Order(OrderStatus.SHIPPED));
        orderRepository.save(new Order(OrderStatus.PENDING));

        List<Order> shipped = orderRepository.findByStatus(OrderStatus.SHIPPED);

        assertThat(shipped).hasSize(1);
    }
}`

const springBootTest = `@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
class OrderApiIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16");

    @Autowired
    private TestRestTemplate restTemplate;

    @Test
    void placingAnOrder_endToEnd() {
        var response = restTemplate.postForEntity("/api/orders", new OrderRequest("sku-1", 2), Order.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }
}`

export default function TestingSpringBootLesson() {
  return (
    <>
      <p>
        Not every test needs the entire application running. Spring Boot gives you four distinct levels of test,
        each loading progressively more of the real application — and picking the right level for a given test is
        what keeps a test suite both trustworthy and fast.
      </p>

      <h2>Level 1: plain unit tests, no Spring at all</h2>
      <p>
        For a service class whose logic doesn't depend on Spring wiring itself, plain JUnit and Mockito are enough —
        no <code>ApplicationContext</code> loads, so these run in milliseconds.
      </p>
      <CodeBlock filename="OrderServiceTest.java" code={unitTest} />

      <AnalogyCard title="Slice tests are a dress rehearsal on one stage, not the full theater with every actor.">
        Testing the web layer alone is like rehearsing just the actors' blocking on stage, with a stand-in for the
        orchestra — you verify what actually matters for that rehearsal without needing every other department
        present. A full integration test is opening night: every department, together, exactly as the audience will
        see it — valuable, but far more expensive to run for every single scene.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>Spring Boot has different levels of testing — from plain, fast unit tests to full tests that boot the entire app — and picking the right one for each test keeps the suite fast without losing confidence.</p>}
        developer={
          <p>
            <code>@WebMvcTest</code> and <code>@DataJpaTest</code> are "slice tests" — each boots only the beans
            relevant to one layer (web, or data), auto-configuring a <code>MockMvc</code> or an in-memory database
            respectively. <code>@SpringBootTest</code> boots the entire <code>ApplicationContext</code>, the closest
            thing to running the real application.
          </p>
        }
        interview={
          <p>
            Slice tests exist specifically because a full <code>@SpringBootTest</code> context is expensive to build
            — every additional test class using a differently-configured context forces Spring's test framework to
            build and cache a new context, and a large suite with many slightly different full contexts can make
            "run the tests" a multi-minute affair. Reserving <code>@SpringBootTest</code> for genuine end-to-end
            scenarios, and using slice tests for layer-specific logic, is what keeps a growing test suite's runtime
            proportional to what's actually being tested, not to the size of the whole application.
          </p>
        }
      />

      <h2>Level 2: slice tests for one layer</h2>
      <CodeBlock filename="OrderControllerTest.java" code={webMvcTest} />
      <CodeBlock filename="OrderRepositoryTest.java" code={dataJpaTest} />
      <p>
        <code>@WebMvcTest</code> boots the web layer — controllers, filters, exception handlers — with everything
        else mocked. <code>@DataJpaTest</code> boots the JPA layer against a real (typically in-memory) database,
        with the web and service layers absent entirely.
      </p>

      <h2>Level 3: the real thing, end to end</h2>
      <CodeBlock filename="OrderApiIntegrationTest.java" code={springBootTest} />

      <Callout variant="tip" title="Testcontainers: a real database, not an in-memory stand-in">
        An in-memory database (H2, commonly) is fast but isn't the same database engine as production — subtle
        SQL dialect differences can pass locally and fail against real Postgres. Testcontainers spins up an actual
        Postgres instance in Docker for the test's duration, giving genuine confidence that the same SQL and JPA
        mappings behave identically in the test and in production.
      </Callout>

      <div className="not-prose overflow-x-auto rounded-lg border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted/50">
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">Test type</th>
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">What loads</th>
              <th className="border-b px-3 py-2 text-left text-xs font-semibold text-foreground">Speed</th>
            </tr>
          </thead>
          <tbody className="text-muted-foreground">
            <tr>
              <td className="border-b px-3 py-2">Plain unit test</td>
              <td className="border-b px-3 py-2">Nothing — no Spring context</td>
              <td className="border-b px-3 py-2">Milliseconds</td>
            </tr>
            <tr>
              <td className="border-b px-3 py-2">@WebMvcTest / @DataJpaTest</td>
              <td className="border-b px-3 py-2">One layer only</td>
              <td className="border-b px-3 py-2">Fast</td>
            </tr>
            <tr>
              <td className="border-b px-3 py-2">@SpringBootTest</td>
              <td className="border-b px-3 py-2">The entire application</td>
              <td className="border-b px-3 py-2">Slow</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="reaching for @SpringBootTest for every single test"
        wrong={`@SpringBootTest\nclass OrderServiceTest {\n    // boots the ENTIRE app just to test one service method\n}`}
        right={`@ExtendWith(MockitoExtension.class)\nclass OrderServiceTest {\n    // plain unit test — no Spring context needed at all\n}`}
        explanation={
          <p>
            A test suite where every test loads a full application context grows painfully slow as the codebase
            grows, even though most tests never actually need the whole app running to verify what they're checking.
            Reach for the lightest test type that genuinely exercises what you're testing.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="Why is @DataJpaTest generally faster than @SpringBootTest for testing a repository method?"
        options={[
          { id: "a", text: "It uses a faster programming language internally" },
          { id: "b", text: "It only boots the JPA layer, not the entire application context" },
          { id: "c", text: "It skips writing to the database entirely" },
          { id: "d", text: "There's no actual difference in speed" },
        ]}
        correctId="b"
        explanation="@DataJpaTest boots only the beans relevant to the JPA layer against an in-memory database — a much smaller context to build than @SpringBootTest's full application, which is what makes it faster."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Pick the right test type"
        hint={<p>A pure calculation with no Spring dependencies is exactly what a plain, Spring-free unit test is for.</p>}
      >
        You need to test a method that calculates a discount percentage based on order total — no repository, no
        controller, pure logic. Which of the four test types from this lesson is the right fit, and why?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why would you use Testcontainers instead of just testing against an in-memory database like H2?"
        answer={
          <p>
            An in-memory database is fast and convenient, but it isn't the same engine as production — different SQL
            dialects, different handling of things like case sensitivity, JSON columns, or specific constraint
            behaviors can mean a query that passes against H2 fails (or behaves subtly differently) against real
            Postgres or MySQL. Testcontainers runs the actual production database engine, in Docker, for the
            duration of the test — trading some test startup time for genuine confidence that what passes in CI will
            behave identically in production, closing exactly the gap an in-memory substitute leaves open.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "Plain JUnit + Mockito unit tests need no Spring context at all — fastest, for logic without Spring wiring.",
          "@WebMvcTest and @DataJpaTest are slice tests, booting only one layer for faster, focused testing.",
          "@SpringBootTest boots the entire application — reserve it for genuine end-to-end scenarios.",
          "Testcontainers runs a real database engine in Docker, closing the gap an in-memory substitute leaves open.",
          "Match the test type to what's actually being tested — a suite that over-uses @SpringBootTest grows slow.",
        ]}
      />
    </>
  )
}
