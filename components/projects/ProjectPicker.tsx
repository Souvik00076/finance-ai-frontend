"use client";

import { useState } from "react";
import { FolderOpen, FolderPlus, Loader2 } from "lucide-react";
import { assignExpenseProject, type ProjectSummary } from "@/services/projects";
import { showErrorToast, showSuccessToast } from "@/lib/utils/toast";
import { getErrorMessage } from "@/lib/utils/errors";

interface Props {
  expenseId: string;
  projectId: string | null;
  projectName: string | null;
  projects: ProjectSummary[];           // non-archived projects to choose from
  onChange: (projectId: string | null, projectName: string | null) => void;
}

/**
 * Project badge on an expense. A native <select> sits on top of it, so tapping the
 * badge opens the platform picker (works well on phones) to move the expense.
 */
export function ProjectPicker({ expenseId, projectId, projectName, projects, onChange }: Props) {
  const [saving, setSaving] = useState(false);

  // Keep the current project selectable even if it's archived (not in `projects`).
  const options = projectId && !projects.some((p) => p.id === projectId)
    ? [{ id: projectId, name: projectName ?? "Current project" }, ...projects]
    : projects;

  if (!projectId && projects.length === 0) return null;

  const handle = async (value: string) => {
    const next = value || null;
    if (next === projectId) return;
    const nextName = next ? options.find((p) => p.id === next)?.name ?? null : null;
    setSaving(true);
    try {
      await assignExpenseProject(expenseId, next);
      onChange(next, nextName);
      showSuccessToast(next ? `Moved to ${nextName}` : "Removed from project");
    } catch (err) {
      showErrorToast(getErrorMessage(err, "Failed to move expense"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <label
      className={`relative inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap max-w-[110px] cursor-pointer transition-colors ${
        projectId
          ? "bg-primary/15 text-primary border border-primary/40"
          : "text-muted-foreground border border-dashed border-border opacity-60 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100"
      }`}
      title={projectId ? `Project: ${projectName} (click to change)` : "Add to a project"}
    >
      {saving ? (
        <Loader2 className="w-3 h-3 animate-spin flex-shrink-0" />
      ) : projectId ? (
        <FolderOpen className="w-3 h-3 flex-shrink-0" />
      ) : (
        <FolderPlus className="w-3 h-3 flex-shrink-0" />
      )}
      <span className="truncate">{projectId ? projectName : "Project"}</span>
      <select
        aria-label="Move expense to project"
        className="absolute inset-0 opacity-0 cursor-pointer"
        value={projectId ?? ""}
        disabled={saving}
        onChange={(e) => handle(e.target.value)}
      >
        <option value="">No project</option>
        {options.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );
}
