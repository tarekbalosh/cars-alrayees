import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Container, Section } from '@/components/design-system';

export default function NotFound() {
  return (
    <Section tone="subtle" spacing="lg" className="flex-1 flex items-center">
      <Container size="narrow" className="flex justify-center">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-8 sm:p-10 space-y-5">
            <p className="font-heading text-6xl font-extrabold text-brand-accent tabular-nums">
              404
            </p>
            <h1 className="font-heading text-2xl font-bold text-foreground">
              Page Not Found / الصفحة غير موجودة
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The page you are looking for could not be found.
            </p>
            <Button asChild size="lg" className="w-full">
              <Link href="/">Back to Home</Link>
            </Button>
          </CardContent>
        </Card>
      </Container>
    </Section>
  );
}
