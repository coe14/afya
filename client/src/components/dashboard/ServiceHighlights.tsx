import { Card } from '../../components/ui/Card';
import { ErrorCard, LoadingCard } from '../../components/ui/CardState';
import { useApiQuery } from '../../hooks/useApiQuery';
import type { Service } from '../../types/service';
import { ServiceCard } from './ServiceCard';

/** The first few services of the public catalog (GET /services). Renders one card per service. */
export function ServiceHighlights({ count }: { count: number }) {
  const { state, reload } = useApiQuery<{ services: Service[] }>('/services', { limit: count });

  if (state.status === 'loading') return <LoadingCard label="Loading services" />;
  if (state.status === 'error') return <ErrorCard error={state.error} title="Could not load services" onRetry={reload} />;

  if (state.data.services.length === 0) {
    return (
      <Card>
        <p className="text-[15px] text-muted">No services are available yet.</p>
      </Card>
    );
  }

  return (
    <>
      {state.data.services.map((service) => (
        <ServiceCard key={service._id} service={service} />
      ))}
    </>
  );
}
