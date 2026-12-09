"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface SpineRow {
  CollegeName: string;
  ClassNo: string | null;
  AccessionNo: string | number;
}

interface SpineSheetData {
  mode: "bgiet" | "novajet";
  collegeName: string;
  printCollegeName: string;
  totalRecords: number;
  rows: SpineRow[];
}

const printCss = `
.ps-sheet {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 20px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.ps-sheet-meta {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 700;
  color: #374151;
  margin-bottom: 12px;
  padding-bottom: 6px;
  border-bottom: 1px solid #d1d5db;
}
.ps-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 18px 8px;
}
.ps-grid.novajet {
  gap: 6px 4px;
}
.ps-label {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 4px 3px;
  min-width: 0;
  break-inside: avoid;
  page-break-inside: avoid;
}
.ps-grid.novajet .ps-label {
  height: 20.5mm;
  padding: 2px 3px;
  border: 0.5px dashed #e5e7eb;
}
.ps-clg {
  width: 100%;
  font-size: 9px;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  min-height: 11px;
}
.ps-class {
  font-size: 10px;
  font-weight: 700;
  line-height: 1.3;
  white-space: pre-wrap;
  word-break: break-word;
}
.ps-acc {
  font-size: 10px;
  font-weight: 700;
  line-height: 1.3;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 10mm 6mm;
  }
  body * {
    visibility: hidden !important;
  }
  .ps-no-print {
    display: none !important;
  }
  .ps-sheet,
  .ps-sheet * {
    visibility: visible !important;
  }
  .ps-sheet {
    display: block !important;
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    max-width: none;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
  .ps-sheet-meta {
    display: none !important;
  }
  .ps-grid.novajet .ps-label {
    border: none;
  }
}
`;

export default function FrmPrintSpine() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [printCollegeName, setPrintCollegeName] = useState<string>("");
  const [between, setBetween] = useState<boolean>(false);
  const [fromAcc, setFromAcc] = useState<string>("");
  const [toAcc, setToAcc] = useState<string>("");
  const [accInput, setAccInput] = useState<string>("");
  const [accessionList, setAccessionList] = useState<string[]>([]);

  const [sheet, setSheet] = useState<SpineSheetData | null>(null);
  const [loadingMode, setLoadingMode] = useState<"bgiet" | "novajet" | null>(null);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "" }>({
    text: "",
    type: "",
  });

  useEffect(() => {
    async function fetchColleges() {
      try {
        const res = await reduxApiClient.get("demand-books/colleges");
        let list: string[] = [];
        if (res.success && Array.isArray(res.data?.data)) {
          list = res.data.data;
        }
        if (user?.collegeName && !list.includes(user.collegeName)) {
          list = [user.collegeName, ...list];
        }
        setColleges(list);
      } catch (err) {
        console.error("Failed to load colleges", err);
        if (user?.collegeName) {
          setColleges([user.collegeName]);
        }
      }
    }
    fetchColleges();
  }, [user]);

  const addAccessionToList = () => {
    const trimmed = accInput.trim();
    if (!trimmed) return;
    if (!/^\d+$/.test(trimmed)) {
      setMsg({ text: "Enter numeric Accession No", type: "error" });
      return;
    }
    setMsg({ text: "", type: "" });
    setAccessionList((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setAccInput("");
  };

  const removeAccession = (idx: number) => {
    setAccessionList((prev) => prev.filter((_, i) => i !== idx));
  };

  const runPrint = async (mode: "bgiet" | "novajet") => {
    setSheet(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    if (mode === "bgiet" && !printCollegeName.trim()) {
      setMsg({ text: "Please enter collegename to print", type: "error" });
      return;
    }

    if (accessionList.length === 0 && between) {
      if (!fromAcc.trim()) {
        setMsg({ text: "please enter AssessionNo from", type: "error" });
        return;
      }
      if (!toAcc.trim()) {
        setMsg({ text: "please enter AssessionNo to", type: "error" });
        return;
      }
    }

    setLoadingMode(mode);
    try {
      const res = await reduxApiClient.post("print-spine", {
        collegeName: selectedCollege,
        printCollegeName: printCollegeName.trim(),
        between,
        fromAcc: fromAcc.trim(),
        toAcc: toAcc.trim(),
        accessionList,
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "An error occoured",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data;
      const rows: SpineRow[] = Array.isArray(payload?.rows) ? payload.rows : [];
      if (rows.length === 0) {
        setMsg({ text: "No Record Found", type: "info" });
        return;
      }

      setSheet({
        mode,
        collegeName: payload.collegeName,
        printCollegeName: payload.printCollegeName,
        totalRecords: rows.length,
        rows,
      });
      setAccessionList([]);
      setTimeout(() => window.print(), 300);
    } catch (err: any) {
      console.error("Error printing spine labels:", err);
      setMsg({
        text: err?.message || "An error occoured",
        type: "error",
      });
    } finally {
      setLoadingMode(null);
    }
  };

  const handleToKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (!fromAcc.trim()) {
        setMsg({ text: "please enter AssessionNo from", type: "error" });
        return;
      }
      if (!toAcc.trim()) {
        setMsg({ text: "please enter AssessionNo to", type: "error" });
        return;
      }
      runPrint("bgiet");
    }
  };

  const isBusy = loadingMode !== null;

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="ps-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Print Spine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Print Spine
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print book spine labels (College Name, Class No + Book No, Accession No) in standard or Novajet layout.
          </p>
        </div>

        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm ${
              msg.type === "error"
                ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                : "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
            }`}
          >
            <span>{msg.type === "error" ? "⚠️" : "ℹ️"}</span>
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Print Spine Form Card */}
      <div className="ps-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <fieldset className="rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
          <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
            Print Spine
          </legend>

          {/* College Name */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label
              htmlFor="ps-college"
              className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              College Name
            </label>
            <div className="sm:col-span-9">
              <select
                id="ps-college"
                value={selectedCollege}
                onChange={(e) => {
                  setSelectedCollege(e.target.value);
                  setSheet(null);
                  setMsg({ text: "", type: "" });
                }}
                className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Select">Select</option>
                {colleges.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Print College Name */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label
              htmlFor="ps-print-college"
              className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              Print College Name
            </label>
            <div className="sm:col-span-9">
              <input
                id="ps-print-college"
                type="text"
                value={printCollegeName}
                onChange={(e) => setPrintCollegeName(e.target.value)}
                placeholder="Enter college name to print on spine label"
                className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Between Checkbox + Optional From / To */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <input
                id="ps-between"
                type="checkbox"
                checked={between}
                onChange={(e) => {
                  setBetween(e.target.checked);
                  setMsg({ text: "", type: "" });
                }}
                className="w-4 h-4 accent-blue-600 cursor-pointer"
              />
              <label
                htmlFor="ps-between"
                className="text-sm font-semibold text-gray-800 dark:text-gray-200 cursor-pointer select-none"
              >
                Between
              </label>
            </div>

            {between && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="grid grid-cols-12 gap-2 items-center">
                  <label
                    htmlFor="ps-from"
                    className="col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300"
                  >
                    From
                  </label>
                  <div className="col-span-9">
                    <input
                      id="ps-from"
                      type="text"
                      inputMode="numeric"
                      value={fromAcc}
                      onChange={(e) => setFromAcc(e.target.value.replace(/[^\d.]/g, ""))}
                      placeholder="Accession No From"
                      className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-2 items-center">
                  <label
                    htmlFor="ps-to"
                    className="col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300"
                  >
                    To
                  </label>
                  <div className="col-span-9">
                    <input
                      id="ps-to"
                      type="text"
                      inputMode="numeric"
                      value={toAcc}
                      onChange={(e) => setToAcc(e.target.value.replace(/[^\d.]/g, ""))}
                      onKeyDown={handleToKeyDown}
                      placeholder="Accession No To (Enter)"
                      className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Enter Accession No + ListBox + Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-2 items-start">
            <div className="md:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <label
                  htmlFor="ps-acc-input"
                  className="sm:col-span-5 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
                >
                  Enter Accession No
                </label>
                <div className="sm:col-span-7 flex gap-2">
                  <input
                    id="ps-acc-input"
                    type="text"
                    inputMode="numeric"
                    value={accInput}
                    onChange={(e) => setAccInput(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addAccessionToList();
                      }
                    }}
                    placeholder="Type & press Enter"
                    className="flex-1 min-w-0 h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={addAccessionToList}
                    className="h-10 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => runPrint("bgiet")}
                    disabled={isBusy}
                    className="h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
                  >
                    {loadingMode === "bgiet" ? "Loading..." : "Print"}
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/dashboard")}
                    disabled={isBusy}
                    className="h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => runPrint("novajet")}
                  disabled={isBusy}
                  className="w-full h-10 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
                >
                  {loadingMode === "novajet" ? "Loading..." : "Print as per Novajet"}
                </button>
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                  Accession List ({accessionList.length})
                </span>
                {accessionList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setAccessionList([])}
                    className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="h-40 overflow-y-auto rounded-xl border border-gray-300 dark:border-[#1f2f55] bg-white dark:bg-[#111c38] p-2 space-y-1">
                {accessionList.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-gray-400 dark:text-gray-500 text-center px-2">
                    Enter Accession No and press Enter to add
                  </div>
                ) : (
                  accessionList.map((acc, idx) => (
                    <div
                      key={`${acc}-${idx}`}
                      className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-gray-50 dark:bg-[#0a1226] text-xs font-semibold text-gray-800 dark:text-gray-200"
                    >
                      <span>{acc}</span>
                      <button
                        type="button"
                        onClick={() => removeAccession(idx)}
                        className="text-gray-400 hover:text-red-500 font-bold px-1 cursor-pointer"
                        aria-label={`Remove ${acc}`}
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </fieldset>
      </div>

      {/* Printable Spine Labels Sheet */}
      {sheet && sheet.rows.length > 0 && (
        <div className="ps-sheet">
          <div className="ps-sheet-meta">
            <span>
              {sheet.mode === "novajet" ? "Novajet Spine Sheet" : "Standard Spine Sheet"} —{" "}
              {sheet.collegeName}
            </span>
            <span>Total Labels : {sheet.totalRecords}</span>
          </div>

          <div className={`ps-grid ${sheet.mode === "novajet" ? "novajet" : ""}`}>
            {sheet.rows.map((r, i) => (
              <div key={`${r.AccessionNo}-${i}`} className="ps-label">
                <div className="ps-clg" title={r.CollegeName || ""}>
                  {r.CollegeName || ""}
                </div>
                <div className="ps-class">{r.ClassNo || ""}</div>
                <div className="ps-acc">{r.AccessionNo}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
