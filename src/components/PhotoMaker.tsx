import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Upload, Loader2, Download, Printer, ImageDown, RefreshCw, Sparkles, Lock, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import { COUNTRIES, PHOTO_SPECS, getSpecsFor, type PhotoSpec } from "@/lib/passport-specs";
import {
  DEFAULT_ADJUSTMENTS,
  canvasToBlob,
  compositeOnColor,
  detectFaceBox,
  downloadBlob,
  generatePrintSheet,
  loadImage,
  removeBackground,
  renderPassportPhoto,
  type Adjustments,
} from "@/lib/photo-processor";

const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const MAX_FILE_MB = 20;

type Unit = "px" | "mm" | "cm" | "in";

interface PresetSize {
  id: string;
  label: string;
  widthMM: number;
  heightMM: number;
  headHeightRatio: number;
  eyeLineRatio: number;
}

const QUICK_PRESETS: PresetSize[] = [
  { id: "passport-2x2", label: "Passport 2×2 in", widthMM: 51, heightMM: 51, headHeightRatio: 0.65, eyeLineRatio: 0.42 },
  { id: "visa-35x45", label: "Visa 35×45 mm", widthMM: 35, heightMM: 45, headHeightRatio: 0.72, eyeLineRatio: 0.45 },
  { id: "id-35x35", label: "ID 35×35 mm", widthMM: 35, heightMM: 35, headHeightRatio: 0.7, eyeLineRatio: 0.45 },
  { id: "size-50x50", label: "50×50 mm", widthMM: 50, heightMM: 50, headHeightRatio: 0.65, eyeLineRatio: 0.42 },
];

const BG_PRESETS: { id: string; label: string; color: string }[] = [
  { id: "white", label: "White", color: "#ffffff" },
  { id: "blue", label: "Blue", color: "#2f6fdc" },
  { id: "red", label: "Red", color: "#d83030" },
  { id: "gray", label: "Light Gray", color: "#d9d9d9" },
];

const PRINT_PAGE_SIZES = [
  { id: "4x6", label: '4×6 inch (4R)', widthIn: 6, heightIn: 4 },
  { id: "3.5x5", label: '3.5×5 inch (3R)', widthIn: 5, heightIn: 3.5 },
  { id: "5x7", label: '5×7 inch (5R)', widthIn: 7, heightIn: 5 },
  { id: "a4", label: 'A4 (29.7×21 cm)', widthIn: 11.69, heightIn: 8.27 },
  { id: "a5", label: 'A5 (21×14.85 cm)', widthIn: 8.27, heightIn: 5.83 },
  { id: "letter", label: 'Letter (8.5×11 in)', widthIn: 11, heightIn: 8.5 },
];

const CLOTHING_OPTIONS = [
  { id: "2_cover", label: "Shirt 1", src: "/cloths/2_cover.png" },
  { id: "3_cover", label: "Suit 1", src: "/cloths/3_cover.png" },
  { id: "4_cover", label: "Shirt 2", src: "/cloths/4_cover.png" },
  { id: "5_cover", label: "Suit 2", src: "/cloths/5_cover.png" },
  { id: "6_cover", label: "Shirt 3", src: "/cloths/6_cover.png" },
  { id: "7_cover", label: "Suit 3", src: "/cloths/7_cover.png" },
  { id: "8_cover", label: "Shirt 4", src: "/cloths/8_cover.png" },
  { id: "10_cover", label: "Suit 4", src: "/cloths/10_cover.png" },
  { id: "11_cover", label: "Shirt 5", src: "/cloths/11_cover.png" },
  { id: "12_cover", label: "Suit 5", src: "/cloths/12_cover.png" },
  { id: "21_cover", label: "Shirt 6", src: "/cloths/21_cover.png" },
  { id: "22_cover", label: "Suit 6", src: "/cloths/22_cover.png" },
  { id: "23_cover", label: "Shirt 7", src: "/cloths/23_cover.png" },
  { id: "25_cover", label: "Suit 7", src: "/cloths/25_cover.png" },
  { id: "26_cover", label: "Shirt 8", src: "/cloths/26_cover.png" },
  { id: "29_cover", label: "Suit 8", src: "/cloths/29_cover.png" },
];

const mmToPx = (mm: number, dpi: number) => Math.round((mm / 25.4) * dpi);
const unitToPx = (val: number, dpi: number, unit: Unit) => {
  if (unit === "px") return Math.round(val);
  if (unit === "in") return Math.round(val * dpi);
  const mm = unit === "mm" ? val : unit === "cm" ? val * 10 : val;
  return Math.round((mm / 25.4) * dpi);
};

export function PhotoMaker() {
  const [mode, setMode] = useState<"country" | "preset" | "custom">("country");
  const [country, setCountry] = useState("USA");
  const [specId, setSpecId] = useState(PHOTO_SPECS[0].id);
  const [presetId, setPresetId] = useState(QUICK_PRESETS[0].id);

  // Custom size
  const [dpi, setDpi] = useState(300);
  const [unit, setUnit] = useState<Unit>("mm");
  const [customW, setCustomW] = useState(35);
  const [customH, setCustomH] = useState(45);
  const [lockAspect, setLockAspect] = useState(false);
  const aspectRef = useRef(35 / 45);

  const spec: PhotoSpec = useMemo(() => {
    if (mode === "country") {
      return PHOTO_SPECS.find((s) => s.id === specId) ?? PHOTO_SPECS[0];
    }
    if (mode === "preset") {
      const p = QUICK_PRESETS.find((p) => p.id === presetId) ?? QUICK_PRESETS[0];
      return {
        id: p.id,
        country: "Custom",
        type: "passport",
        label: p.label,
        widthMM: p.widthMM,
        heightMM: p.heightMM,
        widthPx: mmToPx(p.widthMM, dpi),
        heightPx: mmToPx(p.heightMM, dpi),
        headHeightRatio: p.headHeightRatio,
        eyeLineRatio: p.eyeLineRatio,
        notes: p.label,
      };
    }
    const wPx = unitToPx(customW, dpi, unit);
    const hPx = unitToPx(customH, dpi, unit);
    return {
      id: "custom",
      country: "Custom",
      type: "passport",
      label: `Custom ${customW}×${customH} ${unit}`,
      widthMM: (wPx / dpi) * 25.4,
      heightMM: (hPx / dpi) * 25.4,
      widthPx: wPx,
      heightPx: hPx,
      headHeightRatio: 0.7,
      eyeLineRatio: 0.45,
      notes: `${wPx}×${hPx}px @ ${dpi}DPI`,
    };
  }, [mode, specId, presetId, customW, customH, unit, dpi]);

  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [workImg, setWorkImg] = useState<HTMLImageElement | null>(null);
  const [transparentImg, setTransparentImg] = useState<HTMLImageElement | null>(null);
  const [faceBox, setFaceBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [bgRemoved, setBgRemoved] = useState(false);
  const [bgColor, setBgColor] = useState("#ffffff");
  const [processing, setProcessing] = useState<string | null>(null);
  const [adj, setAdj] = useState<Adjustments>(DEFAULT_ADJUSTMENTS);
  const [selectedCloth, setSelectedCloth] = useState<string | null>(null);
  const [clothScale, setClothScale] = useState(1.0);
  const [clothY, setClothY] = useState(0.55);
  const [clothX, setClothX] = useState(0.0);

  const [printPageSize, setPrintPageSize] = useState(PRINT_PAGE_SIZES[0].id);

  // Undo/Redo
  const [history, setHistory] = useState<Adjustments[]>([DEFAULT_ADJUSTMENTS]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const historyIndexRef = useRef(0);
  const historyRef = useRef<Adjustments[]>([DEFAULT_ADJUSTMENTS]);

  const pushHistory = useCallback((a: Adjustments) => {
    const newHistory = [...historyRef.current.slice(0, historyIndexRef.current + 1), a];
    historyRef.current = newHistory;
    historyIndexRef.current = newHistory.length - 1;
    setHistory(newHistory);
    setHistoryIndex(historyIndexRef.current);
  }, []);

  const undo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    const idx = historyIndexRef.current - 1;
    historyIndexRef.current = idx;
    setHistoryIndex(idx);
    setAdj(historyRef.current[idx]);
  }, []);

  const redo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    const idx = historyIndexRef.current + 1;
    historyIndexRef.current = idx;
    setHistoryIndex(idx);
    setAdj(historyRef.current[idx]);
  }, []);

  // Before/After
  const [showBefore, setShowBefore] = useState(false);

  // Face guide overlay
  const [showGuide, setShowGuide] = useState(false);

  // Drag to reposition photo
  const isDragging = useRef(false);
  const dragStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const previewRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const list = getSpecsFor(country);
    if (!list.find((s) => s.id === specId)) setSpecId(list[0].id);
  }, [country, specId]);

  // Rebuild composited workImg whenever bgColor changes (if bg was removed)
  useEffect(() => {
    if (!transparentImg) return;
    const canvas = compositeOnColor(transparentImg, bgColor);
    loadImage(canvas.toDataURL("image/png")).then(setWorkImg).catch(() => {});
  }, [transparentImg, bgColor]);

  const handleFile = useCallback(async (file: File) => {
    const type = file.type.toLowerCase();
    const name = file.name.toLowerCase();
    const validType =
      ACCEPTED_TYPES.includes(type) || /\.(jpe?g|png)$/i.test(name);
    if (!validType) {
      toast.error("Unsupported file. Please upload a JPG, JPEG or PNG image.");
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      toast.error(`Image is too large. Max ${MAX_FILE_MB}MB.`);
      return;
    }
    setProcessing("Loading image…");
    try {
      const url = URL.createObjectURL(file);
      setOriginalUrl(url);
      const img = await loadImage(url);
      setWorkImg(img);
      setTransparentImg(null);
      setBgRemoved(false);
      setAdj(DEFAULT_ADJUSTMENTS);
      setProcessing("Detecting face…");
      const box = await detectFaceBox(img);
      setFaceBox(box);
      if (!box) {
        toast.info("Auto face detection unavailable — using center crop. Adjust with sliders if needed.");
      } else {
        toast.success("Face detected and centered");
      }
    } catch (e) {
      console.error(e);
      toast.error("Could not load that image. Try a different JPG or PNG.");
    } finally {
      setProcessing(null);
    }
  }, []);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  const handleRemoveBg = async () => {
    if (!workImg || !originalUrl) return;
    setProcessing("Removing background… (first run downloads model)");
    try {
      const resp = await fetch(originalUrl);
      const blob = await resp.blob();
      const cleaned = await removeBackground(blob);
      const tImg = await loadImage(cleaned);
      setTransparentImg(tImg);
      const composited = compositeOnColor(tImg, bgColor);
      const out = await canvasToBlob(composited, "image/png", 1);
      const img = await loadImage(out);
      setWorkImg(img);
      setBgRemoved(true);
      toast.success("Background replaced");
    } catch (e) {
      console.error(e);
      toast.error("Background removal failed");
    } finally {
      setProcessing(null);
    }
  };

  const clothImgRef = useRef<HTMLImageElement | null>(null);

  // Preload cloth image when selection changes
  useEffect(() => {
    if (!selectedCloth) { clothImgRef.current = null; return; }
    const img = new Image();
    img.onload = () => { clothImgRef.current = img; };
    img.src = selectedCloth;
  }, [selectedCloth]);

  const drawPreview = useCallback(() => {
    if (!workImg || !previewRef.current) return;
    const target = previewRef.current;
    const maxW = 320;

    if (showBefore && originalUrl) {
      const orig = new Image();
      orig.onload = () => {
        const ratio = orig.height / orig.width;
        target.width = maxW;
        target.height = Math.round(maxW * ratio);
        const ctx = target.getContext("2d")!;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(orig, 0, 0, target.width, target.height);
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(0, 0, target.width, 28);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("BEFORE", target.width / 2, 18);
      };
      orig.src = originalUrl;
      return;
    }

    const canvas = renderPassportPhoto(workImg, spec, faceBox, adj, bgRemoved ? bgColor : null);
    const ratio = canvas.height / canvas.width;
    target.width = maxW;
    target.height = Math.round(maxW * ratio);
    const ctx = target.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(canvas, 0, 0, target.width, target.height);

    // Face guide overlay
    if (showGuide) {
      const w = target.width;
      const h = target.height;
      ctx.save();
      ctx.strokeStyle = "rgba(0,200,100,0.7)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      // Head zone: top 75% of photo
      const headTop = h * 0.05;
      const headBottom = h * 0.80;
      const headLeft = w * 0.15;
      const headRight = w * 0.85;
      ctx.strokeRect(headLeft, headTop, headRight - headLeft, headBottom - headTop);
      // Eye line
      ctx.beginPath();
      ctx.moveTo(w * 0.1, h * 0.42);
      ctx.lineTo(w * 0.9, h * 0.42);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(0,200,100,0.7)";
      ctx.font = "10px sans-serif";
      ctx.fillText("Head zone", headLeft + 4, headTop + 12);
      ctx.fillText("Eye line", w * 0.1 + 4, h * 0.42 - 4);
      ctx.restore();
    }

    if (selectedCloth && clothImgRef.current) {
      const clothImg = clothImgRef.current;
      const cw = target.width * clothScale;
      const ch = (clothImg.height / clothImg.width) * cw;
      const cx = (target.width - cw) / 2 + clothX * target.width;
      const cy = target.height * clothY;
      ctx.drawImage(clothImg, cx, cy, cw, ch);
    } else if (selectedCloth && !clothImgRef.current) {
      const img = new Image();
      img.onload = () => {
        clothImgRef.current = img;
        const cw = target.width * clothScale;
        const ch = (img.height / img.width) * cw;
        const cx = (target.width - cw) / 2 + clothX * target.width;
        const cy = target.height * clothY;
        ctx.drawImage(img, cx, cy, cw, ch);
      };
      img.src = selectedCloth;
    }
  }, [workImg, spec, faceBox, adj, bgColor, bgRemoved, selectedCloth, clothScale, clothY, clothX, showBefore, showGuide, originalUrl]);

  useEffect(() => {
    drawPreview();
  }, [drawPreview]);

  const download = async (format: "image/jpeg" | "image/png") => {
    if (!workImg) return;
    const canvas = renderPassportPhoto(workImg, spec, faceBox, adj, bgRemoved ? bgColor : (format === "image/jpeg" ? "#ffffff" : null));
    if (selectedCloth) {
      const clothImg = await loadImage(selectedCloth);
      const ctx = canvas.getContext("2d")!;
      const cw = canvas.width * clothScale;
      const ch = (clothImg.height / clothImg.width) * cw;
      const cx = (canvas.width - cw) / 2 + clothX * canvas.width;
      const cy = canvas.height * clothY;
      ctx.drawImage(clothImg, cx, cy, cw, ch);
    }
    const blob = await canvasToBlob(canvas, format, 0.95);
    const ext = format === "image/jpeg" ? "jpg" : "png";
    downloadBlob(blob, `${spec.id}-${spec.widthPx}x${spec.heightPx}.${ext}`);
    toast.success(`Downloaded ${ext.toUpperCase()}`);
  };

  const downloadSheet = async () => {
    if (!workImg) return;
    const photo = renderPassportPhoto(workImg, spec, faceBox, adj, bgRemoved ? bgColor : "#ffffff");
    const page = PRINT_PAGE_SIZES.find((p) => p.id === printPageSize) ?? PRINT_PAGE_SIZES[0];
    const sheet = generatePrintSheet(photo, spec, page.widthIn, page.heightIn);
    const blob = await canvasToBlob(sheet, "image/jpeg", 0.95);
    downloadBlob(blob, `${spec.id}-print-sheet-${page.id}.jpg`);
    toast.success(`Print sheet ready (${page.label})`);
  };

  const reset = () => {
    setAdj(DEFAULT_ADJUSTMENTS);
    historyRef.current = [DEFAULT_ADJUSTMENTS];
    historyIndexRef.current = 0;
    setHistory([DEFAULT_ADJUSTMENTS]);
    setHistoryIndex(0);
    toast.success("Adjustments reset");
  };

  const startOver = () => {
    setWorkImg(null);
    setOriginalUrl(null);
    setTransparentImg(null);
    setFaceBox(null);
    setBgRemoved(false);
    setAdj(DEFAULT_ADJUSTMENTS);
  };

  const onCustomWChange = (val: number) => {
    setCustomW(val);
    if (lockAspect) setCustomH(+(val / aspectRef.current).toFixed(2));
    else aspectRef.current = val / customH;
  };
  const onCustomHChange = (val: number) => {
    setCustomH(val);
    if (lockAspect) setCustomW(+(val * aspectRef.current).toFixed(2));
    else aspectRef.current = customW / val;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card className="overflow-hidden p-0">
        {!workImg ? (
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
            className="flex min-h-[420px] cursor-pointer flex-col items-center justify-center gap-3 bg-[var(--gradient-soft)] p-8 text-center"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = "";
              }}
            />
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Upload className="h-8 w-8" />
            </div>
            <p className="text-lg font-semibold">Upload your photo</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Drag & drop or tap to choose a JPG or PNG. All processing happens in your browser — your image never leaves your device.
            </p>
            <Button size="lg" className="mt-2" type="button" onClick={(e) => { e.preventDefault(); fileInputRef.current?.click(); }}>
              Choose photo
            </Button>
            <p className="text-xs text-muted-foreground">JPG · JPEG · PNG · up to {MAX_FILE_MB}MB</p>
          </label>
        ) : (
          <div className="flex flex-col gap-4 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">Live preview · {spec.label}</p>
              <Button variant="ghost" size="sm" onClick={startOver}>
                <RefreshCw className="mr-2 h-4 w-4" /> New photo
              </Button>
            </div>
            <div className="flex flex-col items-center gap-4 rounded-xl bg-[var(--gradient-soft)] p-6">
              <div className="rounded-lg bg-white p-2 shadow-[var(--shadow-card)] relative">
                <canvas
                  ref={previewRef}
                  className="block max-w-full cursor-grab active:cursor-grabbing"
                  onMouseDown={(e) => {
                    isDragging.current = true;
                    dragStart.current = { x: e.clientX, y: e.clientY, ox: adj.offsetX, oy: adj.offsetY };
                  }}
                  onMouseMove={(e) => {
                    if (!isDragging.current || !dragStart.current || !previewRef.current) return;
                    const dx = (e.clientX - dragStart.current.x) / previewRef.current.width;
                    const dy = (e.clientY - dragStart.current.y) / previewRef.current.height;
                    setAdj((a) => ({
                      ...a,
                      offsetX: Math.max(-0.3, Math.min(0.3, dragStart.current!.ox + dx)),
                      offsetY: Math.max(-0.3, Math.min(0.3, dragStart.current!.oy + dy)),
                    }));
                  }}
                  onMouseUp={() => {
                    if (isDragging.current) pushHistory(adj);
                    isDragging.current = false;
                  }}
                  onMouseLeave={() => { isDragging.current = false; }}
                  onTouchStart={(e) => {
                    const t = e.touches[0];
                    isDragging.current = true;
                    dragStart.current = { x: t.clientX, y: t.clientY, ox: adj.offsetX, oy: adj.offsetY };
                  }}
                  onTouchMove={(e) => {
                    if (!isDragging.current || !dragStart.current || !previewRef.current) return;
                    const t = e.touches[0];
                    const dx = (t.clientX - dragStart.current.x) / previewRef.current.width;
                    const dy = (t.clientY - dragStart.current.y) / previewRef.current.height;
                    setAdj((a) => ({
                      ...a,
                      offsetX: Math.max(-0.3, Math.min(0.3, dragStart.current!.ox + dx)),
                      offsetY: Math.max(-0.3, Math.min(0.3, dragStart.current!.oy + dy)),
                    }));
                  }}
                  onTouchEnd={() => { isDragging.current = false; }}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                {spec.widthMM.toFixed(1)}×{spec.heightMM.toFixed(1)} mm · {spec.widthPx}×{spec.heightPx}px @ {dpi}DPI
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button size="sm" variant={showBefore ? "default" : "outline"}
                  onClick={() => setShowBefore((v) => !v)}>
                  {showBefore ? "After" : "Before / After"}
                </Button>
                <Button size="sm" variant={showGuide ? "default" : "outline"}
                  onClick={() => setShowGuide((v) => !v)}>
                  {showGuide ? "Hide Guide" : "Face Guide"}
                </Button>
                <Button size="sm" variant="outline" onClick={undo} disabled={historyIndex <= 0}>↩ Undo</Button>
                <Button size="sm" variant="outline" onClick={redo} disabled={historyIndex >= history.length - 1}>↪ Redo</Button>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              <Button onClick={() => download("image/jpeg")}>
                <Download className="mr-2 h-4 w-4" /> Download JPG
              </Button>
              <Button variant="secondary" onClick={() => download("image/png")}>
                <ImageDown className="mr-2 h-4 w-4" /> Download PNG
              </Button>
              <div className="flex gap-1">
                <Select value={printPageSize} onValueChange={setPrintPageSize}>
                  <SelectTrigger className="flex-1 h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRINT_PAGE_SIZES.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={downloadSheet} className="px-3 shrink-0" title="Print sheet">
                  <Printer className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {selectedCloth && (
              <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                <p className="text-sm font-semibold">👕 Clothing Position & Size</p>
                <Knob label="Size" value={clothScale} min={0.3} max={2.0} step={0.01}
                  onChange={setClothScale} format={(v) => `${(v * 100).toFixed(0)}%`} />
                <Knob label="Move Down ↕" value={clothY} min={0.0} max={1.0} step={0.01}
                  onChange={setClothY} format={(v) => `${(v * 100).toFixed(0)}%`} />
                <Knob label="Move Left/Right ↔" value={clothX} min={-0.5} max={0.5} step={0.01}
                  onChange={setClothX} format={(v) => `${v >= 0 ? "+" : ""}${(v * 100).toFixed(0)}%`} />
                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={() => { setClothScale(1.0); setClothY(0.55); setClothX(0.0); }}
                    className="flex-1 text-xs text-muted-foreground underline">
                    Reset position
                  </button>
                  <button type="button" onClick={() => setSelectedCloth(null)}
                    className="flex-1 text-xs text-red-400 underline">
                    Remove clothing
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      <div className="space-y-4">
        <Card className="p-4">
          <p className="mb-3 text-sm font-semibold">1. Size</p>
          <Tabs value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="country">Country</TabsTrigger>
              <TabsTrigger value="preset">Preset</TabsTrigger>
              <TabsTrigger value="custom">Custom</TabsTrigger>
            </TabsList>

            <TabsContent value="country" className="space-y-3 pt-3">
              <div>
                <label className="text-xs text-muted-foreground">Country</label>
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Document</label>
                <Select value={specId} onValueChange={setSpecId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {getSpecsFor(country).map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.type.toUpperCase()} · {s.widthMM}×{s.heightMM}mm
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            <TabsContent value="preset" className="space-y-2 pt-3">
              <div className="grid grid-cols-2 gap-2">
                {QUICK_PRESETS.map((p) => (
                  <Button
                    key={p.id}
                    type="button"
                    size="sm"
                    variant={presetId === p.id ? "default" : "outline"}
                    onClick={() => setPresetId(p.id)}
                    className="h-auto whitespace-normal py-2 text-xs"
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="custom" className="space-y-3 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-muted-foreground">Width</label>
                  <Input
                    type="number"
                    min={1}
                    step="any"
                    value={customW}
                    onChange={(e) => onCustomWChange(parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Height</label>
                  <Input
                    type="number"
                    min={1}
                    step="any"
                    value={customH}
                    onChange={(e) => onCustomHChange(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-muted-foreground">Unit</label>
                  <Select value={unit} onValueChange={(v) => setUnit(v as Unit)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="px">Pixels</SelectItem>
                      <SelectItem value="mm">Millimeters</SelectItem>
                      <SelectItem value="cm">Centimeters</SelectItem>
                      <SelectItem value="in">Inches</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Resolution</label>
                  <Select value={String(dpi)} onValueChange={(v) => setDpi(parseInt(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="300">300 DPI</SelectItem>
                      <SelectItem value="600">600 DPI</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant={lockAspect ? "default" : "outline"}
                onClick={() => { aspectRef.current = customW / customH; setLockAspect((v) => !v); }}
                className="w-full"
              >
                {lockAspect ? <Lock className="mr-2 h-4 w-4" /> : <Unlock className="mr-2 h-4 w-4" />}
                {lockAspect ? "Aspect ratio locked" : "Lock aspect ratio"}
              </Button>
              <p className="text-xs text-muted-foreground">
                Output: {spec.widthPx}×{spec.heightPx}px
              </p>
            </TabsContent>
          </Tabs>
          <p className="mt-2 text-xs text-muted-foreground">{spec.notes}</p>
        </Card>

        <Card className="p-4">
          <p className="mb-3 text-sm font-semibold">2. Background</p>
          <div className="grid grid-cols-4 gap-2">
            {BG_PRESETS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBgColor(b.color)}
                title={b.label}
                className={`h-9 rounded-md border-2 transition ${bgColor === b.color ? "border-primary" : "border-border"}`}
                style={{ background: b.color }}
                aria-label={b.label}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Custom</label>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="h-8 w-12 cursor-pointer rounded border border-border"
            />
            <Input
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="h-8 flex-1 font-mono text-xs"
            />
          </div>
          <Button
            onClick={handleRemoveBg}
            disabled={!workImg || !!processing}
            className="mt-3 w-full"
            variant={bgRemoved ? "outline" : "default"}
          >
            <Sparkles className="mr-2 h-4 w-4" />
            {bgRemoved ? "Re-run background removal" : "Remove background"}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            AI runs locally. First time takes ~15s to download the model. Without removal, the color shows behind margins only.
          </p>
        </Card>

        <Card className="p-4">
          <Tabs defaultValue="frame">
            <p className="mb-3 text-sm font-semibold">3. Adjust</p>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="frame">Frame</TabsTrigger>
              <TabsTrigger value="color">Color</TabsTrigger>
            </TabsList>
            <TabsContent value="frame" className="space-y-4 pt-3">
              <Knob label="Zoom" value={adj.zoom} min={0.5} max={2} step={0.01}
                onChange={(v) => { const next = { ...adj, zoom: v }; setAdj(next); pushHistory(next); }} format={(v) => `${v.toFixed(2)}×`} />
              <Knob label="Horizontal" value={adj.offsetX} min={-0.3} max={0.3} step={0.005}
                onChange={(v) => { const next = { ...adj, offsetX: v }; setAdj(next); pushHistory(next); }} format={(v) => v.toFixed(2)} />
              <Knob label="Vertical" value={adj.offsetY} min={-0.3} max={0.3} step={0.005}
                onChange={(v) => { const next = { ...adj, offsetY: v }; setAdj(next); pushHistory(next); }} format={(v) => v.toFixed(2)} />
              <Knob label="Rotation" value={adj.rotation ?? 0} min={-45} max={45} step={0.5}
                onChange={(v) => { const next = { ...adj, rotation: v }; setAdj(next); pushHistory(next); }} format={(v) => `${v.toFixed(1)}°`} />
            </TabsContent>
            <TabsContent value="color" className="space-y-4 pt-3">
              <Knob label="Brightness" value={adj.brightness} min={-50} max={50} step={1}
                onChange={(v) => { const next = { ...adj, brightness: v }; setAdj(next); pushHistory(next); }} format={(v) => `${v}`} />
              <Knob label="Contrast" value={adj.contrast} min={-50} max={50} step={1}
                onChange={(v) => { const next = { ...adj, contrast: v }; setAdj(next); pushHistory(next); }} format={(v) => `${v}`} />
              <Knob label="Saturation" value={adj.saturation} min={-100} max={100} step={1}
                onChange={(v) => { const next = { ...adj, saturation: v }; setAdj(next); pushHistory(next); }} format={(v) => `${v}`} />
              <Knob label="Sharpness" value={adj.sharpness ?? 0} min={0} max={10} step={0.5}
                onChange={(v) => { const next = { ...adj, sharpness: v }; setAdj(next); pushHistory(next); }} format={(v) => `${v.toFixed(1)}`} />
            </TabsContent>
          </Tabs>
          <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={reset}>
            <RefreshCw className="mr-2 h-4 w-4" /> Reset adjustments
          </Button>
        </Card>

        <Card className="p-4">
          <p className="mb-3 text-sm font-semibold">4. Clothing (Optional)</p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setSelectedCloth(null)}
              className={`flex flex-col items-center justify-center rounded-lg border-2 p-2 text-xs transition ${selectedCloth === null ? "border-primary bg-primary/10" : "border-border"}`}
            >
              <span className="text-lg">👤</span>
              <span className="mt-1">None</span>
            </button>
            {CLOTHING_OPTIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCloth(c.src)}
                className={`overflow-hidden rounded-lg border-2 transition ${selectedCloth === c.src ? "border-primary" : "border-border"}`}
              >
                <img src={c.src} alt={c.label} className="h-16 w-full object-cover" />
              </button>
            ))}
          </div>
        </Card>
      </div>

      {processing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm">
          <Card className="flex flex-col items-center gap-3 p-6">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm font-medium">{processing}</p>
          </Card>
        </div>
      )}
    </div>
  );
}

function Knob({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">{format(value)}</span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={(v) => onChange(v[0])} />
    </div>
  );
}
