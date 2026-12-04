// BranchSelect — shared UI only (used by the Slice 5 dashboard pages).
// Pure presentational select: branches come from the parent (api.branches
// via useQuery on the page); this component never fetches.
import type { Branch } from '@/lib/api';

export function BranchSelect({ branches, value, onChange, label, allLabel }: {
  branches: Branch[];
  value: string;
  onChange: (branchId: string) => void;
  label: string;
  allLabel: string;
}) {
  return (
    <label className="text-sm">{label}
      <select
        className="ml-2 rounded border border-border bg-background p-2"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
      >
        <option value="">{allLabel}</option>
        {branches.map((b) => (
          <option key={b.id} value={b.id}>{b.name} — {b.city}</option>
        ))}
      </select>
    </label>
  );
}
