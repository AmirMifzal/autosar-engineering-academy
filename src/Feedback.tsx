import { CircleAlert, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

export function Feedback({
  id,
  warning = false,
  children,
}: {
  id?: string;
  warning?: boolean;
  children: ReactNode;
}) {
  const Icon = warning ? TriangleAlert : CircleAlert;
  return (
    <span
      className={warning ? "feedback warning" : "feedback"}
      id={id}
      role={warning ? "status" : "alert"}
    >
      <Icon aria-hidden="true" />
      <span>
        <strong>{warning ? "Warning" : "Error"}</strong> · {children}
      </span>
    </span>
  );
}

export function validationProps(id: string, invalid: boolean) {
  return {
    "aria-invalid": invalid,
    "aria-describedby": invalid ? id : undefined,
  };
}
