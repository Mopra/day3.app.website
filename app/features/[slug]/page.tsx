import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowRight, ArrowLeft, BookOpen, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/marketing/container";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Reveal } from "@/components/marketing/reveal";
import { RelatedLinks } from "@/components/marketing/related-links";
import { JsonLd, breadcrumbSchema, faqSchema } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { featurePages, getFeaturePage } from "@/lib/features-content";

type PageProps = {
  params: Promise<{ slug: string }>;
};

/** Pre-render every feature page at build time (link-out cards have no page). */
export function generateStaticParams() {
  return featurePages
    .filter((page) => !page.href)
    .map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const feature = getFeaturePage(slug);
  if (!feature || feature.href || !feature.metaTitle || !feature.metaDescription)
    return {};

  return buildMetadata({
    title: feature.metaTitle,
    description: feature.metaDescription,
    path: `/features/${feature.slug}`,
    ogEyebrow: feature.eyebrow,
    ogTitle: feature.title,
    keywords: feature.keywords,
  });
}

export default async function FeatureDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const feature = getFeaturePage(slug);
  if (!feature) notFound();
  // Link-out features (e.g. deliverability) live on their own page.
  if (feature.href) permanentRedirect(feature.href);
  if (!feature.points || !feature.faqs) notFound();

  const Icon = feature.icon;

  return (
    <>
      <JsonLd data={breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Features", path: "/features" },
        { name: feature.navLabel, path: `/features/${feature.slug}` },
      ])} />
      <JsonLd data={faqSchema(feature.faqs)} />

      <SiteHeader />

      <main id="main">
        <section className="border-b border-border bg-oat/30">
          <Container className="py-16 sm:py-20">
            <Link
              href="/features"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
              All features
            </Link>
            <div className="mt-6 max-w-3xl">
              <div className="flex size-12 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--caramel)_14%,transparent)]">
                <Icon className="size-6 text-caramel" />
              </div>
              <p className="mt-6 text-sm font-medium uppercase tracking-wider text-caramel">
                {feature.eyebrow}
              </p>
              <h1 className="mt-2 font-display text-4xl leading-tight text-foreground sm:text-5xl">
                {feature.title}
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
                {feature.summary}
              </p>
              {/*
                Straight to the reference, above the fold. A developer who opened
                this page already believes the feature exists; what they want is
                the endpoint.
              */}
              {feature.docsCta ? (
                <Button
                  variant="outline"
                  className="mt-7"
                  render={<a href={feature.docsCta.href} />}
                >
                  <BookOpen className="size-4" />
                  {feature.docsCta.label}
                </Button>
              ) : null}
              {feature.listedOn?.length ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  The MCP server is listed on{" "}
                  {feature.listedOn.map((l, i) => (
                    <span key={l.href}>
                      {i > 0 ? " and " : null}
                      <a href={l.href} className="underline underline-offset-4 hover:text-foreground">
                        {l.label}
                      </a>
                    </span>
                  ))}
                  .
                </p>
              ) : null}
            </div>
          </Container>
        </section>

        <section className="border-b border-border">
          <Container className="py-16 sm:py-20">
            <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
              {feature.points.map((point, i) => (
                <Reveal key={point.title} delay={i * 70}>
                  <div className="flex h-full flex-col bg-card p-7">
                    <Check className="size-5 text-caramel" />
                    <h2 className="mt-4 font-medium text-foreground">
                      {point.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {point.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </Container>
        </section>

        {/*
          The prose half. The grid above answers "does it do the thing"; this
          answers "how does it behave", which is what a careful reader is here
          for and what an answer engine can actually quote.
        */}
        {feature.deepDive ? (
          <section className="border-b border-border bg-oat/30">
            <Container className="py-16 sm:py-20">
              <div className="mx-auto max-w-3xl">
                <h2 className="font-display text-3xl text-foreground sm:text-4xl">
                  {feature.deepDive.heading}
                </h2>
                <div className="mt-6 space-y-5">
                  {feature.deepDive.paragraphs.map((paragraph) => (
                    <p
                      key={paragraph}
                      className="text-lg leading-relaxed text-muted-foreground"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>
            </Container>
          </section>
        ) : null}

        {/* FAQ */}
        <section className="border-b border-border">
          <Container className="py-16 sm:py-20">
            <div className="mx-auto max-w-3xl">
              <h2 className="font-display text-3xl text-foreground sm:text-4xl">
                Questions
              </h2>
              <dl className="mt-10 divide-y divide-border border-t border-border">
                {feature.faqs.map((faq) => (
                  <div
                    key={faq.q}
                    className="grid gap-2 py-6 sm:grid-cols-[1fr_1.4fr] sm:gap-8"
                  >
                    <dt className="font-medium text-foreground">{faq.q}</dt>
                    <dd className="text-muted-foreground">{faq.a}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Container>
        </section>

        <RelatedLinks
          refs={feature.related ?? []}
          path={`/features/${feature.slug}`}
          heading="Related"
          className="border-b border-border bg-oat/30"
        />

        <section>
          <Container className="py-16 text-center sm:py-20">
            <h2 className="font-display text-3xl text-foreground sm:text-4xl">
              Ready when you are.
            </h2>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                size="lg"
                className="w-full sm:w-auto"
                render={<a href={siteConfig.signupUrl} />}
              >
                Get started
                <ArrowRight className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
                render={<Link href="/pricing" />}
              >
                See pricing
              </Button>
              {feature.docsCta ? (
                <Button
                  variant="ghost"
                  size="lg"
                  className="w-full sm:w-auto"
                  render={<a href={feature.docsCta.href} />}
                >
                  {feature.docsCta.label}
                </Button>
              ) : null}
            </div>
          </Container>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
