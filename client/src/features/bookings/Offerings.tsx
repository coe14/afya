import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { api } from '../../lib/apiClient';
import { loadCatalog } from '../../lib/loadCatalog';
import type { ProviderProfile } from '../../types/provider';
import type { Service } from '../../types/service';
import { Editor } from '../profile/ProfileForm';

export function Offerings({ profile, onSaved }: { profile: ProviderProfile; onSaved: (ids: string[]) => void }) {
  const selected = new Set(profile.services?.filter(o => o.isActive).map(o => o.service?._id));
  const [items, setItems] = useState<Service[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    loadCatalog(controller.signal).then(setItems).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [attempt]);
  if (failed) return <Button onClick={() => { setFailed(false); retry(attempt + 1); }}>Retry loading services</Button>;
  if (!items) return <p role="status">Loading services…</p>;
  const eligible = items.filter(s => !s.allowedProfessions.length || s.allowedProfessions.includes(profile.profession));
  if (!eligible.length) return <p>No services available for your profession.</p>;
  return (
    <Editor title="Services offered" save={async data => {
      const serviceIds = data.getAll('service').map(String);
      await api.put('/bookings/offerings', { serviceIds });
      onSaved(serviceIds);
    }}>
      <p className="text-sm text-muted">Choose up to 30 services patients can request. Only eligible ETB offers appear in booking.</p>
      {eligible.map(s => <label key={s._id} className="flex items-center gap-3">
        <input type="checkbox" name="service" value={s._id}
          defaultChecked={selected.has(s._id)} />
        {s.name}
      </label>)}
    </Editor>
  );
}
