import { ChangeEvent } from "react";

type Props = {
  syntaxHighlighting: boolean;
  onToggleSyntax: () => void;
  playbackMode: "FULL" | "LINE_PER_SECOND" | "STEP";
  onPlaybackChange: (mode: "FULL" | "LINE_PER_SECOND" | "STEP") => void;
  onRun: () => void;
  onStep: () => void;
  onNew: () => void;
  onSaveBrowser: () => void;
  onOpenBrowser: () => void;
  onDownload: () => void;
  onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onShare: () => void;
};

export const TopBar = ({
  syntaxHighlighting,
  onToggleSyntax,
  playbackMode,
  onPlaybackChange,
  onRun,
  onStep,
  onNew,
  onSaveBrowser,
  onOpenBrowser,
  onDownload,
  onUpload,
  onShare
}: Props) => {
  return (
    <header className="topbar">
      <button onClick={onNew}>New</button>
      <button onClick={onSaveBrowser}>Save browser</button>
      <button onClick={onOpenBrowser}>Open browser</button>
      <button onClick={onDownload}>Download</button>
      <label className="upload-btn">
        Upload
        <input type="file" accept=".json,.txt,.psc" onChange={onUpload} />
      </label>
      <button onClick={onRun}>Run</button>
      <button onClick={onStep}>Step</button>
      <select value={playbackMode} onChange={(e) => onPlaybackChange(e.target.value as Props["playbackMode"])}>
        <option value="FULL">Full speed</option>
        <option value="LINE_PER_SECOND">1 line / second</option>
        <option value="STEP">Manual step</option>
      </select>
      <label>
        <input type="checkbox" checked={syntaxHighlighting} onChange={onToggleSyntax} /> Syntax highlighting
      </label>
      <button onClick={onShare}>Share link</button>
    </header>
  );
};
