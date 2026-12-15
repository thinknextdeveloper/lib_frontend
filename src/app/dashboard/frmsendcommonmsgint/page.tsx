"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/index";
import {
  fetchSmsInit,
  fetchSmsStaff,
  openSavedState,
  saveSavedState,
  deleteSavedState,
  sendBatch,
  clearRows,
  clearMessages,
} from "@/store/slices/staffSmsSlice";

const CHUNK = 10;

const inputCls =
  "w-full rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500 disabled:opacity-50";
const btnCls =
  "w-28 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40";
const primaryBtn =
  "w-28 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40";
const smallBtn =
  "rounded bg-slate-700 px-4 py-1.5 text-sm text-white hover:bg-slate-600 disabled:opacity-40";

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #sms-grid, #sms-grid * { visibility: visible !important; color: #000 !important; background: #fff !important; }
  #sms-grid { position: absolute; left: 0; top: 0; width: 100%; max-height: none !important; overflow: visible !important; }
}
`;

const fmtDate = (v: string | null) => {
  if (!v) return "";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "" : d.toLocaleString();
};

export default function SendStaffMessagePage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { colleges, names, defaultRoute, rows, loading, saving, message: sliceMsg, error } =
    useSelector((s: RootState) => s.staffSms);

  const [saveName, setSaveName] = useState("");
  const [openName, setOpenName] = useState("");
  const [college, setCollege] = useState("");
  const [route, setRoute] = useState("");
  const [text, setText] = useState("");
  const [localErr, setLocalErr] = useState("");
  const [info, setInfo] = useState("");
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  useEffect(() => {
    dispatch(fetchSmsInit());
  }, [dispatch]);

  useEffect(() => {
    if (defaultRoute && !route) setRoute(defaultRoute);
  }, [defaultRoute, route]);

  const resetNotes = () => {
    setLocalErr("");
    setInfo("");
    dispatch(clearMessages());
  };

  /* ---------- Display ---------- */
  const handleDisplay = () => {
    resetNotes();
    if (!college) return setLocalErr("Select College Name");
    dispatch(fetchSmsStaff(college));
  };

  /* ---------- Save ---------- */
  const handleSave = async () => {
    resetNotes();
    if (!saveName.trim()) return setLocalErr("Please enter a name to save");
    if (!rows.length) return setLocalErr("Nothing to save");

    let r = await dispatch(
      saveSavedState({ name: saveName.trim(), message: text, rows })
    );
    if (saveSavedState.rejected.match(r)) {
      const p = r.payload as { message: string; exists: boolean } | undefined;
      if (p?.exists && window.confirm("This name already exists. Replace it?")) {
        r = await dispatch(
          saveSavedState({ name: saveName.trim(), message: text, rows, overwrite: true })
        );
      }
    }
  };

  /* ---------- Open / Delete ---------- */
  const handleOpen = async () => {
    resetNotes();
    if (!openName) return setLocalErr("Select a saved name");
    const r = await dispatch(openSavedState(openName));
    if (openSavedState.fulfilled.match(r)) setText(r.payload.message);
  };

  const handleDelete = async () => {
    resetNotes();
    if (!openName) return;
    if (!window.confirm(`Delete the saved list "${openName}"?`)) return;
    const r = await dispatch(deleteSavedState(openName));
    if (deleteSavedState.fulfilled.match(r)) setOpenName("");
  };

  /* ---------- Send ---------- */
  const handleSend = async () => {
    resetNotes();
    if (!text.trim()) return setLocalErr("Please write some message to send");
    if (!college) return setLocalErr("Select College Name");

    // legacy: rows that already have a Sent value are skipped; failed ones can be retried
    const pending = rows.filter((r) => r.operation !== "True" && r.mobileNo);
    if (!pending.length) return setInfo("No pending messages to send");

    setSending(true);
    setProgress({ done: 0, total: pending.length });

    let sent = 0;
    let failed = 0;
    for (let i = 0; i < pending.length; i += CHUNK) {
      const chunk = pending.slice(i, i + CHUNK);
      const r = await dispatch(
        sendBatch({ college, message: text.trim(), route, idNos: chunk.map((c) => c.idNo) })
      );
      if (sendBatch.rejected.match(r)) {
        setLocalErr((r.payload as string) || "Request failed");
        break;
      }
      for (const x of r.payload) (x.sent ? sent++ : failed++);
      setProgress({ done: Math.min(i + CHUNK, pending.length), total: pending.length });
    }
    setSending(false);
    setInfo(`Messages sent: ${sent}${failed ? `, failed: ${failed} (you can send again to retry)` : ""}`);
  };

  const shownError = localErr || error;
  const shownInfo = info || sliceMsg;

  return (
    <div className="p-6">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-[640px] flex-1 space-y-4">
          {/* save / open */}
          <div className="grid gap-4 md:grid-cols-2">
            <fieldset className="space-y-3 rounded-lg border border-slate-700 bg-slate-900/60 p-4">
              <input
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Save as..."
                className={inputCls}
              />
              <div className="flex justify-center">
                <button onClick={handleSave} disabled={saving || sending} className={smallBtn}>
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </fieldset>

            <fieldset className="space-y-3 rounded-lg border border-slate-700 bg-slate-900/60 p-4">
              <select value={openName} onChange={(e) => setOpenName(e.target.value)} className={inputCls}>
                <option value="">Select saved list</option>
                {names.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <div className="flex justify-center gap-3">
                <button onClick={handleOpen} disabled={loading || sending} className={smallBtn}>
                  Open
                </button>
                <button onClick={handleDelete} disabled={loading || sending} className={smallBtn}>
                  Delete
                </button>
              </div>
            </fieldset>
          </div>

          {/* college / route / message */}
          <fieldset className="space-y-3 rounded-lg border border-slate-700 bg-slate-900/60 p-4">
            <div className="flex items-center gap-4">
              <label className="w-28 shrink-0 text-sm text-slate-300">College Name</label>
              <select value={college} onChange={(e) => setCollege(e.target.value)} className={inputCls}>
                <option value="">Select</option>
                {colleges.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-4">
              <label className="w-28 shrink-0 text-sm text-slate-300">Route</label>
              <input
                value={route}
                onChange={(e) => setRoute(e.target.value)}
                className={`${inputCls} max-w-xs`}
              />
            </div>
            <div className="flex items-start gap-4">
              <label className="w-28 shrink-0 pt-2 text-sm text-slate-300">Message</label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                maxLength={1000}
                className={inputCls}
              />
            </div>
          </fieldset>
        </div>

        {/* actions */}
        <div className="flex gap-3 md:flex-col">
          <button onClick={handleDisplay} disabled={loading || sending} className={primaryBtn}>
            {loading ? "Loading..." : "Display"}
          </button>
          <button onClick={handleSend} disabled={sending || loading || !rows.length} className={primaryBtn}>
            {sending ? "Sending..." : "Send"}
          </button>
          <button onClick={() => window.print()} disabled={!rows.length} className={btnCls}>
            Print
          </button>
          <button
            onClick={() => {
              dispatch(clearRows());
              router.back();
            }}
            className={btnCls}
          >
            Close
          </button>
        </div>
      </div>

      {shownError && <p className="mt-4 text-sm text-red-400">{shownError}</p>}
      {shownInfo && !shownError && <p className="mt-4 text-sm text-green-400">{shownInfo}</p>}

      {sending && (
        <div className="mt-3 max-w-3xl">
          <div className="h-2 overflow-hidden rounded bg-slate-800">
            <div
              className="h-full bg-blue-500 transition-all"
              style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {progress.done} of {progress.total}
          </p>
        </div>
      )}

      {/* grid */}
      <div id="sms-grid" className="mt-4 max-h-[420px] max-w-5xl overflow-auto rounded border border-slate-700 bg-slate-900/60">
        <table className="w-full text-left text-sm text-slate-200">
          <thead className="sticky top-0 bg-slate-800 text-slate-300">
            <tr>
              {["IDNo", "Name", "MobileNo", "Designation", "Address", "Sent", "Message ID", "Date Time"].map(
                (h) => (
                  <th key={h} className="whitespace-nowrap px-3 py-2 font-medium">
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3 py-10 text-center text-slate-500">
                  No records
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.idNo} className="border-t border-slate-800">
                  <td className="px-3 py-1.5">{r.idNo}</td>
                  <td className="px-3 py-1.5">{r.name}</td>
                  <td className="px-3 py-1.5">{r.mobileNo}</td>
                  <td className="px-3 py-1.5">{r.designation}</td>
                  <td className="px-3 py-1.5">{r.address}</td>
                  <td className="px-3 py-1.5">{r.operation}</td>
                  <td className="px-3 py-1.5">{r.delivered}</td>
                  <td className="whitespace-nowrap px-3 py-1.5">{fmtDate(r.dateTime)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {rows.length > 0 && <p className="mt-2 text-sm text-slate-300">Total Records : {rows.length}</p>}
    </div>
  );
}