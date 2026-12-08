/** Spent vs budget. Without a budget it shows nothing. */
export function BudgetBar({ total, budget, className = "" }: { total: number; budget: number | null; className?: string }) {
  if (!budget) return null;
  const pct = (total / budget) * 100;
  const over = total > budget;
  const color = over ? "bg-expense" : pct >= 80 ? "bg-warning" : "bg-primary";
  return (
    <div className={className}>
      <div className="h-1.5 rounded-full bg-secondary overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
      </div>
      <p className={`text-xs mt-1 ${over ? "text-expense" : "text-muted-foreground"}`}>
        {over
          ? `₹${(total - budget).toLocaleString("en-IN")} over budget of ₹${budget.toLocaleString("en-IN")}`
          : `${Math.round(pct)}% of ₹${budget.toLocaleString("en-IN")} · ₹${(budget - total).toLocaleString("en-IN")} left`}
      </p>
    </div>
  );
}
