import { TextField } from '../../components/ui/TextField';
import { api } from '../../lib/apiClient';
import type { Service } from '../../types/service';
import { formatMoney, humanize } from '../../utils/format';
import { AdminDialog } from './AdminControls';

const categories = ['nursing', 'elderly_care', 'physiotherapy', 'maternal_newborn', 'chronic_care', 'lab_sampling', 'palliative', 'other'];
const professions = ['nurse', 'caregiver', 'physiotherapist', 'doctor', 'midwife', 'lab_technician', 'other'];
const field = 'mt-1.5 block w-full rounded-xl border border-line bg-paper p-3 font-normal';

export function ServiceForm({ service, close, saved }: {
  service?: Service; close: () => void; saved: () => void;
}) {
  const price = service?.basePrice;
  return (
    <AdminDialog title={service ? 'Edit service' : 'New service'} close={close}
      action={service ? 'Save changes' : 'Create service'} submit={async (data) => {
        const [whole, fraction = ''] = String(data.get('price')).split('.');
        const imageUrl = String(data.get('imageUrl')).trim();
        const body = {
          name: data.get('name'), category: data.get('category'), description: data.get('description'),
          defaultDurationMinutes: Number(data.get('duration')), pricingModel: data.get('pricing'),
          basePrice: { amount: Number(whole + fraction.padEnd(2, '0')), currency: 'ETB' },
          requiresPrescription: data.has('prescription'), allowedProfessions: data.getAll('profession'),
          imageUrl: imageUrl || (service ? null : undefined),
        };
        if (service) await api.patch('/admin/services/' + service._id, body);
        else await api.post('/services', { ...body, isActive: data.has('active') });
        saved();
      }}>
      <TextField required name="name" label="Service name" maxLength={120} defaultValue={service?.name} />
      <label className="block text-sm font-semibold">Category
        <select required name="category" className={field} defaultValue={service?.category ?? ''}>
          <option value="" disabled>Choose a category</option>
          {categories.map((key) => <option key={key} value={key}>{humanize(key)}</option>)}
        </select>
      </label>
      <label className="block text-sm font-semibold">Description
        <textarea required name="description" maxLength={2000} rows={3} defaultValue={service?.description} className={field} />
      </label>
      {price && price.currency !== 'ETB' && <p className="rounded-xl bg-gold-tint p-3 text-sm">
        Current rate {formatMoney(price.amount, price.currency)}. Enter a replacement ETB rate to save.
      </p>}
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField required name="price" label="Price (ETB)" inputMode="decimal" pattern="[0-9]{1,12}([.][0-9]{1,2})?"
          title="Enter a non-negative price with up to two decimal places" placeholder="500.00"
          defaultValue={price?.currency === 'ETB' ? (price.amount / 100).toFixed(2) : ''} />
        <label className="text-sm font-semibold">Billing
          <select name="pricing" className={field} defaultValue={service?.pricingModel}>
            <option value="fixed">Per visit</option><option value="hourly">Per hour</option>
          </select>
        </label>
        <TextField required label="Duration (min)" type="number" name="duration" min={15} max={1440}
          defaultValue={service?.defaultDurationMinutes ?? 60} />
      </div>
      <TextField label="Image URL (optional)" type="url" name="imageUrl" maxLength={2048} defaultValue={service?.imageUrl} />
      <fieldset className="grid gap-2 text-sm sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Allowed professions (leave blank for all)</legend>
        {professions.map((p) => <label key={p}>
          <input type="checkbox" name="profession" value={p} defaultChecked={service?.allowedProfessions.some((item) => item === p)} /> {humanize(p)}
        </label>)}
      </fieldset>
      <label className="block"><input type="checkbox" name="prescription" defaultChecked={service?.requiresPrescription} /> Prescription required</label>
      {!service && <label className="block"><input type="checkbox" name="active" defaultChecked /> Publish immediately</label>}
    </AdminDialog>
  );
}
