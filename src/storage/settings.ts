const PREFIX = "igcse-ide:";

export type UserSettings = {
  syntaxHighlighting: boolean;
  playbackMode: "FULL" | "LINE_PER_SECOND" | "STEP";
};

const defaultSettings: UserSettings = {
  syntaxHighlighting: true,
  playbackMode: "FULL"
};

export const loadSettings = (): UserSettings => {
  const raw = localStorage.getItem(`${PREFIX}settings`);
  if (!raw) return defaultSettings;
  try {
    return { ...defaultSettings, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return defaultSettings;
  }
};

export const saveSettings = (settings: UserSettings): void => {
  localStorage.setItem(`${PREFIX}settings`, JSON.stringify(settings));
};
