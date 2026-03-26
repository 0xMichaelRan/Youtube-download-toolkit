import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchSettings,
  fetchSettingsSync,
  syncSettings,
  updateSettings,
  type UpdateAppSettingsInput,
} from "../../api/client";

export function useSettings() {
  return useQuery({
    queryKey: ["settings"],
    queryFn: fetchSettings,
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateAppSettingsInput) => updateSettings(input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["settings"] }),
        queryClient.invalidateQueries({ queryKey: ["settings-sync"] }),
      ]);
    },
  });
}

export function useSettingsSync() {
  return useQuery({
    queryKey: ["settings-sync"],
    queryFn: fetchSettingsSync,
  });
}

export function useSyncSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => syncSettings(),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["settings-sync"] }),
        queryClient.invalidateQueries({ queryKey: ["playlists"] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos"] }),
        queryClient.invalidateQueries({ queryKey: ["videos"] }),
        queryClient.invalidateQueries({ queryKey: ["channels"] }),
      ]);
    },
  });
}
