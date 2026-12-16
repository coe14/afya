import { Card } from '../../components/ui/Card';
import { ErrorCard, LoadingCard } from './CardState';
import { humanize } from '../../utils/format';
import type { useApiQuery } from '../../hooks/useApiQuery';
import type { Service } from '../../types/service';
import { ServiceCard } from './ServiceCard';

/** The first few services of the public catalog (GET /services). Renders one card per service. */
export function ServiceHighlights({ result, query }: {
  result: ReturnType<typeof useApiQuery<{ services: Service[] }>>;
  query: string;
}) {
  const { state, reload } = result;
  if (state.status === 'loading') return <LoadingCard label="Loading services" />;
  if (state.status === 'error') return <ErrorCard error={state.error} title="Could not load services" onRetry={reload} />;

  const matches = state.data.services.filter((service) =>
    [service.name, service.description, humanize(service.category), ...service.allowedProfessions.map(humanize)]
      .join(' ').toLowerCase().includes(query)
  );
  if (!matches.length) {
    return (
      <Card>
        <p className="text-[15px] text-muted">{query ? 'No matching services in this preview.' : 'No services are available yet.'}</p>
      </Card>
    );
  }

  return (
    <>
      {matches.map((service) => (
        <ServiceCard key={service._id} service={service} />
      ))}
    </>
  );
}
