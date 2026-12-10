import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { projectService } from "../services/projectService";

const EMPTY_STATS = {
  totalProjects: 0,
  needsAttention: 0,
  readyForBrief: 0,
};

export function useProjects() {
  const { getToken } = useAuth();
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const refetch = useCallback(async () => {
    setError("");
    try {
      const next = await projectService.getDashboardData(getToken);
      setProjects(Array.isArray(next?.projects) ? next.projects : []);
      setStats(next?.stats ?? EMPTY_STATS);
    } catch (err) {
      setError(err?.message || "Failed to load projects.");
    } finally {
      setIsLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { projects, stats, isLoading, error, refetch };
}
