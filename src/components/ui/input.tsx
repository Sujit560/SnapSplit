import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-10 w-full min-w-0 rounded-lg border-[2px] border-ink bg-card px-3 py-2 text-sm font-semibold shadow-neo-sm transition-[color,box-shadow] outline-none",
        "placeholder:text-ink-soft/60 selection:bg-accent",
        "focus-visible:border-ink focus-visible:shadow-neo",
        "disabled:pointer-events-none disabled:opacity-50",
        "file:inline-flex file:border-0 file:bg-transparent file:text-sm file:font-medium",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
