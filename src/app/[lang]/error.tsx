'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Container, Section } from '@/components/design-system';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Section tone="subtle" spacing="lg" className="flex-1 flex items-center">
      <Container size="narrow" className="flex justify-center">
        <Card className="w-full max-w-md text-center">
          <CardContent className="p-8 sm:p-10 space-y-5">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-destructive-soft text-destructive-soft-foreground">
              <AlertTriangle className="size-8" aria-hidden="true" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-foreground">
              Something went wrong
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We apologize for the inconvenience. An unexpected error has
              occurred. Please try again.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button onClick={() => reset()} size="lg" className="flex-1">
                Try Again
              </Button>
              <Button variant="outline" size="lg" asChild className="flex-1">
                <Link href="/">Return Home</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </Container>
    </Section>
  );
}
