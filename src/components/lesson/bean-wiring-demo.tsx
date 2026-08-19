import { useState } from "react"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import { FileCode2, ScanSearch, Cable, PackageCheck, RotateCcw } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface PipelineStep {
  id: string
  label: string
  icon: LucideIcon
  render: () => string
}

const PIPELINE: PipelineStep[] = [
  { id: "scan", label: "Component scan", icon: ScanSearch, render: () => "Spring finds @Service class NotificationService" },
  { id: "dep", label: "Look at the constructor", icon: FileCode2, render: () => "Constructor asks for an EmailClient" },
  { id: "wire", label: "Resolve & inject", icon: Cable, render: () => "Container finds the EmailClient bean and passes it in" },
  { id: "ready", label: "Bean registered", icon: PackageCheck, render: () => "NotificationService is now ready, fully wired" },
]

/**
 * A click-driven simulation of what the IoC container does for one bean.
 * There's no live Java to execute in the browser, so this stands in for it —
 * each click steps the pipeline forward exactly the way the real container
 * would, one dependency resolution at a time.
 */
export function BeanWiringDemo() {
  const [step, setStep] = useState(0)
  const [pulse, setPulse] = useState(0)
  const prefersReducedMotion = useReducedMotion()
  const done = step >= PIPELINE.length

  function advance() {
    if (done) return
    setStep((s) => s + 1)
    setPulse((p) => p + 1)
  }

  function reset() {
    setStep(0)
    setPulse((p) => p + 1)
  }

  return (
    <div className="not-prose overflow-hidden rounded-xl border bg-card">
      <div className="border-b bg-muted/40 px-4 py-2.5 text-sm font-medium text-foreground">
        Try it — build one bean, one step at a time
      </div>

      <div className="grid gap-6 p-5 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="flex flex-col items-center gap-3">
          <div className="relative flex h-20 w-36 items-center justify-center overflow-hidden rounded-lg border bg-muted/30 text-center">
            <AnimatePresence mode="wait">
              <motion.span
                key={done ? "ready" : step}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className={cn("absolute px-2 text-sm font-semibold", done ? "text-success" : "text-foreground")}
              >
                {done ? "Bean ready" : step === 0 ? "Not created" : "Wiring…"}
              </motion.span>
            </AnimatePresence>
          </div>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            Step {Math.min(step, PIPELINE.length)} of {PIPELINE.length}
          </p>
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" onClick={advance} disabled={done}>
              {done ? "Done" : "Next step"}
            </Button>
            <Button type="button" variant="ghost" size="icon" className="size-8" onClick={reset} aria-label="Restart">
              <RotateCcw className="size-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {PIPELINE.map((item, i) => {
            const reached = i < step
            const isCurrent = i === step - 1
            return (
              <motion.div
                key={`${item.id}-${pulse}`}
                initial={prefersReducedMotion ? false : { opacity: 0.3, x: -6 }}
                animate={{ opacity: reached ? 1 : 0.35, x: 0 }}
                transition={{ duration: 0.25 }}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm",
                  isCurrent && i === PIPELINE.length - 1
                    ? "border-success/40 bg-success/10"
                    : reached
                      ? "border-border bg-muted/30"
                      : "border-transparent",
                )}
              >
                <item.icon className={cn("size-4 shrink-0", reached ? "text-primary" : "text-muted-foreground")} aria-hidden="true" />
                <span className="text-muted-foreground">
                  <span className="font-medium text-foreground">{item.label}:</span>{" "}
                  {reached ? item.render() : "waiting…"}
                </span>
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
