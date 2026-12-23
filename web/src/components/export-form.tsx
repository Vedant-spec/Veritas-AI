export function ExportForm({ id }: { id: string }) {
  return (
    <form method="GET" action={`/api/analyses/${id}/report`} className="card max-w-lg space-y-3">
      <fieldset className="space-y-2">
        <legend className="eyebrow mb-2">Report sections</legend>
        {[["summary", "Summary and score"], ["findings", "Findings"], ["checks", "File checks"], ["review", "Human review outcome"]].map(([v, l]) => (
          <label key={v} className="flex items-center gap-3 text-sm"><input type="checkbox" name="sections" value={v} defaultChecked className="size-4 accent-emerald" />{l}</label>
        ))}
      </fieldset>
      <p className="text-xs text-muted">Limitations and the disclaimer are always included. The PDF contains case details, so share it carefully.</p>
      <button className="btn-primary w-full">Download PDF</button>
    </form>
  );
}
