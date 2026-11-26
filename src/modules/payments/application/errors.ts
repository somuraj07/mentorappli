import { AppError } from "@/core/errors/app-error";

/** The gateway is down, misconfigured or refused. Safe to show; details go to the log. */
export class PaymentGatewayError extends AppError {
  readonly code = "INTERNAL" as const;
  constructor(message = "UPI payments are unavailable right now. Please try again in a minute.", options?: ErrorOptions) {
    super(message, options);
  }
}
