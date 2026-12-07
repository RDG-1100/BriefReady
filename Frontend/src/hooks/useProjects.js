import { useEffect, useState } from "react";
import { projectService } from "../services/projectService";

export function useProjects() {
  const [projects, setProjects] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    projectService
      .getProjects()
      .then((nextProjects) => {
        if (isMounted) setProjects(Array.isArray(nextProjects) ? nextProjects : []);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return { projects, isLoading };
}
