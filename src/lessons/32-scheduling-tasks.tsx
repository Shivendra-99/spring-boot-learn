import { AnalogyCard } from "@/components/lesson/analogy-card"
import { Callout } from "@/components/lesson/callout"
import { Challenge } from "@/components/lesson/challenge"
import { CodeBlock } from "@/components/lesson/code-block"
import { CommonMistake } from "@/components/lesson/common-mistake"
import { DifficultyLevels } from "@/components/lesson/difficulty-levels"
import { InterviewQuestion } from "@/components/lesson/interview-question"
import { KeyTakeaways } from "@/components/lesson/key-takeaways"
import { Quiz } from "@/components/lesson/quiz"

const scheduledExamples = `@Configuration
@EnableScheduling
public class SchedulingConfig {}

@Component
public class CleanupJob {

    @Scheduled(fixedRate = 60_000)          // every 60s, measured start-to-start
    public void refreshCache() { ... }

    @Scheduled(fixedDelay = 60_000)         // 60s after the PREVIOUS run finished
    public void syncInventory() { ... }

    @Scheduled(cron = "0 0 2 * * *")        // every day at 2:00 AM
    public void purgeExpiredSessions() { ... }
}`

const schedulerPool = `@Configuration
public class SchedulerConfig implements SchedulingConfigurer {

    @Override
    public void configureTasks(ScheduledTaskRegistrar registrar) {
        ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(5); // default is a single thread for ALL @Scheduled methods
        scheduler.initialize();
        registrar.setTaskScheduler(scheduler);
    }
}`

export default function SchedulingTasksLesson() {
  return (
    <>
      <p>
        Some work isn't triggered by a request at all — a nightly cleanup, a periodic sync with a partner API, an
        hourly report. <code>@Scheduled</code> runs code on a timer, entirely independent of any incoming HTTP
        traffic.
      </p>

      <h2>Three ways to schedule a method</h2>
      <CodeBlock filename="CleanupJob.java" code={scheduledExamples} />

      <AnalogyCard title="fixedRate is a train leaving every 10 minutes; fixedDelay is a train that leaves 10 minutes after the last one arrives.">
        A train on a <code>fixedRate</code> schedule departs every 10 minutes exactly, regardless of how long the
        previous trip took — if a trip runs long, the next one can genuinely overlap with it.{" "}
        <code>fixedDelay</code> waits for the previous trip to fully finish, then counts 10 minutes from{" "}
        <em>that</em> — it can never overlap with itself, but its actual schedule drifts if any run takes longer than
        usual.
      </AnalogyCard>

      <DifficultyLevels
        simple={<p>@Scheduled runs a method automatically on a timer — every few minutes, every night, or on a specific schedule you define with cron syntax.</p>}
        developer={
          <p>
            <code>fixedRate</code> measures the interval between successive start times.{" "}
            <code>fixedDelay</code> measures the interval from one run's completion to the next run's start. Both
            take milliseconds; <code>cron</code> takes a six-field cron expression (seconds included, unlike the
            traditional five-field Unix cron) for schedules that don't fit a simple fixed interval.
          </p>
        }
        interview={
          <p>
            By default, every <code>@Scheduled</code> method in the entire application shares a single thread — a
            long-running job doesn't just risk overlapping with itself, it can delay every <em>other</em> scheduled
            method in the app from firing on time at all. Configuring a{" "}
            <code>ThreadPoolTaskScheduler</code> with a real pool size, as shown below, is necessary the moment an
            app has more than one or two lightweight scheduled jobs.
          </p>
        }
      />

      <h2>The default scheduler is a single thread for everything</h2>
      <CodeBlock filename="SchedulerConfig.java" code={schedulerPool} />

      <Callout variant="warning">
        This is easy to miss until it actually causes a problem: with the unconfigured default, a slow{" "}
        <code>purgeExpiredSessions</code> job running at 2 AM can silently delay <code>refreshCache</code> from
        firing at all until the purge finishes — even though the two jobs look completely unrelated in the code.
      </Callout>

      <h2>Running on more than one instance</h2>
      <p>
        A scheduled job runs independently on <em>every</em> instance of your app. With a single instance, that's
        fine. Scale to three instances behind a load balancer, and <code>purgeExpiredSessions</code> now runs three
        times at 2 AM — usually not what you want, and sometimes actively harmful for a job that isn't safe to run
        concurrently with itself. A distributed lock (a library like ShedLock is a common, minimal choice) ensures
        only one instance actually executes a given scheduled job at a time, even when every instance attempts it.
      </p>

      <h2>Common mistakes</h2>
      <CommonMistake
        title="using fixedRate for a job that can occasionally run long"
        wrong={`@Scheduled(fixedRate = 5000)\npublic void syncPartnerOrders() {\n    // usually takes 2s, but sometimes 8s under load\n    // → next run starts WHILE this one is still going\n}`}
        right={`@Scheduled(fixedDelay = 5000)\npublic void syncPartnerOrders() {\n    // next run waits until this one is fully done, always\n}`}
        explanation={
          <p>
            <code>fixedRate</code> doesn't wait for the previous invocation to finish — if a run occasionally takes
            longer than the interval, two overlapping executions can end up racing against the same data. Unless
            overlapping runs are genuinely safe (they usually aren't), <code>fixedDelay</code> is the safer default.
          </p>
        }
      />

      <h2>Quick quiz</h2>
      <Quiz
        question="A job usually takes 2 seconds and is scheduled with fixedRate = 5000. One run unexpectedly takes 8 seconds. What happens?"
        options={[
          { id: "a", text: "The next run is automatically skipped" },
          { id: "b", text: "The next run starts while the slow run is still executing, because fixedRate doesn't wait" },
          { id: "c", text: "The application throws an exception" },
          { id: "d", text: "fixedRate automatically becomes fixedDelay in this case" },
        ]}
        correctId="b"
        explanation="fixedRate measures strictly from start to start, with no awareness of whether the previous run has finished. A slow run and the next scheduled run can genuinely overlap."
      />

      <h2>Mini challenge</h2>
      <Challenge
        title="Diagnose a job that stops firing"
        hint={<p>Check whether another slow scheduled job is hogging the single default scheduler thread — configure a real thread pool if so.</p>}
      >
        Your app has five <code>@Scheduled</code> methods, no custom <code>TaskScheduler</code> configured. One of
        them — a report export — occasionally takes several minutes. You notice the other four sometimes fire late
        or not at all during that window. What's the likely cause?
      </Challenge>

      <h2>Interview question</h2>
      <InterviewQuestion
        question="Why does running the same @Scheduled job across multiple instances need special handling?"
        answer={
          <p>
            <code>@Scheduled</code> has no built-in awareness of other instances of the same application — each
            instance's scheduler operates entirely independently, with no coordination between them. Scale to three
            instances and a nightly job configured identically on all three will genuinely execute three times,
            simultaneously, unless something external coordinates them. For a job that's naturally idempotent (safe
            to run redundantly, like recomputing a cache that would end up the same either way) this might be
            harmless. For anything that isn't — sending a notification, charging a payment, a batch job assuming
            exclusive access to a resource — a distributed lock is necessary specifically because Spring's own
            scheduling mechanism provides no cross-instance coordination on its own.
          </p>
        }
      />

      <KeyTakeaways
        items={[
          "@Scheduled runs a method on a timer, entirely independent of incoming HTTP requests.",
          "fixedRate measures start-to-start; fixedDelay waits for the previous run to finish first.",
          "cron expressions handle schedules a fixed interval can't express, like \"every day at 2 AM.\"",
          "By default, every @Scheduled method in the app shares one single thread — configure a real pool for more than a couple of jobs.",
          "Running the same schedule across multiple app instances needs a distributed lock to avoid duplicate execution.",
        ]}
      />
    </>
  )
}
