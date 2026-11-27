import { Skeleton } from '@/components/ui/skeleton';
import { Container, Section } from '@/components/design-system';

export default function Loading() {
  return (
    <div className="flex flex-col flex-1">
      <div className="bg-primary/90 py-14 md:py-20">
        <Container className="space-y-4">
          <Skeleton className="h-6 w-28 rounded-full bg-white/15" />
          <Skeleton className="h-11 w-72 max-w-full bg-white/20" />
          <Skeleton className="h-5 w-96 max-w-full bg-white/15" />
        </Container>
      </div>

      <Section tone="subtle" spacing="md" className="flex-1">
        <Container>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col rounded-2xl border border-border bg-card overflow-hidden"
              >
                <Skeleton className="aspect-[16/10] w-full rounded-none" />
                <div className="p-5 space-y-3">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-10 w-full mt-2" />
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>
    </div>
  );
}
