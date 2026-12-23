import { zodResolver } from "@hookform/resolvers/zod";
import {
  BarChart3,
  Eye,
  EyeOff,
  Layers,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { env } from "../../../app/config/env";
import { getUserErrorMessage, isApiError } from "../../../infrastructure/api/api-error";
import { getSafeRedirectPath } from "../../../shared/lib/safe-redirect";
import { Button, ErrorAlert, Input } from "../../../shared/ui";
import { forgotPasswordRequest } from "../api/auth-api";
import { useAuth } from "../context/AuthProvider";
import { loginFormSchema, type LoginCredentials } from "../schemas/auth-schemas";
import styles from "./LoginPage.module.css";

export function LoginPage() {
  const { status, login, sessionExpiredNotice, clearSessionExpiredNotice } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = getSafeRedirectPath(searchParams.get("returnTo"), "/discoveries");

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<{ message: string; requestId?: string | undefined } | null>(
    null,
  );
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginCredentials>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  if (status === "authenticated") {
    return <Navigate to={returnTo} replace />;
  }

  const onSubmit = async (values: LoginCredentials): Promise<void> => {
    setAuthError(null);
    setForgotMessage(null);
    clearSessionExpiredNotice();

    try {
      await login(values);
      navigate(returnTo, { replace: true });
    } catch (error) {
      setAuthError({
        message: getUserErrorMessage(error, "Sign-in failed. Please verify your credentials."),
        requestId: isApiError(error) ? error.requestId : undefined,
      });
    }
  };

  const handleForgotPassword = async (): Promise<void> => {
    const username = getValues("username").trim();
    if (!username) {
      setAuthError({ message: "Enter your username before requesting a password reset." });
      return;
    }
    setAuthError(null);
    try {
      await forgotPasswordRequest(username);
      setForgotMessage("If the account exists, reset instructions have been sent.");
    } catch (error) {
      setAuthError({ message: getUserErrorMessage(error) });
    }
  };

  return (
    <div className={styles.page}>
      <aside className={styles.brandPanel} aria-label="Platform overview">
        <div className={styles.brandMark}>
          <span className={styles.brandIcon} aria-hidden="true">
            <BarChart3 size={22} />
          </span>
          <span>Dairy Pulse Intelligence</span>
        </div>

        <div>
          <h1 className={styles.heroTitle}>Market Discovery for Modern Dairy Retail</h1>
          <p className={styles.heroSubtitle}>
            Configure targeted category searches, run asynchronous market-sensing jobs, and act on
            validated trends, signals, root causes, stock actions, and assortment plans.
          </p>

          <ul className={styles.capabilities}>
            <li>
              <TrendingUp size={18} aria-hidden="true" />
              <span>Category, sub-category, brand, and store-network trends</span>
            </li>
            <li>
              <Layers size={18} aria-hidden="true" />
              <span>Automated stock risk alerts and SKU assortment plans</span>
            </li>
            <li>
              <ShieldCheck size={18} aria-hidden="true" />
              <span>Server-managed session security and audit-ready workflows</span>
            </li>
          </ul>
        </div>

        <p className={styles.securityNote}>
          <ShieldCheck size={14} aria-hidden="true" />
          <span>Protected by enterprise session authentication. Authorized users only.</span>
        </p>
      </aside>

      <main className={styles.formPanel}>
        <div className={styles.formCard}>
          <div className={styles.formHeader}>
            <h2 className={styles.formTitle}>Sign in</h2>
            <p className={styles.formSubtitle}>Access the {env.appName}</p>
          </div>

          {sessionExpiredNotice && !authError && (
            <ErrorAlert
              tone="warning"
              title="Session expired"
              message="Your session timed out for security. Please sign in again to continue."
            />
          )}

          {authError && (
            <ErrorAlert
              title="Unable to sign in"
              message={authError.message}
              requestId={authError.requestId}
            />
          )}

          {forgotMessage && (
            <ErrorAlert tone="info" title="Password reset requested" message={forgotMessage} />
          )}

          <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
            <Input
              label="Username"
              autoComplete="username"
              autoFocus
              required
              placeholder="e.g. dairy.analyst"
              error={errors.username?.message}
              {...register("username")}
            />

            <div className={styles.passwordWrapper}>
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                placeholder="Enter your password"
                error={errors.password?.message}
                style={{ paddingRight: 44 }}
                {...register("password")}
              />
              <button
                type="button"
                className={styles.toggleVisibility}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>

            {env.enableForgotPassword && (
              <div className={styles.forgotRow}>
                <button type="button" className={styles.forgotBtn} onClick={handleForgotPassword}>
                  Forgot password?
                </button>
              </div>
            )}

            <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>
              {isSubmitting ? "Signing in…" : "Login"}
            </Button>
          </form>

          {env.enableMockApi && (
            <div className={styles.devHint}>
              <strong>Mock API Mode Active (Local Dev Only):</strong> Connect your backend by
              setting <code>VITE_ENABLE_MOCK_API=false</code> in environment configuration.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
