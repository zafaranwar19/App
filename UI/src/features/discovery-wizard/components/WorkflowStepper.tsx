import { Check } from "lucide-react";
import { Fragment } from "react";
import { cn } from "../../../shared/lib/cn";
import styles from "./WorkflowStepper.module.css";

const STEPS = [
  { key: "configure", label: "Configure" },
  { key: "review", label: "Review" },
  { key: "sensing", label: "Market Sensing" },
  { key: "results", label: "Results" },
] as const;

export type WorkflowStepKey = (typeof STEPS)[number]["key"];

export function WorkflowStepper({ current }: { current: WorkflowStepKey }) {
  const currentIndex = STEPS.findIndex((step) => step.key === current);

  return (
    <nav aria-label="Discovery workflow progress">
      <ol className={styles.stepper} style={{ listStyle: "none" }}>
        {STEPS.map((step, index) => {
          const isDone = index < currentIndex;
          const isActive = index === currentIndex;
          return (
            <Fragment key={step.key}>
              <li
                className={cn(styles.step, isActive && styles.stepActive, isDone && styles.stepDone)}
                aria-current={isActive ? "step" : undefined}
              >
                <span
                  className={cn(
                    styles.circle,
                    isActive && styles.circleActive,
                    isDone && styles.circleDone,
                  )}
                >
                  {isDone ? <Check size={14} aria-hidden="true" /> : index + 1}
                </span>
                <span>{step.label}</span>
              </li>
              {index < STEPS.length - 1 && <span className={styles.divider} aria-hidden="true" />}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
