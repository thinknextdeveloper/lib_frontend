"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/store";
import {
  lookupPerson,
  savePhoto,
  fetchCard,
  resetWebcam,
  clearMessages,
  clearCard,
  type IdCard,
} from "@/store/slices/webcamSlice";

const inputCls =
  "w-full rounded border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-sm text-slate-200";
const btnCls =
  "rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40";
const primaryBtn =
  "rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40";

const RESOLUTIONS = ["640x480", "1280x720", "1920x1080"];
const BOX = 250; // crop / preview box size in px

/* ---------- Code 39 barcode (replaces the *ID* barcode font of the Crystal report) ---------- */
const C39: Record<string, string> = {
  "0": "000110100", "1": "100100001", "2": "001100001", "3": "101100000",
  "4": "000110001", "5": "100110000", "6": "001110000", "7": "000100101",
  "8": "100100100", "9": "001100100", "*": "010010100",
};

function Code39({ value }: { value: string }) {
  const text = `*${value}*`;
  const narrow = 1;
  const wide = 2.5;
  let x = 0;
  const bars: JSX.Element[] = [];
  for (const ch of text) {
    const p = C39[ch];
    if (!p) continue;
    for (let i = 0; i < 9; i++) {
      const w = p[i] === "1" ? wide : narrow;
      if (i % 2 === 0) bars.push(<rect key={`${x}-${i}`} x={x} y={0} width={w} height={30} fill="#000" />);
      x += w;
    }
    x += narrow; // gap between characters
  }
  return (
    <svg viewBox={`0 0 ${x} 30`} preserveAspectRatio="none" style={{ width: "100%", height: "9mm" }}>
      {bars}
    </svg>
  );
}

const PRINT_CSS = `
.id-card{width:54mm;height:85.6mm;box-sizing:border-box;background:#fff;color:#000;border:1px solid #999;
  padding:3mm;font-family:Arial,Helvetica,sans-serif;font-size:7.5pt;line-height:1.25;display:flex;flex-direction:column;align-items:center}
.id-card h3{margin:0;font-size:9pt;text-align:center}
.id-card .addr{font-size:7pt;text-align:center;margin-bottom:2mm}
.id-card .photo{width:24mm;height:28mm;border:1px solid #666;object-fit:cover;margin-bottom:2mm}
.id-card .row{width:100%;display:flex;gap:1mm}
.id-card .row b{min-width:15mm}
.id-card .bar{width:100%;margin-top:auto}
.id-card .bar-text{text-align:center;font-size:7pt;letter-spacing:1px}
@page{size:54mm 85.6mm;margin:0}
@media print{
  body *{visibility:hidden!important}
  #id-card,#id-card *{visibility:visible!important}
  #id-card{position:fixed;left:0;top:0;border:none}
}
`;

function IdCardView({ card }: { card: IdCard }) {
  return (
    <div id="id-card" className="id-card">
      <h3>{card.collegeName}</h3>
      <div className="addr">{card.address}</div>
      {card.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={card.photo} alt="" className="photo" />
      ) : (
        <div className="photo" />
      )}
      <div className="row"><b>Name</b><span>{card.studentName}</span></div>
      <div className="row"><b>ID No.</b><span>{card.idNo}</span></div>
      <div className="row"><b>Course</b><span>{card.course}</span></div>
      <div className="row"><b>Batch</b><span>{card.batch}</span></div>
      <div className="row"><b>Father</b><span>{card.fatherName}</span></div>
      <div className="row"><b>Mobile</b><span>{card.mobile}</span></div>
      <div className="row"><b>Address</b><span>{card.permanentAddress}</span></div>
      <div className="bar">
        <Code39 value={card.idNo} />
        <div className="bar-text">*{card.idNo}*</div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <label className="w-24 shrink-0 text-sm text-slate-300">{label}</label>
      <input readOnly value={value} className={inputCls} />
    </div>
  );
}

export default function WebCamPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { person, card, loading, saving, message, error } = useSelector(
    (s: RootState) => s.webcam
  );

  const [idNo, setIdNo] = useState("");
  const [localErr, setLocalErr] = useState("");

  const [camOn, setCamOn] = useState(false);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [resolution, setResolution] = useState("640x480");
  const [formatOpen, setFormatOpen] = useState(false);

  const [captured, setCaptured] = useState<string | null>(null); // full frame shown in the crop box
  const [cropped, setCropped] = useState<string | null>(null); // result shown in the preview box
  const [saveImageDisabled, setSaveImageDisabled] = useState(false); // legacy: off after Save Image
  const [saveCropEnabled, setSaveCropEnabled] = useState(false); // legacy Button1

  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [autoPrint, setAutoPrint] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const capImgRef = useRef<HTMLImageElement>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  const isStaff = person?.kind === "staff";

  /* ---------------- camera ---------------- */
  const stopCam = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCamOn(false);
  };

  const startCam = async (devId: string = deviceId, res: string = resolution) => {
    setLocalErr("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setLocalErr("Camera is not available (use localhost or HTTPS)");
      return;
    }
    stopCam();
    try {
      const [w, h] = res.split("x").map(Number);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: w },
          height: { ideal: h },
          ...(devId ? { deviceId: { exact: devId } } : {}),
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCamOn(true);
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list.filter((d) => d.kind === "videoinput"));
    } catch (e: any) {
      setLocalErr(
        e?.name === "NotAllowedError" ? "Camera permission was denied" : "Unable to start the camera"
      );
    }
  };

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  /* ---------------- display ---------------- */
  const handleDisplay = async () => {
    setLocalErr("");
    dispatch(clearMessages());
    const id = idNo.trim();
    if (!id) return setLocalErr("Please specify ID No");
    if (!/^\d+$/.test(id)) return setLocalErr("Enter Numeric ID NO.");
    if (id.length !== 6 && id.length !== 10) return setLocalErr("ID No does not exist");
    dispatch(lookupPerson(id));
  };

  /* ---------------- save image (capture) ---------------- */
  const handleSaveImage = async () => {
    setLocalErr("");
    dispatch(clearMessages());
    const id = idNo.trim();
    if (!id) return setLocalErr("Please give ID No. to file");

    const v = videoRef.current;
    if (!camOn || !v || !v.videoWidth) {
      return setLocalErr("No Image found to be saved for ID No." + id);
    }
    if (
      person?.hasPhoto &&
      !window.confirm(`Image is already exists for ${id}. Are you sure to Replace Image?`)
    ) {
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")!.drawImage(v, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);

    const r = await dispatch(savePhoto({ idNo: id, image: dataUrl }));
    if (savePhoto.fulfilled.match(r)) {
      setCaptured(dataUrl);
      setCropped(dataUrl);
      setSaveImageDisabled(true);
      setSaveCropEnabled(true);
      stopCam(); // legacy closes the preview after capturing
    }
  };

  /* ---------------- crop (legacy crobPictureBox mouse handlers) ---------------- */
  const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

  const onCropDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!captured || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    dragStart.current = {
      x: clamp(e.clientX - r.left, 0, r.width),
      y: clamp(e.clientY - r.top, 0, r.height),
    };
    setRect({ x: dragStart.current.x, y: dragStart.current.y, w: 0, h: 0 });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onCropMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    const cx = clamp(e.clientX - r.left, 0, r.width);
    const cy = clamp(e.clientY - r.top, 0, r.height);
    const s = dragStart.current;
    setRect({
      x: Math.min(s.x, cx),
      y: Math.min(s.y, cy),
      w: Math.abs(cx - s.x),
      h: Math.abs(cy - s.y),
    });
  };

  const onCropUp = () => {
    const start = dragStart.current;
    dragStart.current = null;
    const img = capImgRef.current;
    const box = boxRef.current;
    if (!start || !rect || !img || !box || rect.w < 2 || rect.h < 2) {
      setRect(null);
      return;
    }
    // map the box rectangle to the original frame so the crop keeps full quality
    const bw = box.clientWidth;
    const bh = box.clientHeight;
    const sx = (rect.x / bw) * img.naturalWidth;
    const sy = (rect.y / bh) * img.naturalHeight;
    const sw = (rect.w / bw) * img.naturalWidth;
    const sh = (rect.h / bh) * img.naturalHeight;

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(sw));
    canvas.height = Math.max(1, Math.round(sh));
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    setCropped(canvas.toDataURL("image/jpeg", 0.92));
    setRect(null);
  };

  /* ---------------- save cropped (legacy Button1) ---------------- */
  const handleSaveCrop = async () => {
    setLocalErr("");
    dispatch(clearMessages());
    const id = idNo.trim();
    if (!id) return setLocalErr("Please give ID No. to file");
    if (!cropped) return setLocalErr("No Image found to be saved for ID No." + id);
    await dispatch(savePhoto({ idNo: id, image: cropped }));
  };

  /* ---------------- reset ---------------- */
  const handleReset = () => {
    stopCam();
    setIdNo("");
    setCaptured(null);
    setCropped(null);
    setRect(null);
    setSaveImageDisabled(false);
    setSaveCropEnabled(false);
    setLocalErr("");
    dispatch(resetWebcam());
    startCam(); // legacy reopens the camera preview
  };

  /* ---------------- print ID / library card ---------------- */
  const openCard = async (print: boolean) => {
    setLocalErr("");
    dispatch(clearMessages());
    const id = idNo.trim();
    if (!id) return setLocalErr("Enter ID NO.");
    if (!/^\d+$/.test(id)) return setLocalErr("Enter Numeric ID NO.");
    const r = await dispatch(fetchCard(id));
    if (fetchCard.fulfilled.match(r)) {
      setAutoPrint(print);
      setCardOpen(true);
    }
  };

  useEffect(() => {
    if (cardOpen && autoPrint && card) {
      const t = setTimeout(() => window.print(), 300);
      setAutoPrint(false);
      return () => clearTimeout(t);
    }
  }, [cardOpen, autoPrint, card]);

  const closeCard = () => {
    setCardOpen(false);
    dispatch(clearCard());
  };

  const shownError = localErr || error;
  const previewSrc = cropped ?? person?.photo ?? null;

  return (
    <div className="p-6">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      <div className="flex flex-wrap items-start gap-6">
        {/* live camera */}
        <div className="h-[255px] w-[310px] overflow-hidden rounded border border-slate-700 bg-slate-900">
          <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
        </div>

        {/* ID + details */}
        <fieldset className="min-w-[560px] flex-1 space-y-3 rounded-lg border border-slate-700 bg-slate-900/60 p-4">
          <div className="flex items-center gap-3">
            <label className="w-24 shrink-0 text-sm text-slate-300">Enter ID No.</label>
            <input
              value={idNo}
              onChange={(e) => setIdNo(e.target.value.replace(/\D/g, "").slice(0, 10))}
              onKeyDown={(e) => e.key === "Enter" && handleDisplay()}
              inputMode="numeric"
              className="w-48 rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm text-slate-100 outline-none focus:border-blue-500"
            />
            <button onClick={handleDisplay} disabled={loading} className={primaryBtn}>
              {loading ? "..." : "Display"}
            </button>
            <button onClick={() => router.back()} className={`${btnCls} ml-auto`}>
              Close
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <Field label="College Name" value={person?.collegeName ?? ""} />
            <Field
              label={isStaff ? "Designation" : "Course"}
              value={(isStaff ? person?.designation : person?.course) ?? ""}
            />
            <Field label="Name" value={person?.name ?? ""} />
            <Field label="Father Name" value={person?.fatherName ?? ""} />
            <Field
              label={isStaff ? "Department" : "Semester"}
              value={(isStaff ? person?.department : person?.semester) ?? ""}
            />
            {!isStaff && <Field label="Batch" value={person?.batch ?? ""} />}
          </div>

          {shownError && <p className="text-sm text-red-400">{shownError}</p>}
          {message && !shownError && <p className="text-sm text-green-400">{message}</p>}
        </fieldset>
      </div>

      {/* camera buttons + print group */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button onClick={() => startCam()} className={btnCls}>
          Start Cam
        </button>
        <button
          onClick={handleSaveCrop}
          disabled={!saveCropEnabled || saving}
          className={btnCls}
          title="Save the cropped image to the database"
        >
          Save Cropped
        </button>
        <button
          onClick={handleSaveImage}
          disabled={saveImageDisabled || saving}
          className={primaryBtn}
        >
          {saving ? "Saving..." : "Save Image"}
        </button>
        <button onClick={stopCam} className={btnCls}>
          Close Cam
        </button>
        <button onClick={() => setFormatOpen((v) => !v)} className={btnCls}>
          Format Cam
        </button>
        <button onClick={handleReset} className={btnCls}>
          Reset
        </button>

        <fieldset className="ml-6 flex gap-3 rounded border border-slate-700 px-3 pb-2 pt-1">
          <legend className="px-1 text-xs font-semibold text-slate-300">Print ID/Library Card</legend>
          <button onClick={() => openCard(false)} className={btnCls}>
            Print Preview
          </button>
          <button onClick={() => openCard(true)} className={btnCls}>
            Print
          </button>
        </fieldset>
      </div>

      {formatOpen && (
        <div className="mt-3 flex max-w-xl flex-wrap items-center gap-3 rounded border border-slate-700 bg-slate-900/70 p-3">
          <label className="text-sm text-slate-300">Camera</label>
          <select
            value={deviceId}
            onChange={(e) => {
              setDeviceId(e.target.value);
              if (camOn) startCam(e.target.value, resolution);
            }}
            className="rounded border border-slate-600 bg-slate-800 px-2 py-1.5 text-sm text-slate-100"
          >
            <option value="">Default</option>
            {devices.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>
                {d.label || `Camera ${i + 1}`}
              </option>
            ))}
          </select>
          <label className="text-sm text-slate-300">Resolution</label>
          <select
            value={resolution}
            onChange={(e) => {
              setResolution(e.target.value);
              if (camOn) startCam(deviceId, e.target.value);
            }}
            className="rounded border border-slate-600 bg-slate-800 px-2 py-1.5 text-sm text-slate-100"
          >
            {RESOLUTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          {devices.length === 0 && (
            <p className="w-full text-xs text-slate-500">
              Start the camera once to list the available devices.
            </p>
          )}
        </div>
      )}

      {/* crop box + preview box */}
      <div className="mt-5 flex flex-wrap gap-12">
        <div>
          <p className="mb-1 text-xs text-slate-400">Drag on the image to crop</p>
          <div
            ref={boxRef}
            onPointerDown={onCropDown}
            onPointerMove={onCropMove}
            onPointerUp={onCropUp}
            style={{ width: BOX, height: BOX, touchAction: "none" }}
            className="relative select-none overflow-hidden rounded border border-slate-700 bg-slate-900"
          >
            {captured && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={capImgRef}
                src={captured}
                alt="Captured"
                draggable={false}
                className="pointer-events-none h-full w-full"
                style={{ objectFit: "fill", cursor: "crosshair" }}
              />
            )}
            {rect && (
              <div
                className="pointer-events-none absolute border border-dashed border-yellow-300"
                style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
              />
            )}
          </div>
        </div>

        <div>
          <p className="mb-1 text-xs text-slate-400">Preview</p>
          <div
            style={{ width: BOX, height: BOX }}
            className="flex items-center justify-center overflow-hidden rounded border border-slate-700 bg-slate-900"
          >
            {previewSrc && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewSrc} alt="Preview" className="max-h-full max-w-full object-contain" />
            )}
          </div>
        </div>
      </div>

      {/* ID card preview / print */}
      {cardOpen && card && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="rounded-lg bg-slate-900 p-5">
            <div className="flex justify-center">
              <IdCardView card={card} />
            </div>
            <div className="mt-4 flex justify-center gap-3">
              <button onClick={() => window.print()} className={primaryBtn}>
                Print
              </button>
              <button onClick={closeCard} className={btnCls}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}