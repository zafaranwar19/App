import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";
import styles from "./Card.module.css";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  padding?: "none" | "compact" | "default";
}

export function Card({ padding = "none", className, children, ...rest }: CardProps) {
  return (
    <section
      className={cn(
        styles.card,
        padding === "default" && styles.padded,
        padding === "compact" && styles.compact,
        className,
      )}
      {...rest}
    >
      {children}
    </section>
  );
}

export interface CardHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}

export function CardHeader({ title, subtitle, action }: CardHeaderProps) {
  return (
    <div className={styles.header}>
      <div className={styles.titleGroup}>
        <h2 className={styles.title}>{title}</h2>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardBody({
  compact = false,
  className,
  children,
}: {
  compact?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn(compact ? styles.bodyCompact : styles.body, className)}>{children}</div>;
}
