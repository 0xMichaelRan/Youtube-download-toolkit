import { useQueries, useQuery } from "@tanstack/react-query";

import { fetchAuthors, fetchAuthorVideos, type Author } from "../../api/client";

export function useAuthors() {
  return useQuery({
    queryKey: ["authors"],
    queryFn: fetchAuthors,
  });
}

export function useAuthorVideos(authors: Author[]) {
  return useQueries({
    queries: authors.map((author) => ({
      queryKey: ["author-videos", author.id],
      queryFn: () => fetchAuthorVideos(author.id),
      refetchInterval: 3000,
    })),
  });
}
