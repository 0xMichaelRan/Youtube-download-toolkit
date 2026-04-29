export type FormState = {
  source_url: string;
  title: string;
  folder_name: string;
  folder_path: string;
  sync_language: SyncLanguage;
  resolution_limit: string;
};

export type PlaylistFilter = "active" | "inactive";
export type DetailContentTab = "settings" | "videos";
export type VideoDownloadFilter = "all" | "downloaded" | "pending-download" | "undownloadable";
export type SyncLanguage = "en" | "zh-CN";

export const initialFormState: FormState = {
  source_url: "",
  title: "",
  folder_name: "",
  folder_path: "",
  sync_language: "en",
  resolution_limit: "720",
};

export const batchSizeOptions = [1, 5, 10, 25, 50];
