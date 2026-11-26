import { AppHeader } from "@/components/layout/app-header";
import { Brand } from "@/components/layout/brand";
import { SiteFooter } from "@/components/layout/site-footer";
import { ButtonLink } from "@/components/ui/button";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader
        width="max-w-6xl"
        brand={<Brand />}
        actions={
          <ButtonLink href="/" variant="ghost" size="sm" className="h-9 px-3.5">
            Back to Shaakyia
          </ButtonLink>
        }
      />
      <main id="main" className="flex-1 bg-surface">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
