import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DEFAULT_SECTIONS,
  deleteSection,
  listSections,
  saveSection,
} from "@/lib/sectionRepo";
import type { SectionDoc } from "@/types/project";

export const sectionQueryKeys = {
  all: ["sections"] as const,
};

export function useSections() {
  return useQuery({
    queryKey: sectionQueryKeys.all,
    queryFn: listSections,
    staleTime: 5 * 60 * 1000,
    placeholderData: DEFAULT_SECTIONS,
  });
}

export function useSaveSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (section: SectionDoc) => saveSection(section),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sectionQueryKeys.all });
    },
  });
}

export function useDeleteSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteSection(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: sectionQueryKeys.all });
    },
  });
}
