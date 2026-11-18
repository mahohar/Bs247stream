import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

export default function useCineSource(payload, enabled = true) {
  return useQuery({
    queryKey: ["cine-original-source", payload],
    enabled,
    staleTime: 60000,
    retry: false,
    queryFn: async () => {
      const response = await base44.functions.invoke("cineSource", payload);
      if (response.data?.error) throw new Error(response.data.error);
      return response.data;
    },
  });
}