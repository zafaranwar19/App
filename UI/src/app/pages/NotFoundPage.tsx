import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router";
import { Card, EmptyState } from "../../shared/ui";

export function NotFoundPage() {
  return (
    <div style={{ maxWidth: 640, margin: "4rem auto", padding: "0 1rem" }}>
      <Card padding="default">
        <EmptyState
          icon={<Compass size={26} />}
          title="Page not found"
          description="The page you requested does not exist or may have moved."
          action={
            <Link
              to="/discoveries"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                fontWeight: 600,
              }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Return to Discoveries</span>
            </Link>
          }
        />
      </Card>
    </div>
  );
}
