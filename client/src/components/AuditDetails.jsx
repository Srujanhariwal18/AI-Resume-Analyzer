export default function AuditDetails({ result }) {
  return (
    <section className="rounded-xl bg-slate-50 p-5 space-y-3 text-xs text-slate-700">
      <h3 className="font-bold text-sm">How your score was calculated</h3>
      {result.breakdown.map((p) => (
        <div className="flex justify-between gap-2" key={p.label}>
          <span>{p.label}</span>
          <strong>
            {p.points} / {p.max}
          </strong>
        </div>
      ))}
      <p>
        CareerLens checks extracted text only. Keyword coverage is the
        percentage of distinct job terms found in your resume. It does not
        predict hiring decisions.
      </p>
      <p>
        Detected fields:{" "}
        {Object.keys(result.detected)
          .filter((k) => result.detected[k])
          .join(", ") || "None"}
      </p>
      {result.missing.length > 0 && (
        <details>
          <summary>First role terms absent from your text</summary>
          <p className="break-words">{result.missing.join(", ")}</p>
        </details>
      )}
      <p>
        Verify all suggestions and replace placeholders only with facts you can
        support.
      </p>
      {result.cached && <p>Reused your saved report for identical inputs.</p>}
    </section>
  );
}
