"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/index";
import {
  fetchReceiveInit,
  fetchReceiveList,
  saveReceive,
} from "@/store/slices/receiveNewspaperSlice";

interface GridRow {
  serialNo: number;
  title: string;
  copiesToReceive: number;
  received: string; // kept as text while editing
}

const todayStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export default function ReceiveNewspaperPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { colleges, loading, saving } = useSelector(
    (s: RootState) => (s as any).receiveNewspaper
  ) as { colleges: string[]; loading: boolean; saving: boolean };

  const [college, setCollege] = useState("");
  const [date, setDate] = useState(todayStr());
  const [rows, setRows] = useState<GridRow[]>([]);
  const [saveLabel, setSaveLabel] = useState("Save");
  const [saveDisabled, setSaveDisabled] = useState(true);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const seq = useRef(0); // ignore out-of-date responses when college/date change quickly

  const say = (text: string, error = true) => setMsg({ text, error });

  useEffect(() => {
    dispatch(fetchReceiveInit());
  }, [dispatch]);

  // legacy fnShow
  const load = async (c: string, d: string) => {
    setMsg(null);
    const id = ++seq.current;
    if (!c || !d) {
      setRows([]);
      setSaveDisabled(true);
      return;
    }
    const r = await dispatch(fetchReceiveList({ college: c, date: d }));
    if (id !== seq.current) return;
    if (!fetchReceiveList.fulfilled.match(r)) {
      setRows([]);
      setSaveDisabled(true);
      return say(String(r.payload || "Request failed"));
    }
    setRows(r.payload.rows.map((x) => ({ ...x, received: String(x.received) })));
    setSaveLabel(r.payload.mode === "update" ? "Update" : "Save");
    setSaveDisabled(r.payload.rows.length === 0);
  };

  const onCollegeChange = (v: string) => {
    setCollege(v);
    load(v, date);
  };

  const onDateChange = (v: string) => {
    setDate(v);
    if (!college) {
      setRows([]);
      return say("Select College Name");
    }
    load(college, v);
  };

  const onReceivedChange = (serialNo: number, v: string) => {
    setRows((prev) =>
      prev.map((r) => (r.serialNo === serialNo ? { ...r, received: v.replace(/\D/g, "") } : r))
    );
    setSaveDisabled(false);
    setMsg(null);
  };

  const handleSave = async () => {
    setMsg(null);
    if (!college) return say("Select College Name");
    if (!rows.length) return;
    const r = await dispatch(
      saveReceive({
        college,
        date,
        rows: rows.map((x) => ({ serialNo: x.serialNo, received: x.received })),
      })
    );
    if (!saveReceive.fulfilled.match(r)) return say(String(r.payload || "Request failed"));
    say(r.payload.message, false);
    setSaveLabel("Update");
    setSaveDisabled(true); // legacy: Save disabled after saving
  };

  return (
    <div className="p-6">
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="text-sm text-slate-300">College Name</label>
        <select
          value={college}
          onChange={(e) => onCollegeChange(e.target.value)}
          className="w-80 rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500"
        >
          <option value="">Select</option>
          {colleges.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <label className="text-sm text-slate-300">Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
          className="rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500"
        />

        <div className="flex gap-3 md:ml-8">
          <button
            onClick={handleSave}
            disabled={saving || loading || saveDisabled}
            className="w-24 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saveLabel}
          </button>
          <button
            onClick={() => router.back()}
            className="w-24 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
          >
            Close
          </button>
        </div>
      </div>

      {msg && (
        <p className={`mb-3 text-sm ${msg.error ? "text-red-400" : "text-green-400"}`}>{msg.text}</p>
      )}

      <div className="max-h-[32rem] max-w-4xl overflow-auto rounded-lg border border-slate-700 bg-slate-900/60">
        <table className="w-full text-sm text-slate-200">
          <thead className="sticky top-0 bg-slate-800 text-left text-slate-300">
            <tr>
              <th className="w-24 px-3 py-2 font-medium">Serial No</th>
              <th className="px-3 py-2 font-medium">Title</th>
              <th className="w-40 px-3 py-2 font-medium">Copies To Receive</th>
              <th className="w-40 px-3 py-2 font-medium">Received</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.serialNo} className="border-t border-slate-800">
                <td className="px-3 py-1.5">{r.serialNo}</td>
                <td className="px-3 py-1.5">{r.title}</td>
                <td className="px-3 py-1.5">{r.copiesToReceive}</td>
                <td className="px-3 py-1.5">
                  <input
                    value={r.received}
                    onChange={(e) => onReceivedChange(r.serialNo, e.target.value)}
                    inputMode="numeric"
                    className="w-24 rounded border border-slate-600 bg-slate-800 px-2 py-1 text-sm text-slate-100 outline-none focus:border-blue-500"
                  />
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-slate-500">
                  {loading
                    ? "Loading..."
                    : college
                    ? "No newspapers for this college and date"
                    : "Select a college to see newspapers"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}