import { Component, type ErrorInfo, type ReactNode } from "react";
import { logger } from "../../infrastructure/telemetry/logger";
import { Button } from "./Button";
import { Card } from "./Card";
import { ErrorAlert } from "./ErrorAlert";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    logger.error("Unhandled UI rendering error", {
      name: error.name,
      componentStack: info.componentStack?.slice(0, 500),
    });
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "2rem", maxWidth: 640, margin: "2rem auto" }}>
          <Card padding="default">
            <ErrorAlert
              title={this.props.fallbackTitle ?? "Unexpected interface error"}
              message="An unexpected error occurred while displaying this section. You can retry or return to the discoveries list."
              action={
                <Button variant="secondary" size="sm" onClick={this.handleReset}>
                  Try again
                </Button>
              }
            />
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
