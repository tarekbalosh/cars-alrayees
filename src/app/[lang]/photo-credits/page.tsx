import Link from 'next/link';
import { ExternalLink, ShieldCheck, Camera } from 'lucide-react';
import { getDictionary, type Locale } from '@/i18n';
import { getCachedPhotoCreditCars } from '@/lib/cached-catalog';
import {
  CAR_IMAGE_SOURCE_LABELS,
  collectPhotoCredits,
  getAngleLabel,
} from '@/lib/car-images';
import { siteConfig } from '@/config/site';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Container,
  Section,
  PageHero,
  CTASection,
} from '@/components/design-system';

interface PhotoCreditsPageProps {
  params: Promise<{ lang: string }>;
}

export async function generateMetadata({ params }: PhotoCreditsPageProps) {
  const { lang } = await params;
  const dict = await getDictionary(lang as Locale);
  return {
    title: dict.photoCredits.title,
    description: dict.photoCredits.subtitle,
  };
}

export default async function PhotoCreditsPage({
  params,
}: PhotoCreditsPageProps) {
  const { lang } = await params;
  const locale = (lang === 'ar' ? 'ar' : 'en') as Locale;
  const dict = await getDictionary(locale);

  const cars = await getCachedPhotoCreditCars();
  const credits = collectPhotoCredits(cars);

  return (
    <div className="flex flex-col flex-1">
      <PageHero
        compact
        eyebrow={dict.photoCredits.eyebrow}
        title={dict.photoCredits.title}
        description={dict.photoCredits.subtitle}
        imageSrc={siteConfig.images.hero}
        imageAlt={dict.photoCredits.title}
      />

      <Section tone="subtle" spacing="md">
        <Container>
          <div className="space-y-8">
            {/* Licensing policy notice */}
            <Card>
              <CardContent className="p-6 flex flex-col sm:flex-row items-start gap-4">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-heading text-lg font-bold text-foreground">
                    {dict.photoCredits.policyTitle}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {dict.photoCredits.policyBody}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Credited photos table / list */}
            {credits.length > 0 ? (
              <Card>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-sm text-start">
                    <thead className="border-b border-border bg-surface-subtle text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-5 py-3.5 text-start">
                          {dict.photoCredits.colVehicle}
                        </th>
                        <th className="px-5 py-3.5 text-start">
                          {dict.photoCredits.colAuthor}
                        </th>
                        <th className="px-5 py-3.5 text-start">
                          {dict.photoCredits.colLicense}
                        </th>
                        <th className="px-5 py-3.5 text-start">
                          {dict.photoCredits.colSource}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {credits.map((entry) => (
                        <tr
                          key={entry.imageId}
                          className="hover:bg-surface-subtle/60 transition-colors"
                        >
                          <td className="px-5 py-4 font-medium text-foreground">
                            <Link
                              href={`/${locale}/cars/${entry.carSlug}`}
                              className="hover:text-primary hover:underline underline-offset-2"
                            >
                              {entry.carTitle}
                            </Link>
                            <span className="block text-xs text-muted-foreground mt-0.5">
                              {getAngleLabel(entry.angle, locale)}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-foreground/90">
                            {entry.author}
                          </td>
                          <td className="px-5 py-4">
                            <Badge variant="secondary">{entry.license}</Badge>
                          </td>
                          <td className="px-5 py-4">
                            {entry.sourceUrl ? (
                              <a
                                href={entry.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline underline-offset-2"
                              >
                                <span>
                                  {CAR_IMAGE_SOURCE_LABELS[entry.source][locale]}
                                </span>
                                <ExternalLink
                                  className="size-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                              </a>
                            ) : (
                              <span className="text-muted-foreground">
                                {CAR_IMAGE_SOURCE_LABELS[entry.source][locale]}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-14 px-6 text-center flex flex-col items-center gap-3">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-surface-subtle text-muted-foreground">
                    <Camera className="size-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-heading text-lg font-bold text-foreground">
                    {dict.photoCredits.emptyTitle}
                  </h2>
                  <p className="max-w-lg text-sm text-muted-foreground">
                    {dict.photoCredits.emptyBody}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </Container>
      </Section>

      <CTASection lang={locale} dict={dict} />
    </div>
  );
}
