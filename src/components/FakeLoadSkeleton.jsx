// ─────────────────────────────────────────────────────────
// Skeleton matching ClockCard's actual layout
// ─────────────────────────────────────────────────────────
function ClockCardSkeleton() {
  return (
    <article className="glass-card flex-1 rounded-2xl p-4 flex flex-col justify-between min-h-[200px] relative overflow-hidden">
      <header className="flex justify-between items-start z-10 w-full">
        <div className="flex flex-col gap-2">
          <div className="h-5 w-32 skeleton-shimmer" />
          <div className="h-3 w-20 skeleton-shimmer" />
        </div>
        <div className="h-7 w-16 rounded-full skeleton-shimmer" />
      </header>

      <div className="z-10 mb-3 w-full mt-2">
        <div className="h-12 w-40 skeleton-shimmer mb-3" />
        <div className="h-4 w-24 skeleton-shimmer" />
      </div>
    </article>
  );
}

// ─────────────────────────────────────────────────────────
// Skeleton for the offset banner ("X is Yh ahead of Z")
// ─────────────────────────────────────────────────────────
function OffsetBannerSkeleton() {
  return (
    <div className="glass-card rounded-2xl p-stack-md flex items-center justify-center min-h-[64px]">
      <div className="h-4 w-64 skeleton-shimmer" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Skeleton matching MeetingPlanner's layout
// ─────────────────────────────────────────────────────────
function MeetingPlannerSkeleton() {
  return (
    <div className="glass-card rounded-2xl p-stack-lg flex flex-col gap-stack-md min-h-[300px]">
      <div className="flex justify-between items-center mb-1">
        <div className="h-5 w-32 skeleton-shimmer" />
        <div className="h-5 w-28 skeleton-shimmer rounded" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
        <div className="rounded-xl p-3 flex flex-col gap-2 h-16 skeleton-shimmer" />
        <div className="rounded-xl p-3 flex flex-col gap-2 h-16 skeleton-shimmer" />
      </div>

      <div className="flex flex-col gap-1.5 mt-2">
        <div className="h-3 w-40 skeleton-shimmer" />
        <div className="h-4 w-full skeleton-shimmer rounded-lg" />
      </div>

      <div className="mt-2">
        <div className="h-3 w-32 skeleton-shimmer mb-2" />
        <div className="h-5 w-full skeleton-shimmer rounded-md" />
      </div>

      <div className="mt-1 flex items-center justify-between border-t border-outline-variant/10 pt-3">
        <div className="h-3 w-24 skeleton-shimmer" />
        <div className="h-5 w-40 skeleton-shimmer rounded-full" />
      </div>
    </div>
  );
}

export {ClockCardSkeleton,OffsetBannerSkeleton,MeetingPlannerSkeleton}