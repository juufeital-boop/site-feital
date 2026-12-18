import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteProject,
  getProjectBySlug,
  listProjects,
  reorderProjectsInSection,
  saveProject,
  seedProjectsToBackend,
} from "@/lib/projectRepo";
import type { ProjectDoc, ProjectSection } from "@/types/project";

export const projectQueryKeys = {
  all: ["projects"] as const,
  published: ["projects", "published"] as const,
  admin: ["projects", "admin"] as const,
  detail: (slug: string) => ["projects", "detail", slug] as const,
};

const STALE_TIME_MS = 5 * 60 * 1000;

export function usePublishedProjects() {
  return useQuery({
    queryKey: projectQueryKeys.published,
    queryFn: () => listProjects({ publishedOnly: true }),
    staleTime: STALE_TIME_MS,
  });
}

export function useAllProjects() {
  return useQuery({
    queryKey: projectQueryKeys.admin,
    queryFn: () => listProjects({ publishedOnly: false }),
    staleTime: 60 * 1000,
  });
}

export function useProjectBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: projectQueryKeys.detail(slug ?? ""),
    queryFn: () => getProjectBySlug(slug ?? ""),
    enabled: Boolean(slug),
    staleTime: STALE_TIME_MS,
  });
}

export function useSaveProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      project,
      previousSlug,
    }: {
      project: ProjectDoc;
      previousSlug?: string;
    }) => saveProject(project, previousSlug),
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: projectQueryKeys.all });
      qc.setQueryData(projectQueryKeys.detail(saved.slug), saved);
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (project: ProjectDoc) => deleteProject(project),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectQueryKeys.all });
    },
  });
}

export function useReorderSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      section,
      orderedSlugs,
    }: {
      section: ProjectSection;
      orderedSlugs: string[];
    }) => reorderProjectsInSection(section, orderedSlugs),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectQueryKeys.all });
    },
  });
}

export function useSeedProjects() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => seedProjectsToBackend(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: projectQueryKeys.all });
    },
  });
}
