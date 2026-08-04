export default function FeedbackList({ title, items }) {
  if (!items || !Array.isArray(items) || items.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2 bg-gray-900 border border-gray-800 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-gray-200 tracking-wide">{title}</h3>
      <ul className="list-disc list-inside space-y-1 text-sm text-gray-300">
        {items.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
