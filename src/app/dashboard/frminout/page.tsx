"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/index";
import {
  scanAccession,
  searchGateEntries,
  type GateBook,
  type GateEntry,
  type GateIssue,
} from "@/store/slices/libGateAdminSlice";

const todayStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// replaces the legacy Beep.wav for "Not Issued"
const beep = () => {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    osc.frequency.value = 800;
    osc.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
    }, 250);
  } catch {
    /* sound is optional */
  }
};

const roCls =
  "w-full rounded border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-sm text-slate-100 outline-none";
const inCls =
  "rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500";

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <label className="w-28 shrink-0 text-sm text-slate-300">{label}</label>
      <input readOnly value={value} className={roCls} />
    </div>
  );
}

export default function LibGateAdminPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { scanning, searching } = useSelector(
    (s: RootState) => (s as any).libGateAdmin
  ) as { scanning: boolean; searching: boolean };

  const accRef = useRef<HTMLInputElement>(null);

  const [accession, setAccession] = useState("");
  const [book, setBook] = useState<GateBook | null>(null);
  const [issue, setIssue] = useState<GateIssue | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [entries, setEntries] = useState<GateEntry[]>([]);

  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState(todayStr());
  const [idSearch, setIdSearch] = useState("");
  const [accSearch, setAccSearch] = useState("");

  useEffect(() => {
    accRef.current?.focus();
  }, []);

  // legacy clearAll()
  const clearDetails = () => {
    setBook(null);
    setIssue(null);
    setPhoto(null);
    setStatus("");
    setMsg(null);
  };

  const handleGo = async () => {
    const value = accession.trim();
    if (!value) {
      setMsg({ text: "Enter Accession No.", error: true });
      return;
    }
    setAccession(""); // clear right away so a scanner can send the next code
    setMsg(null);

    const r = await dispatch(scanAccession(value));
    if (!scanAccession.fulfilled.match(r)) {
      setMsg({ text: String(r.payload || "Request failed"), error: true });
      accRef.current?.focus();
      return;
    }

    const d = r.payload;
    if (!d.found || !d.book) {
      clearDetails();
      setMsg({ text: "No Record Found", error: true });
      setAccession((cur) => cur || value); // legacy keeps the number when nothing is found
      accRef.current?.focus();
      return;
    }

    setBook(d.book);
    if (d.issued && d.issue) {
      setIssue(d.issue);
      setPhoto(d.photo ?? null);
      setStatus("Book Status : 'Issued'");
      if (d.entries) setEntries(d.entries);
      setMsg({ text: "Saved Successfully", error: false });
    } else {
      beep();
      setIssue(null);
      setPhoto(null);
      setStatus("Book Status : 'Not Issued'");
    }
    accRef.current?.focus();
  };

  const onAccessionKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleGo();
    } else if (e.key === "Backspace") {
      clearDetails(); // legacy: Backspace wipes the detail panels
    }
  };

  const handleReset = () => {
    setAccession("");
    clearDetails();
    accRef.current?.focus();
  };

  const handleSearch = async () => {
    setMsg(null);
    if (from > to) return setMsg({ text: "From date cannot be after To date", error: true });
    const r = await dispatch(
      searchGateEntries({ from, to, idNo: idSearch.trim(), accessionNo: accSearch.trim() })
    );
    if (!searchGateEntries.fulfilled.match(r)) {
      return setMsg({ text: String(r.payload || "Request failed"), error: true });
    }
    setEntries(r.payload);
  };

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSearch();
  };

  return (
    <div className="p-6">
      {/* top: accession input + photo */}
      <div className="flex max-w-5xl flex-col gap-6 md:flex-row md:items-start">
        <div className="flex-1 space-y-4">
          <div
            className={`min-h-[2rem] rounded px-3 py-1.5 text-sm font-medium ${
              status ? "bg-slate-800 text-amber-300" : "bg-transparent"
            }`}
          >
            {status}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="w-28 text-sm text-slate-300">Accession No.</label>
            <input
              ref={accRef}
              value={accession}
              onChange={(e) => setAccession(e.target.value.replace(/\D/g, ""))}
              onKeyDown={onAccessionKeyDown}
              inputMode="numeric"
              autoComplete="off"
              className={`${inCls} w-72`}
            />
            <button
              onClick={() => router.back()}
              className="rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
            >
              Close
            </button>
          </div>

          <div className="flex gap-3 pl-32">
            <button
              onClick={handleGo}
              disabled={scanning}
              className="w-24 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
            >
              Go
            </button>
            <button
              onClick={handleReset}
              className="w-24 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
            >
              Reset
            </button>
          </div>

          {msg && (
            <p className={`text-sm ${msg.error ? "text-red-400" : "text-green-400"}`}>{msg.text}</p>
          )}
        </div>

        <div className="flex h-44 w-36 shrink-0 items-center justify-center overflow-hidden rounded border border-slate-600 bg-slate-800">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Student / staff" className="h-full w-full object-cover" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-24 w-24 text-slate-500" fill="currentColor">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z" />
            </svg>
          )}
        </div>
      </div>

      {/* details */}
      <div className="mt-6 grid max-w-5xl gap-6 md:grid-cols-2">
        <fieldset className="rounded-lg border border-slate-700 bg-slate-900/60 p-5">
          <legend className="px-2 text-sm font-medium text-slate-300">Book Detail</legend>
          <div className="space-y-3">
            <ReadOnly label="College Name" value={book?.college ?? ""} />
            <ReadOnly label="Accession No." value={book?.accessionNo ?? ""} />
            <ReadOnly label="Title" value={book?.title ?? ""} />
            <ReadOnly label="Author" value={book?.author ?? ""} />
            <ReadOnly label="Category" value={book?.category ?? ""} />
            <ReadOnly label="Location" value={book?.location ?? ""} />
          </div>
        </fieldset>

        <fieldset className="rounded-lg border border-slate-700 bg-slate-900/60 p-5">
          <legend className="px-2 text-sm font-medium text-slate-300">Book Issue Detail</legend>
          <div className="space-y-3">
            <ReadOnly label="ID No." value={issue?.idNo ?? ""} />
            <ReadOnly label="Name" value={issue?.name ?? ""} />
            <ReadOnly label="Course" value={issue?.course ?? ""} />
            <ReadOnly label="Date of Issue" value={issue?.issueDate ?? ""} />
            <ReadOnly label="Last Return Date" value={issue?.lastReturnDate ?? ""} />
          </div>
        </fieldset>
      </div>

      {/* search */}
      <fieldset className="mt-6 max-w-5xl rounded-lg border border-slate-700 bg-slate-900/60 p-4">
        <legend className="px-2 text-sm font-medium text-slate-300">Search</legend>
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm text-slate-300">From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inCls} />
          <label className="text-sm text-slate-300">To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inCls} />
          <label className="text-sm text-slate-300">ID No.</label>
          <input
            value={idSearch}
            onChange={(e) => setIdSearch(e.target.value.replace(/\D/g, ""))}
            onKeyDown={onSearchKey}
            inputMode="numeric"
            className={`${inCls} w-40`}
          />
          <label className="text-sm text-slate-300">Accession No.</label>
          <input
            value={accSearch}
            onChange={(e) => setAccSearch(e.target.value.replace(/\D/g, ""))}
            onKeyDown={onSearchKey}
            inputMode="numeric"
            className={`${inCls} w-36`}
          />
          <button
            onClick={handleSearch}
            disabled={searching}
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
          >
            Search
          </button>
        </div>
      </fieldset>

      {/* grid */}
      <div className="mt-4 max-h-96 max-w-5xl overflow-auto rounded-lg border border-slate-700 bg-slate-900/60">
        <table className="w-full text-sm text-slate-200">
          <thead className="sticky top-0 bg-slate-800 text-left text-slate-300">
            <tr>
              {["Date", "Time", "ID No", "Person Name", "Accession No", "Purpose", "Gate Entry"].map((h) => (
                <th key={h} className="px-3 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {entries.map((e, i) => (
              <tr key={`${e.dateEntry}-${e.time}-${e.accessionNo}-${i}`} className="border-t border-slate-800">
                <td className="px-3 py-1.5">{e.dateEntry}</td>
                <td className="px-3 py-1.5">{e.time}</td>
                <td className="px-3 py-1.5">{e.idNo}</td>
                <td className="px-3 py-1.5">{e.personName}</td>
                <td className="px-3 py-1.5">{e.accessionNo}</td>
                <td className="px-3 py-1.5">{e.purpose}</td>
                <td className="px-3 py-1.5">{e.gateEntry}</td>
              </tr>
            ))}
            {!entries.length && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-slate-500">
                  No entries to show
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}