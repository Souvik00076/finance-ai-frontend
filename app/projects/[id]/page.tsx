"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Archive, ArchiveRestore, Check, Loader2, Pencil, Radio, Trash2, X } from "lucide-react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { BudgetBar } from "@/components/projects/BudgetBar";
import { ProjectPicker } from "@/components/projects/ProjectPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deleteProject,
  getProject,
  getProjects,
  setActiveProject,
  updateProject,
  type ProjectDetail,
  type ProjectSummary,
  type ProjectUpdate,
} from "@/services/projects";
import { showErrorToast, showSuccessToast } from "@/lib/utils/toast";
import { getErrorMessage } from "@/lib/utils/errors";

const formatCategoryName = (c: string) => c.replace(/_/g, " ");
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [allProjects, setAllProjects] = useState<ProjectSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState("");

  const load = useCallback(async () => {
    try {
      const [detail, list] = await Promise.all([getProject(id), getProjects()]);
      setProject(detail.data);
      setAllProjects(list.data ?? []);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load project"));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const update = async (changes: ProjectUpdate, done: string) => {
    setBusy(true);
    try {
      await updateProject(id, changes);
      showSuccessToast(done);
      await load();
      return true;
    } catch (err) {
      showErrorToast(getErrorMessage(err, "Failed to update project"));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveName = async () => {
    if (!nameDraft.trim() || nameDraft.trim() === project?.name) return setEditingName(false);
    if (await update({ name: nameDraft.trim() }, "Renamed")) setEditingName(false);
  };

  const saveBudget = async () => {
    const value = budgetDraft.trim() ? Number(budgetDraft) : null;
    if (value !== null && !(value > 0)) return showErrorToast("Budget must be a positive number");
    if (await update({ budget: value }, value ? "Budget set" : "Budget removed")) setEditingBudget(false);
  };

  const toggleActive = async () => {
    if (!project) return;
    setBusy(true);
    try {
      await setActiveProject(project.is_active ? null : project.id);
      showSuccessToast(project.is_active ? "Active mode off" : `New chat expenses now go to ${project.name}`);
      await load();
    } catch (err) {
      showErrorToast(getErrorMessage(err, "Failed to change active project"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!project) return;
    if (!window.confirm(`Delete "${project.name}"? Its ${project.expense_count} expenses are kept, just without a project.`)) return;
    setBusy(true);
    try {
      await deleteProject(project.id);
      showSuccessToast("Project deleted");
      router.push("/projects");
    } catch (err) {
      showErrorToast(getErrorMessage(err, "Failed to delete project"));
      setBusy(false);
    }
  };

  const back = (
    <Link href="/projects" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="w-4 h-4" /> Projects
    </Link>
  );

  if (error || !project) {
    return (
      <div className="min-h-screen bg-background">
        <DashboardHeader />
        <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {back}
          <div className="flex justify-center py-12">
            {error ? <p className="text-sm text-muted-foreground">{error}</p> : <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />}
          </div>
        </main>
      </div>
    );
  }

  const maxCategory = Math.max(...project.breakdown.map((b) => b.amount), 1);

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {back}

        {/* Header: name, tag, total, budget */}
        <section className="glass-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              {editingName ? (
                <div className="flex items-center gap-2">
                  <Input
                    autoFocus
                    value={nameDraft}
                    maxLength={60}
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && saveName()}
                  />
                  <Button size="icon-sm" variant="ghost" onClick={saveName} disabled={busy} aria-label="Save name">
                    <Check />
                  </Button>
                  <Button size="icon-sm" variant="ghost" onClick={() => setEditingName(false)} aria-label="Cancel">
                    <X />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight truncate">{project.name}</h2>
                  <button
                    onClick={() => {
                      setNameDraft(project.name);
                      setEditingName(true);
                    }}
                    className="text-muted-foreground hover:text-foreground"
                    aria-label="Rename"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-1">
                Tag in chat with <span className="font-mono">#{project.slug}</span>
                {project.archived && " · archived"}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-2xl font-bold font-mono text-expense">{rupees(project.total)}</p>
              <p className="text-xs text-muted-foreground">
                {project.expense_count} expense{project.expense_count === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <BudgetBar total={project.total} budget={project.budget} />

          {editingBudget ? (
            <div className="flex items-center gap-2">
              <Input
                autoFocus
                placeholder="Budget (empty to remove)"
                inputMode="decimal"
                value={budgetDraft}
                onChange={(e) => setBudgetDraft(e.target.value.replace(/[^\d.]/g, ""))}
                onKeyDown={(e) => e.key === "Enter" && saveBudget()}
                className="max-w-[220px]"
              />
              <Button size="sm" onClick={saveBudget} disabled={busy}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditingBudget(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setBudgetDraft(project.budget ? String(project.budget) : "");
                  setEditingBudget(true);
                }}
              >
                {project.budget ? "Edit budget" : "Set budget"}
              </Button>
              {!project.archived && (
                <Button size="sm" variant={project.is_active ? "default" : "outline"} onClick={toggleActive} disabled={busy}>
                  <Radio /> {project.is_active ? "Active — stop" : "Make active"}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => update({ archived: !project.archived }, project.archived ? "Unarchived" : "Archived")}
              >
                {project.archived ? <ArchiveRestore /> : <Archive />} {project.archived ? "Unarchive" : "Archive"}
              </Button>
              <Button size="sm" variant="ghost" className="text-expense" onClick={remove} disabled={busy}>
                <Trash2 /> Delete
              </Button>
            </div>
          )}
        </section>

        {/* Category split */}
        {project.breakdown.length > 0 && (
          <section className="glass-card p-5">
            <h3 className="text-sm font-semibold text-muted-foreground mb-3">By category</h3>
            <div className="space-y-2.5">
              {project.breakdown.map((b) => (
                <div key={b.name}>
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{formatCategoryName(b.name)}</span>
                    <span className="font-mono">{rupees(b.amount)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-secondary mt-1 overflow-hidden">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(b.amount / maxCategory) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Expenses */}
        <section className="glass-card p-5">
          <h3 className="text-sm font-semibold text-muted-foreground mb-3">Expenses</h3>
          {project.expenses.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nothing here yet. Send <span className="font-mono">#{project.slug} cement 4500</span> in chat, or move an
              expense here from the dashboard.
            </p>
          ) : (
            <div className="divide-y divide-border/50">
              {project.expenses.map((e) => (
                <div key={e.id} className="py-3 flex items-start justify-between gap-3 group">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{e.items.map((it) => it.name).join(", ")}</p>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 flex-wrap">
                      <span>{formatDate(e.date)}</span>
                      <span>·</span>
                      <span className="capitalize">{e.categories.map(formatCategoryName).join(", ")}</span>
                      <ProjectPicker
                        expenseId={e.id}
                        projectId={project.id}
                        projectName={project.name}
                        projects={allProjects}
                        onChange={() => load()}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold font-mono text-expense whitespace-nowrap">-{rupees(e.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
