import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { projectService } from "../services/projectService";

export function useProjects() {
  const { getToken } = useAuth();
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const refetch = useCallback(async () => {
    try {
      const next = await projectService.getProjects(getToken);
      setProjects(Array.isArray(next) ? next : []);
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { projects, isLoading, refetch };
}