import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-sm text-center">
        <p className="font-mono text-[13px] text-ink-3">404</p>
        <h1 className="mt-3 font-serif text-[40px] leading-none">Nothing here</h1>
        <p className="mt-3 text-sm text-ink-2">
          The page may have moved, or you may not have access to it.
        </p>
        <ButtonLink href="/" variant="secondary" className="mt-6">
          Go home
        </ButtonLink>
      </div>
    </main>
  );
}
