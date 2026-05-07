import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createPlaylist,
  deletePlaylist,
  downloadVideo,
  downloadNewVideos,
  fetchCookieBrowsers,
  fetchAllPlaylistVideos,
  fetchPlaylistVideos,
  fetchPlaylists,
  openPlaylistFolder,
  syncPlaylist,
  syncSettings,
  type CreatePlaylistInput,
  type UpdatePlaylistInput,
  updatePlaylist,
} from "../../api/client";

export function usePlaylists() {
  return useQuery({
    queryKey: ["playlists"],
    queryFn: fetchPlaylists,
  });
}

export function useCookieBrowsers() {
  return useQuery({
    queryKey: ["cookie-browsers"],
    queryFn: fetchCookieBrowsers,
    staleTime: 60_000,
  });
}

export function useCreatePlaylist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreatePlaylistInput) => createPlaylist(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["playlists"] });
    },
  });
}

export function useSyncPlaylist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ playlistId, language }: { playlistId: string; language?: string }) =>
      syncPlaylist(playlistId, language),
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["playlists"] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos", variables.playlistId] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos"] }),
      ]);
    },
  });
}

export function usePlaylistVideos(playlistId: string | null) {
  return useQuery({
    queryKey: ["playlist-videos", playlistId],
    queryFn: () => fetchPlaylistVideos(playlistId!),
    enabled: Boolean(playlistId),
  });
}

export function useAllPlaylistVideos() {
  return useQuery({
    queryKey: ["playlist-videos"],
    queryFn: fetchAllPlaylistVideos,
  });
}

export function useDownloadNewVideos() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      playlistId,
      batchSize,
      cookiesBrowser,
    }: {
      playlistId: string;
      batchSize: number;
      cookiesBrowser: string | null;
    }) => downloadNewVideos(playlistId, batchSize, cookiesBrowser),
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["playlists"] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos", variables.playlistId] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos"] }),
      ]);
    },
  });
}

export function useDownloadVideo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      playlistId,
      videoId,
      cookiesBrowser,
    }: {
      playlistId: string;
      videoId: string;
      cookiesBrowser: string | null;
    }) => downloadVideo(playlistId, videoId, cookiesBrowser),
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["playlists"] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos", variables.playlistId] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos"] }),
      ]);
    },
  });
}

export function useUpdatePlaylist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ playlistId, input }: { playlistId: string; input: UpdatePlaylistInput }) =>
      updatePlaylist(playlistId, input),
    onSuccess: async (_, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["playlists"] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos", variables.playlistId] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos"] }),
      ]);
    },
  });
}

export function useDeletePlaylist() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (playlistId: string) => deletePlaylist(playlistId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["playlists"] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos"] }),
      ]);
    },
  });
}

export function useOpenPlaylistFolder() {
  return useMutation({
    mutationFn: (playlistId: string) => openPlaylistFolder(playlistId),
  });
}

export function useRescanLibrary() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => syncSettings(),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["playlists"] }),
        queryClient.invalidateQueries({ queryKey: ["playlist-videos"] }),
        queryClient.invalidateQueries({ queryKey: ["channels"] }),
        queryClient.invalidateQueries({ queryKey: ["settings-sync"] }),
      ]);
    },
  });
}
