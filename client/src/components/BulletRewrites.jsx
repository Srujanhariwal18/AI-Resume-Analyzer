export default function BulletRewrites({ improvements = [], bulletImprovements = [], items = [] }) {
  const rewrites =
    improvements.length > 0
      ? improvements
      : bulletImprovements.length > 0
      ? bulletImprovements
      : items;

  if (!rewrites || !Array.isArray(rewrites) || rewrites.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-gray-200">Bullet Improvements</h3>
      <div className="space-y-3">
        {rewrites.map((item, idx) => (
          <div key={idx} className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2">
            <div className="text-sm line-through text-rose-400 font-medium">
              {item.original}
            </div>
            <div className="text-sm text-emerald-400 font-medium">
              {item.suggested}
            </div>
            {item.reason && (
              <div className="text-xs italic text-gray-400">
                {item.reason}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
