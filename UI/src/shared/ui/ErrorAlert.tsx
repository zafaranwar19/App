import { AlertTriangle, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import styles from "./ErrorAlert.module.css";

export interface ErrorAlertProps {
  title?: string;
  message: string;
  requestId?: string | undefined;
  tone?: "danger" | "warning" | "info";
  action?: ReactNode;
  className?: string;
}

export function ErrorAlert({
  title,
  message,
  requestId,
  tone = "danger",
  action,
  className,
}: ErrorAlertProps) {
  const Icon = tone === "danger" ? XCircle : tone === "warning" ? AlertTriangle : Info;
  return (
    <div
      role={tone === "info" ? "status" : "alert"}
      className={cn(styles.alert, tone === "warning" && styles.warning, tone === "info" && styles.info, className)}
    >
      <div className={styles.content}>
        <Icon size={18} aria-hidden="true" style={{ marginTop: 2, flexShrink: 0 }} />
        <div className={styles.text}>
          {title && <span className={styles.title}>{title}</span>}
          <span className={styles.message}>{message}</span>
          {requestId && <span className={styles.requestId}>Reference ID: {requestId}</span>}
        </div>
      </div>
      {action && <div className={styles.actions}>{action}</div>}
    </div>
  );
}
