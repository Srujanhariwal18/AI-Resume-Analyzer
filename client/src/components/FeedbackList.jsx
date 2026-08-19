import { CheckCircle2, AlertTriangle, Info, ShieldCheck, LayoutList } from "lucide-react";

export default function FeedbackList({ title, items }) {
  if (!items || !Array.isArray(items) || items.length === 0) {
    return null;
  }

  let icon = <Info className="w-4 h-4 text-blue-600" />;
  let borderLeft = "border-l-blue-600";
  let titleColor = "text-blue-900";
  let badgeColor = "bg-blue-50 text-blue-700 border-blue-200";
  let itemBg = "bg-slate-50 border-slate-200/80";
  let dotColor = "bg-blue-500";

  const lowerTitle = title.toLowerCase();
  if (lowerTitle.includes("strength")) {
    icon = <ShieldCheck className="w-4 h-4 text-emerald-600" />;
    borderLeft = "border-l-emerald-500";
    titleColor = "text-emerald-900";
    badgeColor = "bg-emerald-50 text-emerald-700 border-emerald-200";
    dotColor = "bg-emerald-500";
  } else if (lowerTitle.includes("warning") || lowerTitle.includes("ats")) {
    icon = <AlertTriangle className="w-4 h-4 text-amber-600" />;
    borderLeft = "border-l-amber-500";
    titleColor = "text-amber-900";
    badgeColor = "bg-amber-50 text-amber-700 border-amber-200";
    dotColor = "bg-amber-500";
  } else if (lowerTitle.includes("format")) {
    icon = <LayoutList className="w-4 h-4 text-rose-600" />;
    borderLeft = "border-l-rose-500";
    titleColor = "text-rose-900";
    badgeColor = "bg-rose-50 text-rose-700 border-rose-200";
    dotColor = "bg-rose-500";
  }

  return (
    <div className={`saas-card rounded-2xl p-5 border-l-4 ${borderLeft} space-y-3.5`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {icon}
          <h3 className={`font-display font-bold text-sm tracking-wide ${titleColor}`}>
            {title}
          </h3>
        </div>
        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badgeColor} font-display`}>
          {items.length} {items.length === 1 ? "Item" : "Items"}
        </span>
      </div>

      {/* Items list */}
      <ul className="space-y-2 text-xs text-slate-700">
        {items.map((item, idx) => (
          <li
            key={idx}
            className={`flex items-start gap-2.5 leading-relaxed p-3 rounded-xl border ${itemBg}`}
          >
            <span className={`w-2 h-2 rounded-full ${dotColor} mt-1.5 shrink-0`} />
            <span className="flex-1 font-medium text-slate-800">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
