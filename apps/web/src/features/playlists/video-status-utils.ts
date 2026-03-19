import { isUndownloadableError } from "../../utils";

export function getVideoStatusRank(video: {
  downloaded: boolean;
  download_error: string | null;
}): number {
  if (video.downloaded) {
    return 0;
  }

  if (!isUndownloadableError(video.download_error)) {
    return 1;
  }

  return 2;
}

export function getVideoStatusLabel(video: {
  downloaded: boolean;
  download_error: string | null;
}): string {
  if (video.downloaded) {
    return "Downloaded";
  }

  if (isUndownloadableError(video.download_error)) {
    return "Undownloadable";
  }

  return "Pending";
}
