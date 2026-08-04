import { Loader2 } from "lucide-react";

export default function ResultSkeleton() {
  return (
    <div className="space-y-6 pt-6 border-t border-navy-800/80 animate-fade-in">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-violet-400 animate-spin" />
          <span className="font-display font-semibold text-lg text-gray-200">
            Analyzing resume with Gemini AI...
          </span>
        </div>
        <div className="h-4 w-32 bg-navy-800 rounded animate-pulse" />
      </div>

      {/* Primary Score Cards Skeleton */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-6 h-36 flex flex-col items-center justify-center space-y-3 animate-pulse">
          <div className="w-16 h-16 rounded-full bg-navy-800" />
          <div className="h-3 w-24 bg-navy-800 rounded" />
        </div>
        <div className="glass-card rounded-2xl p-6 h-36 flex flex-col items-center justify-center space-y-3 animate-pulse">
          <div className="w-16 h-16 rounded-full bg-navy-800" />
          <div className="h-3 w-24 bg-navy-800 rounded" />
        </div>
      </div>

      {/* Sub Scores Skeleton */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass-card rounded-2xl p-4 h-28 flex flex-col items-center justify-center space-y-2 animate-pulse">
          <div className="w-12 h-12 rounded-full bg-navy-800" />
          <div className="h-2.5 w-16 bg-navy-800 rounded" />
        </div>
        <div className="glass-card rounded-2xl p-4 h-28 flex flex-col items-center justify-center space-y-2 animate-pulse">
          <div className="w-12 h-12 rounded-full bg-navy-800" />
          <div className="h-2.5 w-16 bg-navy-800 rounded" />
        </div>
        <div className="glass-card rounded-2xl p-4 h-28 flex flex-col items-center justify-center space-y-2 animate-pulse">
          <div className="w-12 h-12 rounded-full bg-navy-800" />
          <div className="h-2.5 w-16 bg-navy-800 rounded" />
        </div>
      </div>

      {/* Feedback Card Skeleton */}
      <div className="glass-card rounded-2xl p-6 space-y-4 animate-pulse">
        <div className="h-4 w-40 bg-navy-800 rounded" />
        <div className="space-y-2">
          <div className="h-3 w-full bg-navy-800/60 rounded" />
          <div className="h-3 w-5/6 bg-navy-800/60 rounded" />
          <div className="h-3 w-4/6 bg-navy-800/60 rounded" />
        </div>
      </div>
    </div>
  );
}
