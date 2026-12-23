import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import styles from "./Badge.module.css";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

export interface BadgeProps {
  tone?: BadgeTone;
  withDot?: boolean;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = "neutral", withDot = false, icon, children, className }: BadgeProps) {
  return (
    <span className={cn(styles.badge, styles[tone], className)}>
      {withDot && <span className={styles.dot} aria-hidden="true" />}
      {icon}
      <span>{children}</span>
    </span>
  );
}
