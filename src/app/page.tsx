"use client";

import {
  ArrowDownToLine,
  ArrowLeftRight,
  Check,
  Copy,
  FileImage,
  Github,
  Image as ImageIcon,
  Layers2,
  LockKeyhole,
  MousePointer2,
  Plus,
  RefreshCw,
  Scan,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, ReactNode } from "react";
import { createImageDiff, type DiffStats } from "@/lib/image-diff";
import { prepareImageFile } from "@/lib/image-loader";

type ViewMode = "slider" | "overlay" | "diff";
type ImageSide = "before" | "after";

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-US").format(value);

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function UploadCard({
  side,
  file,
  preview,
  onFile,
}: {
  side: ImageSide;
  file: File | null;
  preview: string | null;
  onFile: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const isBefore = side === "before";

  const acceptFile = (candidate?: File) => {
    if (!candidate) return;
    if (candidate.name !== "__clear__" && !candidate.type.startsWith("image/") && !/\.(heic|heif|tif|tiff)$/i.test(candidate.name)) return;
    onFile(candidate);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    acceptFile(event.dataTransfer.files[0]);
  };

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    acceptFile(event.target.files?.[0]);
    event.target.value = "";
  };

  return (
    <div
      className={`upload-card ${dragging ? "upload-card-dragging" : ""} ${file ? "upload-card-filled" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        accept="image/*,.heic,.heif,.tif,.tiff"
        onChange={onChange}
      />
      {preview ? (
        <div className="upload-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt={`${side} screenshot preview`} />
          <button
            className="icon-button remove-image"
            type="button"
            aria-label={`Remove ${side} image`}
            onClick={() => onFile(new File([], "__clear__"))}
          >
            <X size={15} />
          </button>
          <div className="preview-file">
            <span className={`file-dot ${isBefore ? "dot-before" : "dot-after"}`} />
            <span className="file-name">{file?.name}</span>
            <span className="file-size">{file ? formatBytes(file.size) : ""}</span>
          </div>
        </div>
      ) : (
        <button
          className="upload-empty"
          type="button"
          onClick={() => inputRef.current?.click()}
        >
          <span className={`upload-icon ${isBefore ? "upload-icon-before" : "upload-icon-after"}`}>
            <Upload size={19} />
          </span>
          <span className="upload-title">Drop {side} image here</span>
          <span className="upload-subtitle">or <strong>browse files</strong></span>
          <span className="upload-formats">Most image formats · up to 20 MB</span>
        </button>
      )}
      {preview && (
        <button className="replace-link" type="button" onClick={() => inputRef.current?.click()}>
          Replace image
        </button>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}

export default function Home() {
  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [beforeUrl, setBeforeUrl] = useState<string | null>(null);
  const [afterUrl, setAfterUrl] = useState<string | null>(null);
  const [mode, setMode] = useState<ViewMode>("slider");
  const [slider, setSlider] = useState(50);
  const [opacity, setOpacity] = useState(50);
  const [sensitivity, setSensitivity] = useState(12);
  const [diffUrl, setDiffUrl] = useState<string | null>(null);
  const [stats, setStats] = useState<DiffStats | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (beforeUrl) URL.revokeObjectURL(beforeUrl);
      if (afterUrl) URL.revokeObjectURL(afterUrl);
    };
  }, [beforeUrl, afterUrl]);

  useEffect(() => {
    if (!beforeUrl || !afterUrl) {
      setProcessing(false);
      setDiffUrl(null);
      setStats(null);
      return;
    }

    let cancelled = false;
    setProcessing(true);
    setError(null);

    createImageDiff(beforeUrl, afterUrl, sensitivity)
      .then((result) => {
        if (cancelled) return;
        setDiffUrl(result.dataUrl);
        setStats(result.stats);
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : "Could not compare these images.");
        setDiffUrl(null);
        setStats(null);
      })
      .finally(() => {
        if (!cancelled) setProcessing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [beforeUrl, afterUrl, sensitivity]);

  const hasBoth = Boolean(beforeUrl && afterUrl);
  const dimensions = useMemo(
    () => (stats ? `${stats.width} × ${stats.height}` : "—"),
    [stats],
  );

  const updateImage = async (side: ImageSide, file: File) => {
    if (file.name === "__clear__") {
      if (side === "before") {
        if (beforeUrl) URL.revokeObjectURL(beforeUrl);
        setBeforeFile(null);
        setBeforeUrl(null);
      } else {
        if (afterUrl) URL.revokeObjectURL(afterUrl);
        setAfterFile(null);
        setAfterUrl(null);
      }
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError("Please choose an image smaller than 20 MB.");
      return;
    }

    let url: string;
    try {
      url = await prepareImageFile(file);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This image format could not be opened.");
      return;
    }

    if (side === "before") {
      if (beforeUrl) URL.revokeObjectURL(beforeUrl);
      setBeforeFile(file);
      setBeforeUrl(url);
    } else {
      if (afterUrl) URL.revokeObjectURL(afterUrl);
      setAfterFile(file);
      setAfterUrl(url);
    }
    setError(null);
  };

  const handleFile = (side: ImageSide) => (file: File) => { void updateImage(side, file); };

  const downloadHeatmap = () => {
    if (!diffUrl) return;
    const anchor = document.createElement("a");
    anchor.href = diffUrl;
    anchor.download = "framecheck-difference.png";
    anchor.click();
  };

  const reset = () => {
    if (beforeUrl) URL.revokeObjectURL(beforeUrl);
    if (afterUrl) URL.revokeObjectURL(afterUrl);
    setBeforeFile(null);
    setAfterFile(null);
    setBeforeUrl(null);
    setAfterUrl(null);
    setDiffUrl(null);
    setStats(null);
    setError(null);
    setSlider(50);
    setMode("slider");
  };

  const shareProject = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard access is unavailable in this browser.");
    }
  };

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="FrameCheck home">
          <span className="brand-mark"><Scan size={19} strokeWidth={2.2} /></span>
          <span className="brand-name">framecheck<span>.</span></span>
          <span className="brand-version">BETA</span>
        </a>

        <div className="sidebar-section">
          <div className="sidebar-label">WORKSPACE</div>
          <button className="nav-item nav-item-active" type="button">
            <Layers2 size={17} /> <span>Comparison studio</span>
            <span className="nav-indicator" />
          </button>
          <button className="nav-item" type="button" onClick={reset}>
            <RefreshCw size={16} /> <span>New comparison</span>
            
          </button>
        </div>

        <div className="sidebar-section sidebar-tools">
          <div className="sidebar-label">TOOLS</div>
          <button className="nav-item" type="button" onClick={() => setMode("slider")}>
            <ArrowLeftRight size={16} /> <span>Slider compare</span>
          </button>
          <button className="nav-item" type="button" onClick={() => setMode("overlay")}>
            <Layers2 size={16} /> <span>Overlay view</span>
          </button>
          <button className="nav-item" type="button" onClick={() => setMode("diff")}>
            <Scan size={16} /> <span>Difference map</span>
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="privacy-card">
            <div className="privacy-icon"><ShieldCheck size={16} /></div>
            <div>
              <strong>Your images stay yours.</strong>
              <p>All processing happens locally in this browser.</p>
            </div>
            <LockKeyhole size={13} className="privacy-lock" />
          </div>
          <a className="sidebar-github" href="https://github.com/ITzY4M1/FrameCheck" target="_blank" rel="noreferrer">
            <Github size={16} /> <span>Star on GitHub</span>
            <span className="external-arrow">↗</span>
          </a>
          <div className="sidebar-credit">CRAFTED FOR PIXEL PERFECTION</div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span><span className="crumb-separator">/</span><strong>Comparison studio</strong>
          </div>
          <div className="topbar-actions">
            <span className="local-status"><span /> Local processing</span>
            <a className="topbar-github" href="https://github.com/ITzY4M1/FrameCheck" target="_blank" rel="noreferrer" aria-label="GitHub repository">
              <Github size={17} />
            </a>
            <button className="topbar-help" type="button" onClick={shareProject} title="Copy page link">
              {copied ? <Check size={16} /> : <Copy size={16} />}
              <span>{copied ? "Copied" : "Copy link"}</span>
            </button>
          </div>
        </header>

        <div className="content-wrap">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><Sparkles size={13} /> VISUAL REGRESSION WORKSPACE</div>
              <h1>See what <span>changed.</span></h1>
              <p>Compare screenshots, catch visual shifts, and ship with confidence.</p>
            </div>
            <button className="button button-quiet" type="button" onClick={reset}>
              <Plus size={16} /> New comparison
            </button>
          </div>

          <section className="upload-section">
            <div className="section-heading">
              <div>
                <h2>Comparison inputs</h2>
                <p>Choose the original and updated screenshots to get started.</p>
              </div>
              <span className="step-label"><span>01</span> / INPUT</span>
            </div>
            <div className="upload-grid">
              <div className="input-column">
                <div className="input-label"><span className="legend-dot before-dot" /> BEFORE <span className="input-hint">Original version</span></div>
                <UploadCard side="before" file={beforeFile} preview={beforeUrl} onFile={handleFile("before")} />
              </div>
              <div className="swap-connector"><ArrowLeftRight size={16} /></div>
              <div className="input-column">
                <div className="input-label"><span className="legend-dot after-dot" /> AFTER <span className="input-hint">Updated version</span></div>
                <UploadCard side="after" file={afterFile} preview={afterUrl} onFile={handleFile("after")} />
              </div>
            </div>
            {error && <div className="error-banner"><X size={15} /> {error}</div>}
          </section>

          <section className="results-section">
            <div className="section-heading results-heading">
              <div>
                <h2>Visual analysis</h2>
                <p>Inspect every pixel and find what moved.</p>
              </div>
              <span className="step-label"><span>02</span> / ANALYSIS</span>
            </div>

            <div className="workspace-card">
              <div className="workspace-toolbar">
                <div className="mode-tabs" role="tablist" aria-label="Comparison mode">
                  <button className={mode === "slider" ? "mode-tab active" : "mode-tab"} onClick={() => setMode("slider")} type="button" role="tab" aria-selected={mode === "slider"}>
                    <ArrowLeftRight size={15} /> Slider
                  </button>
                  <button className={mode === "overlay" ? "mode-tab active" : "mode-tab"} onClick={() => setMode("overlay")} type="button" role="tab" aria-selected={mode === "overlay"}>
                    <Layers2 size={15} /> Overlay
                  </button>
                  <button className={mode === "diff" ? "mode-tab active" : "mode-tab"} onClick={() => setMode("diff")} type="button" role="tab" aria-selected={mode === "diff"}>
                    <Scan size={15} /> Diff map
                  </button>
                </div>
                <div className="toolbar-right">
                  <button className={showSettings ? "icon-button active-icon" : "icon-button"} type="button" onClick={() => setShowSettings(!showSettings)} aria-label="Comparison settings">
                    <SlidersHorizontal size={16} />
                  </button>
                  <button className="icon-button" type="button" onClick={downloadHeatmap} disabled={!diffUrl} aria-label="Download heatmap">
                    <ArrowDownToLine size={16} />
                  </button>
                </div>
              </div>

              {showSettings && (
                <div className="settings-panel">
                  <div className="setting-copy">
                    <div><Settings2 size={15} /> <strong>Detection sensitivity</strong></div>
                    <span>Lower values detect more subtle changes.</span>
                  </div>
                  <div className="setting-control">
                    <input type="range" min="0" max="60" value={sensitivity} onChange={(event) => setSensitivity(Number(event.target.value))} />
                    <strong>{sensitivity}</strong>
                  </div>
                </div>
              )}

              <div className="comparison-stage">
                {hasBoth ? (
                  processing ? (
                    <div className="stage-empty"><div className="processing-spinner" /><strong>Analyzing pixels…</strong><span>Comparing both screenshots locally.</span></div>
                  ) : mode === "diff" ? (
                    diffUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="diff-image" src={diffUrl} alt="Pixel difference heatmap" />
                    ) : <div className="stage-empty"><Scan size={30} /><span>Heatmap is being generated.</span></div>
                  ) : mode === "overlay" ? (
                    <div className="overlay-stage">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={beforeUrl!} alt="Before screenshot" />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="overlay-image" src={afterUrl!} alt="After screenshot overlay" style={{ opacity: opacity / 100 }} />
                    </div>
                  ) : (
                    <div className="slider-stage">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={beforeUrl!} alt="Before screenshot" />
                      <div className="slider-after" style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={afterUrl!} alt="After screenshot" />
                      </div>
                      <div className="slider-line" style={{ left: `${slider}%` }}>
                        <span><ArrowLeftRight size={14} /></span>
                      </div>
                      <input className="comparison-range" aria-label="Before and after comparison position" type="range" min="0" max="100" value={slider} onChange={(event) => setSlider(Number(event.target.value))} />
                    </div>
                  )
                ) : (
                  <div className="stage-empty">
                    <div className="empty-illustration">
                      <span className="empty-image empty-image-back"><ImageIcon size={24} /></span>
                      <span className="empty-image empty-image-front"><FileImage size={24} /></span>
                      <span className="empty-sparkle"><Sparkles size={15} /></span>
                    </div>
                    <strong>Your comparison canvas</strong>
                    <span>Upload two screenshots above to reveal every visual difference.</span>
                    <div className="empty-shortcuts"><span>BEFORE</span><ArrowLeftRight size={13} /><span>AFTER</span></div>
                  </div>
                )}
              </div>

              <div className="workspace-footer">
                <div className="canvas-legend">
                  {mode === "diff" ? <><span className="legend-dot diff-dot" /> Changed pixels</> : <><span className="legend-dot before-dot" /> Before <span className="legend-dot after-dot legend-gap" /> After</>}
                </div>
                {mode === "overlay" && hasBoth && (
                  <label className="opacity-control">Opacity <input type="range" min="0" max="100" value={opacity} onChange={(event) => setOpacity(Number(event.target.value))} /> <strong>{opacity}%</strong></label>
                )}
                <span className="canvas-dimensions">{dimensions} px</span>
              </div>
            </div>
          </section>

          <section className="stats-section">
            <div className="section-heading stats-heading">
              <div>
                <h2>Comparison insights</h2>
                <p>A quick overview of the visual changes detected.</p>
              </div>
              <span className="live-indicator"><span /> LIVE RESULTS</span>
            </div>
            <div className="stats-grid">
              <StatCard label="Visual difference" value={stats ? `${stats.differencePercent.toFixed(2)}%` : "—"} detail={stats ? "Of total pixels changed" : "Waiting for images"} icon={<Scan size={16} />} />
              <StatCard label="Changed pixels" value={stats ? formatNumber(stats.changedPixels) : "—"} detail={stats ? `Of ${formatNumber(stats.totalPixels)} total pixels` : "No data yet"} icon={<MousePointer2 size={16} />} />
              <StatCard label="Canvas size" value={dimensions} detail="Normalized comparison size" icon={<ImageIcon size={16} />} />
              <StatCard label="Avg. color distance" value={stats ? stats.averageDifference.toFixed(1) : "—"} detail="RGB distance · 0–441" icon={<Sparkles size={16} />} />
            </div>
          </section>

          <footer className="page-footer">
            <div><span className="footer-mark"><Scan size={13} /></span> FRAMECHECK <span className="footer-separator">/</span> MADE FOR THE DETAILS</div>
            <div><ShieldCheck size={13} /> Your screenshots never leave this device.</div>
          </footer>
        </div>
      </section>
    </main>
  );
}
