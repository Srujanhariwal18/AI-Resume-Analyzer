import { CheckCircle2, AlertTriangle, Info } from "lucide-react";

export default function FeedbackList({ title, items }) {
  if (!items || !Array.isArray(items) || items.length === 0) {
    return null;
  }

  // Choose icon and color style based on list title
  let icon = <Info className="w-4 h-4 text-violet-400" />;
  let borderLeft = "border-l-violet-500";
  let titleColor = "text-gray-200";

  const lowerTitle = title.toLowerCase();
  if (lowerTitle.includes("strength")) {
    icon = <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
    borderLeft = "border-l-emerald-500";
    titleColor = "text-emerald-300";
  } else if (lowerTitle.includes("warning") || lowerTitle.includes("ats")) {
    icon = <AlertTriangle className="w-4 h-4 text-amber-400" />;
    borderLeft = "border-l-amber-500";
    titleColor = "text-amber-300";
  } else if (lowerTitle.includes("format")) {
    icon = <Info className="w-4 h-4 text-rose-400" />;
    borderLeft = "border-l-rose-500";
    titleColor = "text-rose-300";
  }

  return (
    <div className={`glass-card rounded-2xl p-5 border-l-4 ${borderLeft} space-y-3`}>
      <div className="flex items-center gap-2">
        {icon}
        <h3 className={`font-display font-semibold text-sm tracking-wide ${titleColor}`}>
          {title}
        </h3>
      </div>
      <ul className="space-y-2 text-xs text-gray-300">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2.5 leading-relaxed bg-navy-900/60 p-2.5 rounded-xl border border-navy-800/80">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-400 mt-1.5 flex-shrink-0" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
