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

const userDetailsService = `@Service
public class AppUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public AppUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) {
        AppUser user = userRepository.findByEmail(email)
            .orElseThrow(() -> new UsernameNotFoundException("No user: " + email));

        return User.withUsername(user.getEmail())
            .password(user.getHashedPassword())   // already hashed — never plain text
            .roles(user.getRole())
            .build();
    }
}`

const passwordEncoderBean = `@Configuration
public class PasswordConfig {
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}

@Service
public class RegistrationService {

    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;

    public void register(String email, String rawPassword) {
        String hashed = passwordEncoder.encode(rawPassword);
        userRepository.save(new AppUser(email, hashed));
        // The raw password is never stored or logged anywhere.
    }
}`

const loginSteps: FlowStep[] = [
  { id: "submit", label: "1. Credentials submitted", detail: "A username and raw password arrive, via HTTP Basic, a login form, or a custom endpoint.", icon: undefined },
  { id: "manager", label: "2. AuthenticationManager takes over", detail: "It delegates to a matching AuthenticationProvider to actually verify the credentials.", icon: undefined },
  { id: "load", label: "3. UserDetailsService.loadUserByUsername", detail: "Your implementation looks up the user — by email, in this example — and returns their UserDetails, including the HASHED password.", icon: undefined },
  { id: "verify", label: "4. PasswordEncoder.matches", detail: "The raw submitted password is hashed the same way and compared against the stored hash — never compared as plain text.", icon: undefined },
  { id: "result", label: "5. Authentication object created", detail: "On a match, an authenticated Authentication object is placed in the SecurityContext for the rest of the request.", icon: undefined, tone: "success" },
]

export default function AuthenticationUserdetailsLesson() {
  return (
    <>
      <p>
        The default login Spring Security auto-configures uses one hardcoded user with a randomly generated
        password printed to the console. A real application needs to check credentials against its own user store —
        two interfaces make that possible.
      </p>

      <h2>Telling Spring Security where your users live</h2>
      <p>
        <code>UserDetailsService</code> has exactly one method to implement:{" "}
        <code>loadUserByUsername</code>. Given an identifier (a username or email), it returns a{" "}
        <code>UserDetails</code> object — Spring Security's own representation of "a user," decoupled entirely from
        your own <code>AppUser</code> entity.
      </p>
      <CodeBlock filename="AppUserDetailsService.java" code={userDetailsService} />

      <AnalogyCard title="UserDetailsService is a translator, not the user database itself.">
        Spring Security doesn't know or care how you store users — a JPA table, an LDAP directory, an external API.
        <code>UserDetailsService</code> is the translator: it speaks your storage's language on one side, and hands
        back exactly the shape Spring Security expects on the other. Swap the storage entirely, and only the
        translator changes.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>You write one method that looks up a user by username and hands back their info in a format Spring Security understands.</p>}
        developer={
          <p>
            <code>UserDetailsService.loadUserByUsername</code> is invoked by an{" "}
            <code>AuthenticationProvider</code> during authentication. It returns a <code>UserDetails</code>{" "}
            (Spring Security's own user representation), which the provider then compares against the submitted
            credentials via a <code>PasswordEncoder</code>.
          </p>
        }
        interview={
          <p>
            The default <code>DaoAuthenticationProvider</code> is what actually calls{" "}
            <code>UserDetailsService</code> and performs the password comparison — it's wired in automatically once
            you expose both a <code>UserDetailsService</code> and a <code>PasswordEncoder</code> as beans, without
            needing to configure the provider explicitly yourself. This is another instance of the auto-configuration
            "fill the gaps" pattern from the Fundamentals module, just applied within Spring Security's own
            configuration surface.
          </p>
        }
      />

      <h2>Never comparing passwords directly</h2>
      <p>
        Passwords are never stored — or compared — as plain text. A <code>PasswordEncoder</code> hashes a password
        one-way at registration time, and re-hashes an incoming login attempt the same way to compare hashes, never
        raw values.
      </p>
      <CodeBlock filename="PasswordConfig.java + RegistrationService.java" code={passwordEncoderBean} />

      <Callout variant="warning" title="Never compare passwords with equals()">
        A one-way hash can't be reversed back into the original password even if the database is compromised —
        that's the entire point. Storing or comparing plain text passwords defeats that guarantee completely, no
        matter how well everything else is secured.
      </Callout>

      <h2>What happens during a login attempt</h2>
      <StepFlowDiagram title="From submitted credentials to an authenticated request" steps={loginSteps} autoPlayMs={1700} />

      <h2>Common mistakes</h2>
      <CommonMistake
        title="storing or comparing plain-text passwords"
        wrong={`if (user.getPassword().equals(rawPassword)) { ... }\n// plain text stored, plain text compared`}
        right={`if (passwordEncoder.matches(rawPassword, user.getHashedPassword())) { ... }`}
        explanation={
          <p>
            <code>BCryptPasswordEncoder</code> includes a random salt per password and is deliberately slow —
            both properties that make brute-forcing stolen hashes far harder than comparing plain values ever could
            be, even before considering that plain text storage is a direct data breach the moment the database is
            exposed.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="What does UserDetailsService.loadUserByUsername actually return?"
        options={[
          { id: "a", text: "A boolean — whether the user exists" },
          { id: "b", text: "The raw password, for comparison elsewhere" },
          { id: "c", text: "A UserDetails object — Spring Security's own representation of the user" },
          { id: "d", text: "An HTTP response" },
        ]}
        correctId="c"
        explanation="It returns a UserDetails object, decoupled from your own entity type, which Spring Security's authentication machinery then uses to verify credentials and build the Authentication object."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Wire up a new user store"
        hint={<p>Implement UserDetailsService, inject your repository, and build a UserDetails from whatever the repository returns — same shape as AppUserDetailsService above.</p>}
      >
        You have a <code>Customer</code> entity with a <code>username</code> and a <code>passwordHash</code> field,
        and a <code>CustomerRepository</code>. Sketch the <code>UserDetailsService</code> implementation that would
        plug it into Spring Security.
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why does BCrypt use a random salt, and what problem does that specifically solve?"
        answer={
          <p>
            Without a salt, two users with the identical password would produce the identical hash — which lets an
            attacker with a precomputed table of hash-to-password mappings (a rainbow table) crack every matching
            password in a stolen database at once, and instantly reveals which users share a password. A random salt,
            unique per password and stored alongside the hash, means the same password produces a different hash for
            every user, defeating precomputed tables entirely and forcing an attacker to brute-force each hash
            individually. BCrypt generates and stores this salt automatically as part of the hash string itself, so
            there's no separate salt column to manage.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "UserDetailsService.loadUserByUsername is the one method connecting Spring Security to your actual user store.",
          "It returns a UserDetails object, decoupled from your own entity — the translator between storage and Spring Security.",
          "PasswordEncoder (BCryptPasswordEncoder, in practice) hashes passwords one-way — never store or compare plain text.",
          "DaoAuthenticationProvider wires UserDetailsService and PasswordEncoder together automatically once both are beans.",
          "A random per-password salt (built into BCrypt) defeats precomputed rainbow-table attacks.",
        ]}
      />
    </>
  )
}
