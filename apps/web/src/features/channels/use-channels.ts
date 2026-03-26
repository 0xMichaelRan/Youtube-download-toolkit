import { useQueries, useQuery } from "@tanstack/react-query";

import { fetchChannels, fetchChannelVideos, type Channel } from "../../api/client";

export function useChannels() {
  return useQuery({
    queryKey: ["channels"],
    queryFn: fetchChannels,
  });
}

export function useChannelVideos(channels: Channel[]) {
  return useQueries({
    queries: channels.map((channel) => ({
      queryKey: ["channel-videos", channel.id],
      queryFn: () => fetchChannelVideos(channel.id),
      refetchInterval: 3000,
    })),
  });
}
