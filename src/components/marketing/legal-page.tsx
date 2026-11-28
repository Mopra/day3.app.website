import * as React from "react";

import { Container } from "@/components/marketing/container";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { RelatedLinks } from "@/components/marketing/related-links";
import { JsonLd, breadcrumbSchema } from "@/components/seo/json-ld";

type LegalSection = {
  heading: string;
  body: React.ReactNode;
};

type LegalPageProps = {
  title: string;
  updated: string;
  intro: React.ReactNode;
  sections: LegalSection[];
  /** Root-relative path, e.g. "/gdpr". When set, emits a breadcrumb for search
   *  and AI answer engines. */
  path?: string;
  /** Link-mesh refs for a "Related reading" block. Needs `path`. */
  related?: readonly string[];
};

function LegalPage({ title, updated, intro, sections, path, related }: LegalPageProps) {
  return (
    <>
      {path ? (
        <JsonLd
          data={breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: title, path },
          ])}
        />
      ) : null}
      <SiteHeader />
      <main id="main">
        <Container className="max-w-3xl py-16 sm:py-20">
          <header className="border-b border-border pb-8">
            <h1 className="font-display text-4xl text-foreground sm:text-5xl">
              {title}
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Last updated {updated}
            </p>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              {intro}
            </p>
          </header>

          <div className="mt-10 space-y-10">
            {sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-xl font-semibold tracking-tight text-foreground">
                  {section.heading}
                </h2>
                <div className="mt-3 space-y-3 leading-relaxed text-muted-foreground">
                  {section.body}
                </div>
              </section>
            ))}
          </div>
        </Container>
        {/*
          Links the mesh holds for this path (internal-links.ts). Renders
          nothing for a legal page the mesh has no additions for.
        */}
        {path ? (
          <RelatedLinks
            refs={related ?? []}
            path={path}
            heading="Related reading"
            className="border-t border-border"
          />
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}

export { LegalPage };
