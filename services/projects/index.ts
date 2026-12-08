import { AxiosError } from "axios";
import { apiClient } from "@/lib/api-client";
import { ApiResponse, ApiError } from "../types";

/**
 * Projects: named groups of expenses (e.g. "Construction", "Goa Trip").
 * An expense is in at most one project. Chat: "#slug" tags one expense,
 * "start project <name>" / "stop project" toggles active mode.
 */

export interface ProjectSummary {
  id: string;
  name: string;
  slug: string;              // "#slug" tags an expense from chat
  budget: number | null;
  archived: boolean;
  is_active: boolean;        // chat active mode
  total: number;
  expense_count: number;
  created_at: string;
}

export interface ProjectExpense {
  id: string;
  date: string;              // YYYY-MM-DD (IST)
  amount: number;
  categories: string[];
  items: { name: string; amount: number }[];
  source: "whatsapp" | "telegram";
}

export interface ProjectDetail extends ProjectSummary {
  breakdown: { name: string; amount: number }[];
  expenses: ProjectExpense[];
}

export interface ProjectUpdate {
  name?: string;
  budget?: number | null;    // null removes the budget
  archived?: boolean;
}

async function call<T>(request: () => Promise<{ data: ApiResponse<T> }>, fallback: string): Promise<ApiResponse<T>> {
  try {
    return (await request()).data;
  } catch (error) {
    const axiosError = error as AxiosError<ApiError & { detail?: string }>;
    throw {
      message: axiosError.response?.data?.detail || axiosError.response?.data?.message || fallback,
      success: false,
      data: null,
    };
  }
}

export const getProjects = (includeArchived = false) =>
  call<ProjectSummary[]>(
    () => apiClient.get("/projects", { params: { include_archived: includeArchived } }),
    "Failed to load projects.",
  );

export const getProject = (id: string) =>
  call<ProjectDetail>(() => apiClient.get(`/projects/${id}`), "Failed to load project.");

export const createProject = (name: string, budget?: number | null) =>
  call<ProjectSummary>(() => apiClient.post("/projects", { name, budget: budget ?? null }), "Failed to create project.");

export const updateProject = (id: string, changes: ProjectUpdate) =>
  call<ProjectSummary>(() => apiClient.patch(`/projects/${id}`, changes), "Failed to update project.");

export const deleteProject = (id: string) =>
  call<null>(() => apiClient.delete(`/projects/${id}`), "Failed to delete project.");

export const setActiveProject = (projectId: string | null) =>
  call<null>(() => apiClient.put("/projects/active", { project_id: projectId }), "Failed to change active project.");

export const assignExpenseProject = (expenseId: string, projectId: string | null) =>
  call<null>(
    () => apiClient.put(`/expenses/${expenseId}/project`, { project_id: projectId }),
    "Failed to move expense.",
  );
