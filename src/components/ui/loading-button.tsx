import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";
import { clientI18n } from "@/i18n/client";
import { Button } from "./button";

type LoadingButtonProps = ComponentProps<typeof Button> & {
  loading: boolean;
  loadingText?: string;
};

/** Button mit Ladezustand (Spinner + Text, deaktiviert; Standard: „Laden...“) */
export function LoadingButton({
  loading,
  loadingText,
  disabled,
  children,
  ...props
}: LoadingButtonProps) {
  return (
    <Button disabled={loading || disabled} {...props}>
      {loading ? (
        <>
          <Loader2 className="size-4 animate-spin" />
          {loadingText ?? clientI18n().t.ui.loading}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
