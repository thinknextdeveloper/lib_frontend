"use client";

import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/index";
import {
  fetchReminderInit,
  fetchReminderList,
  sendReminders,
  type ReminderRow,
} from "@/store/slices/bookReminderSlice";

const selCls =
  "rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500 disabled:opacity-50";

export default function BookReminderPage() {
  const dispatch = useDispatch<AppDispatch>();
  const { colleges, routes, loading, sending } = useSelector(
    (s: RootState) => (s as any).bookReminder
  ) as { colleges: string[]; routes: string[]; loading: boolean; sending: boolean };

  const [college, setCollege] = useState("");
  const [route, setRoute] = useState("");
  const [rows, setRows] = useState<ReminderRow[]>([]);
  const [returnDate, setReturnDate] = useState("");
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const seq = useRef(0); // ignore out-of-date responses when the college changes quickly

  useEffect(() => {
    dispatch(fetchReminderInit());
  }, [dispatch]);

  // legacy showData
  const onCollegeChange = async (value: string) => {
    setCollege(value);
    setMsg(null);
    const id = ++seq.current;
    if (!value) {
      setRows([]);
      setReturnDate("");
      return;
    }
    const r = await dispatch(fetchReminderList(value));
    if (id !== seq.current) return;
    if (!fetchReminderList.fulfilled.match(r)) {
      setRows([]);
      return setMsg({ text: String(r.payload || "Request failed"), error: true });
    }
    setRows(r.payload.rows);
    setReturnDate(r.payload.returnDate);
  };

  const handleSend = async () => {
    setMsg(null);
    if (!college) return setMsg({ text: "Select College Name", error: true });
    if (!route) return setMsg({ text: "Please specify Route", error: true });
    if (!rows.length) return setMsg({ text: "No record found to send SMS.", error: true });

    if (!window.confirm(`Send return-date reminder SMS to ${rows.length} record(s)?`)) return;

    const r = await dispatch(sendReminders({ college, route }));
    if (!sendReminders.fulfilled.match(r)) {
      return setMsg({ text: String(r.payload || "Request failed"), error: true });
    }
    const { message, failed, skipped } = r.payload;
    const extra = skipped > 0 ? ` (${skipped} skipped: no valid mobile no.)` : "";
    setMsg({ text: message + extra, error: failed > 0 });
  };

  return (
    <div className="p-6">
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="text-sm text-slate-300">College Name</label>
        <select
          value={college}
          onChange={(e) => onCollegeChange(e.target.value)}
          className={`${selCls} w-80`}
        >
          <option value="">Select</option>
          {colleges.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <label className="text-sm text-slate-300">Select Route :</label>
        <select
          value={route}
          onChange={(e) => setRoute(e.target.value)}
          className={`${selCls} w-44`}
        >
          <option value="">Select</option>
          {routes.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <button
          onClick={handleSend}
          disabled={sending || loading || !rows.length}
          className="w-24 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </div>

      {returnDate && (
        <p className="mb-2 text-sm text-slate-400">
          Books due back on <span className="text-slate-200">{returnDate}</span> ({rows.length} record
          {rows.length === 1 ? "" : "s"})
        </p>
      )}

      {msg && (
        <p className={`mb-3 text-sm ${msg.error ? "text-red-400" : "text-green-400"}`}>{msg.text}</p>
      )}

      <div className="max-h-[32rem] max-w-5xl overflow-auto rounded-lg border border-slate-700 bg-slate-900/60">
        <table className="w-full text-sm text-slate-200">
          <thead className="sticky top-0 bg-slate-800 text-left text-slate-300">
            <tr>
              {["ID No", "Student Name", "Mobile No", "Accession No", "Title", "Author"].map((h) => (
                <th key={h} className="px-3 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={`${r.idNo}-${r.accessionNo}-${i}`} className="border-t border-slate-800">
                <td className="px-3 py-1.5">{r.idNo}</td>
                <td className="px-3 py-1.5">{r.studentName}</td>
                <td className="px-3 py-1.5">{r.mobileNo}</td>
                <td className="px-3 py-1.5">{r.accessionNo}</td>
                <td className="px-3 py-1.5">{r.title}</td>
                <td className="px-3 py-1.5">{r.author}</td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                  {loading
                    ? "Loading..."
                    : college
                    ? "No books are due back tomorrow for this college"
                    : "Select a college to see books due back tomorrow"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}