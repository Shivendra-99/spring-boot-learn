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

const brokerConfig = `@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOrigins("https://app.example.com");
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic");       // server → client broadcasts
        registry.setApplicationDestinationPrefixes("/app"); // client → server messages
    }
}`

const messageMapping = `@Controller
public class OrderStatusController {

    private final SimpMessagingTemplate messagingTemplate;

    // Client sends to /app/orders/subscribe — handled here
    @MessageMapping("/orders/subscribe")
    public void onSubscribe(@Payload SubscribeRequest request) {
        // ...
    }

    // Called from OrderService whenever an order's status changes —
    // NOT triggered by an incoming client message at all.
    public void broadcastStatusChange(Order order) {
        messagingTemplate.convertAndSend(
            "/topic/orders/" + order.getId(),
            new OrderStatusUpdate(order.getStatus())
        );
    }
}`

const connectionSteps: FlowStep[] = [
  { id: "handshake", label: "1. WebSocket handshake", detail: "The client connects to /ws — an HTTP request that \"upgrades\" into a persistent, two-way WebSocket connection.", icon: undefined },
  { id: "subscribe", label: "2. Client subscribes to a topic", detail: "The client tells the broker it wants updates on /topic/orders/42 — no request needed for each individual update.", icon: undefined },
  { id: "event", label: "3. Something happens server-side", detail: "An order's status changes, triggered by completely unrelated code — an entirely separate REST call, a scheduled job, anything.", icon: undefined },
  { id: "push", label: "4. Server pushes to every subscriber", detail: "SimpMessagingTemplate sends directly to /topic/orders/42 — every currently connected, subscribed client receives it instantly.", icon: undefined, tone: "success" },
]

export default function WebSocketsLesson() {
  return (
    <>
      <p>
        Every endpoint built so far in this course follows the same shape: the client asks, the server answers, the
        connection closes. That works poorly for "tell me the moment an order's status changes" — polling every few
        seconds is wasteful, and still not instant. WebSockets keep the connection open and let the server push,
        whenever it actually has something new.
      </p>

      <h2>A different kind of connection entirely</h2>
      <p>
        A WebSocket connection starts as a normal HTTP request that "upgrades" into a persistent, two-way channel —
        after the handshake, either side can send a message at any time, without waiting for the other to ask first.
        Spring's WebSocket support layers <strong>STOMP</strong> (a simple messaging protocol) on top, giving you
        familiar concepts — destinations, subscriptions, broadcasting — instead of raw byte frames.
      </p>

      <AnalogyCard title="HTTP is knocking on a door each time; a WebSocket is leaving the door open.">
        Every HTTP request is a fresh knock — you wait for someone to open the door, get your answer, and the door
        closes again. A WebSocket connection props the door open once, and after that, either side can just walk
        through and say something the instant they have news — no more knocking required.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>WebSockets keep a connection open so the server can push updates to the client the moment something happens, instead of the client having to keep asking.</p>}
        developer={
          <p>
            <code>@EnableWebSocketMessageBroker</code> turns on STOMP messaging support.{" "}
            <code>registerStompEndpoints</code> exposes the connection URL clients upgrade to;{" "}
            <code>configureMessageBroker</code> defines destination prefixes — <code>/topic</code> for
            broadcast-style messages the server pushes out, <code>/app</code> for messages a client sends that your
            own <code>@MessageMapping</code> methods handle.
          </p>
        }
        interview={
          <p>
            <code>SimpMessagingTemplate</code> is the key piece for server-initiated pushes — it lets any bean,
            triggered by anything (a REST controller, a Kafka listener, a scheduled job), broadcast to a topic
            without that trigger needing to be a WebSocket message itself. This is what makes "order status changed"
            genuinely push-based: the change can originate anywhere in the application, entirely decoupled from the
            WebSocket layer, and still reach every subscribed client instantly.
          </p>
        }
      />

      <h2>Setting it up</h2>
      <CodeBlock filename="WebSocketConfig.java" code={brokerConfig} />
      <CodeBlock filename="OrderStatusController.java" code={messageMapping} />
      <StepFlowDiagram title="From connection to a pushed update" steps={connectionSteps} autoPlayMs={1700} />

      <Callout variant="warning">
        <code>setAllowedOrigins</code> on the STOMP endpoint is the WebSocket equivalent of the CORS configuration
        from the Security module — the browser applies the same cross-origin restriction to a WebSocket handshake
        as it does to a regular fetch. Leaving it wide open exposes the same class of risk CORS misconfiguration
        does for a regular REST API.
      </Callout>

      <h2>Broadcast vs. targeted delivery</h2>
      <p>
        <code>convertAndSend("/topic/orders/42", ...)</code> reaches every client currently subscribed to that exact
        topic — fine for something like order status, which any interested party can see. For genuinely private,
        per-user messages, Spring's messaging support also has user-specific destinations (
        <code>convertAndSendToUser</code>), which route a message to one specific authenticated user's session only,
        not to every subscriber of a shared topic.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="leaving the STOMP endpoint's allowed origins wide open"
        wrong={`registry.addEndpoint("/ws").setAllowedOriginPatterns("*");`}
        right={`registry.addEndpoint("/ws").setAllowedOrigins("https://app.example.com");`}
        explanation={
          <p>
            Exactly like an overly permissive CORS configuration, an unrestricted WebSocket endpoint lets any
            website's JavaScript open a connection and interact with your messaging layer — list only the origins
            your actual frontend runs on.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="A REST controller updates an order's status via a plain HTTP PUT request. Can this trigger a WebSocket broadcast to subscribed clients?"
        options={[
          { id: "a", text: "No — only an incoming WebSocket message can trigger a broadcast" },
          { id: "b", text: "Yes — any bean can call SimpMessagingTemplate.convertAndSend, regardless of what triggered it" },
          { id: "c", text: "Only if the REST controller itself is annotated @MessageMapping" },
          { id: "d", text: "Only during the initial WebSocket handshake" },
        ]}
        correctId="b"
        explanation="SimpMessagingTemplate can be injected into and called from any bean — a REST controller, a service, a Kafka listener. The broadcast isn't tied to receiving a WebSocket message at all."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Broadcast from an unrelated trigger"
        hint={<p>Inject SimpMessagingTemplate into the scheduled job's class and call convertAndSend to the relevant topic once the batch finishes.</p>}
      >
        A nightly <code>@Scheduled</code> job recalculates inventory levels. You want connected admin dashboards to
        receive a live update the moment it finishes. Sketch how you'd wire that broadcast in, given what this lesson
        covered.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why use STOMP over WebSocket instead of working with raw WebSocket frames directly?"
        answer={
          <p>
            Raw WebSocket gives you nothing beyond a two-way byte stream — no built-in concept of topics,
            subscriptions, routing, or message structure; you'd have to invent all of that yourself for anything
            beyond the simplest one-to-one connection. STOMP is a lightweight messaging protocol layered on top that
            adds exactly those concepts — destinations to publish and subscribe to, a broker to route messages —
            which map naturally onto Spring's existing messaging abstractions (the same{" "}
            <code>@MessageMapping</code> style used elsewhere) and onto the publish/subscribe pattern this lesson's
            broadcast use case actually needs. For a genuinely simple, single-purpose connection, raw WebSocket is a
            valid, lighter-weight choice — STOMP earns its overhead once you need real routing between many
            producers and many subscribed clients.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "A WebSocket connection stays open after the initial handshake, letting either side push a message anytime.",
          "STOMP layers destinations, subscriptions, and broadcasting on top of raw WebSocket frames.",
          "SimpMessagingTemplate lets any bean push to a topic, regardless of what actually triggered the update.",
          "setAllowedOrigins on a STOMP endpoint is the WebSocket equivalent of CORS — never leave it wide open.",
          "convertAndSend broadcasts to every subscriber of a topic; convertAndSendToUser targets one specific user.",
        ]}
      />
    </>
  )
}
