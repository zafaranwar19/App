import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileEdit,
  Loader2,
  XCircle,
} from "lucide-react";
import { Badge, type BadgeTone } from "../../../shared/ui";
import type { DiscoveryStatus } from "../schemas/discovery-schemas";

const STATUS_META: Record<
  DiscoveryStatus,
  { label: string; tone: BadgeTone; icon: typeof Clock }
> = {
  DRAFT: { label: "Draft", tone: "neutral", icon: FileEdit },
  QUEUED: { label: "Queued", tone: "info", icon: Clock },
  ACCEPTED: { label: "Accepted", tone: "info", icon: Clock },
  RUNNING: { label: "Running", tone: "info", icon: Loader2 },
  COMPLETED: { label: "Completed", tone: "success", icon: CheckCircle2 },
  FAILED: { label: "Failed", tone: "danger", icon: AlertCircle },
  CANCELLED: { label: "Cancelled", tone: "warning", icon: XCircle },
};

export function DiscoveryStatusBadge({ status }: { status: DiscoveryStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <Badge tone={meta.tone} icon={<Icon size={13} aria-hidden="true" />}>
      {meta.label}
    </Badge>
  );
}
