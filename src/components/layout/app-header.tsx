import { cn } from "@/lib/cn";

/**
 * The one header every surface uses: a full-width deep-green "ink bar"
 * (see .ink-bar in globals.css). Brand and section nav on the left, account
 * controls on the right. The current page is marked with an underline.
 */
export function AppHeader({
  brand,
  nav,
  actions,
  width = "max-w-7xl",
  navFrom = "lg",
}: {
  brand: React.ReactNode;
  nav?: React.ReactNode;
  actions?: React.ReactNode;
  width?: string;
  /** Breakpoint where the top nav takes over from the phone tab bar. */
  navFrom?: "md" | "lg";
}) {
  return (
    <header className="ink-bar sticky top-0 z-40">
      <div className={cn("mx-auto flex h-[68px] items-center gap-4 px-4 sm:px-6 xl:gap-6", width)}>
        <div className="flex shrink-0 items-center">{brand}</div>
        {nav ? (
          <div className={cn("hidden min-w-0 flex-1 justify-center", navFrom === "md" ? "md:flex" : "lg:flex")}>{nav}</div>
        ) : null}
        <div className="ml-auto flex shrink-0 items-center gap-1">{actions}</div>
      </div>
    </header>
  );
}

/** Thin vertical rule between groups of header controls. */
export function HeaderDivider() {
  return <span aria-hidden className="mx-2 hidden h-5 w-px bg-line-strong sm:block" />;
}
