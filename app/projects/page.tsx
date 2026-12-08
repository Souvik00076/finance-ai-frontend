"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FolderOpen, Loader2, Plus, Radio, ChevronRight } from "lucide-react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { BudgetBar } from "@/components/projects/BudgetBar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createProject, getProjects, setActiveProject, type ProjectSummary } from "@/services/projects";
import { showErrorToast, showSuccessToast } from "@/lib/utils/toast";
import { getErrorMessage } from "@/lib/utils/errors";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getProjects(showArchived);
      setProjects(res.data ?? []);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load projects"));
    } finally {
      setIsLoading(false);
    }
  }, [showArchived]);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const budgetValue = budget.trim() ? Number(budget) : null;
    if (budgetValue !== null && !(budgetValue > 0)) {
      showErrorToast("Budget must be a positive number");
      return;
    }
    setCreating(true);
    try {
      const res = await createProject(name.trim(), budgetValue);
      showSuccessToast(`Created ${res.data.name} — tag expenses with #${res.data.slug}`);
      setName("");
      setBudget("");
      await load();
    } catch (err) {
      showErrorToast(getErrorMessage(err, "Failed to create project"));
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (project: ProjectSummary) => {
    try {
      await setActiveProject(project.is_active ? null : project.id);
      showSuccessToast(project.is_active ? "Active mode off" : `New chat expenses now go to ${project.name}`);
      await load();
    } catch (err) {
      showErrorToast(getErrorMessage(err, "Failed to change active project"));
    }
  };

  const active = projects.find((p) => p.is_active);

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Projects</h2>
            <p className="text-sm text-muted-foreground">Group spending like a trip or a construction job.</p>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
            Show archived
          </label>
        </div>

        {active && (
          <div className="glass-card p-4 flex items-center gap-3 border-primary/40">
            <Radio className="w-4 h-4 text-primary flex-shrink-0" />
            <p className="text-sm flex-1 min-w-0">
              <span className="font-medium">{active.name}</span> is active — new chat expenses go there until you
              send <span className="font-mono text-xs">stop project</span>.
            </p>
            <Button size="sm" variant="outline" onClick={() => toggleActive(active)}>
              Stop
            </Button>
          </div>
        )}

        <form onSubmit={create} className="glass-card p-4 flex flex-col sm:flex-row gap-2">
          <Input
            placeholder="New project, e.g. Goa Trip"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            className="flex-1"
          />
          <Input
            placeholder="Budget (optional)"
            inputMode="decimal"
            value={budget}
            onChange={(e) => setBudget(e.target.value.replace(/[^\d.]/g, ""))}
            className="sm:w-40"
          />
          <Button type="submit" disabled={creating || !name.trim()}>
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create
          </Button>
        </form>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <p className="text-sm text-muted-foreground text-center py-12">{error}</p>
        ) : projects.length === 0 ? (
          <div className="glass-card p-8 text-center space-y-2">
            <FolderOpen className="w-8 h-8 mx-auto text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No projects yet.</p>
            <p className="text-xs text-muted-foreground">
              Create one above, or send <span className="font-mono">start project Goa Trip</span> in chat.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {projects.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.03 * i }}
                className={`glass-card p-4 ${p.archived ? "opacity-60" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <Link href={`/projects/${p.id}`} className="flex-1 min-w-0 group">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold truncate group-hover:underline">{p.name}</h3>
                      {p.is_active && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-primary/15 text-primary">active</span>
                      )}
                      {p.archived && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground">archived</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      <span className="font-mono">#{p.slug}</span> · {p.expense_count} expense{p.expense_count === 1 ? "" : "s"}
                    </p>
                  </Link>
                  <div className="text-right flex-shrink-0">
                    <p className="font-mono font-semibold text-expense">₹{p.total.toLocaleString("en-IN")}</p>
                    {!p.archived && !p.is_active && (
                      <button onClick={() => toggleActive(p)} className="text-xs text-muted-foreground hover:text-primary mt-1">
                        Make active
                      </button>
                    )}
                  </div>
                  <Link href={`/projects/${p.id}`} aria-label={`Open ${p.name}`} className="self-center text-muted-foreground">
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
                <BudgetBar total={p.total} budget={p.budget} className="mt-3" />
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
