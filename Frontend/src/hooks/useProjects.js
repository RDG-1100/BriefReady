import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { projectService } from "../services/projectService";

export function useProjects() {
  const { getToken } = useAuth();
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const refetch = useCallback(async () => {
    setError("");
    try {
      const next = await projectService.getProjects(getToken);
      setProjects(Array.isArray(next) ? next : []);
    } catch (err) {
      setError(err?.message || "Failed to load projects.");
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { projects, isLoading, error, refetch };
}
