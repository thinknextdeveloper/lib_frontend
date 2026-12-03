"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface PendingFineRow {
  DateOfFine: string | null;
  IDNo: string | number;
  Name: string | null;
  AccessionNo: string | number;
  Title: string | null;
  Author: string | null;
  DateOfIssue: string | null;
  LastReturnDate: string | null;
  DateOfIssueIso: string | null;
  LastReturnDateIso: string | null;
  Fine: number | string | null;
  Discipline: string | null;
  UserID: string | null;
}

type QueryMode = "college" | "date" | "id";
type TransferAction =
  | { mode: "date"; label: string }
  | { mode: "id"; label: string }
  | { mode: "selected"; label: string };

const PAGE_SIZE = 100;

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function FrmSettingNoDueFineUpdate() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const signatureRef = useRef<HTMLInputElement>(null);

  // Header controls
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [signature, setSignature] = useState<string>("");

  // Transfer Fine between Dates
  const [dateFrom, setDateFrom] = useState<string>(getTodayIso);
  const [dateTo, setDateTo] = useState<string>(getTodayIso);

  // Transfer fine by ID No.
  const [idFrom, setIdFrom] = useState<string>("");
  const [idTo, setIdTo] = useState<string>("");

  // Grid & selection state
  const [rows, setRows] = useState<PendingFineRow[]>([]);
  const [totalFine, setTotalFine] = useState<number>(0);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [lastMode, setLastMode] = useState<QueryMode>("college");
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Action & modal state
  const [loading, setLoading] = useState<boolean>(false);
  const [transferring, setTransferring] = useState<boolean>(false);
  const [confirmAction, setConfirmAction] = useState<TransferAction | null>(null);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "success" | "" }>({
    text: "",
    type: "",
  });

  // Load assigned colleges on mount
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
        setSelectedCollege(list.length === 1 ? list[0] : "Select");
      } catch (err) {
        console.error("Failed to load colleges", err);
        if (user?.collegeName) {
          setColleges([user.collegeName]);
          setSelectedCollege(user.collegeName);
        } else {
          setSelectedCollege("Select");
        }
      }
    }
    fetchColleges();
  }, [user]);

  const validateBase = (clearIds = false): boolean => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select the College Name", type: "error" });
      return false;
    }
    if (!signature.trim()) {
      setMsg({ text: "Enter your Signature.", type: "error" });
      signatureRef.current?.focus();
      return false;
    }
    if (clearIds) {
      setIdFrom("");
      setIdTo("");
    }
    return true;
  };

  const loadFines = async (
    mode: QueryMode,
    options?: { silentEmptyMessage?: boolean; preserveSuccessMsg?: string }
  ) => {
    setLoading(true);
    setHasSearched(true);
    setLastMode(mode);

    try {
      const payload: Record<string, string> = {
        mode,
        collegeName: selectedCollege,
        signature: signature.trim(),
      };
      if (mode === "date") {
        payload.dateFrom = dateFrom;
        payload.dateTo = dateTo;
      } else if (mode === "id") {
        payload.idFrom = idFrom.trim();
        payload.idTo = idTo.trim();
      }

      const res = await reduxApiClient.post("setting-nodue-fine-update/show", payload);

      if (res.success) {
        const data: PendingFineRow[] = res.data?.data || [];
        const fineSum = Number(
          res.data?.totalFine ?? data.reduce((s, r) => s + (Number(r.Fine) || 0), 0)
        );
        setRows(data);
        setTotalFine(fineSum);
        setSelectedIndices(new Set());
        setCurrentPage(1);

        if (options?.preserveSuccessMsg) {
          setMsg({ text: options.preserveSuccessMsg, type: "success" });
        } else if (data.length === 0 && !options?.silentEmptyMessage) {
          setMsg({ text: res.data?.message || "Sorry! no record found", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        const errText = res.error?.message || res.data?.message || "Failed to load fine records";
        setRows([]);
        setTotalFine(0);
        setSelectedIndices(new Set());
        if (errText.toLowerCase().includes("signature")) {
          signatureRef.current?.focus();
        }
        setMsg({ text: errText, type: "error" });
      }
    } catch (err) {
      console.error("Failed to fetch pending fines", err);
      setMsg({ text: "Network error loading fine records", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // Top-right Show (Collegewise)
  const handleShowCollegewise = async () => {
    if (!validateBase(true)) return;
    await loadFines("college");
  };

  // Left GroupBox Show (By Date)
  const handleShowByDate = async () => {
    if (!validateBase(true)) return;
    if (!dateFrom || !dateTo) {
      setMsg({ text: "Select valid From and To dates", type: "error" });
      return;
    }
    await loadFines("date");
  };

  // Right GroupBox Show (By ID No.)
  const handleShowById = async () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select the College Name", type: "error" });
      return;
    }
    if (!idFrom.trim()) {
      setMsg({ text: "Enter IDNO from", type: "error" });
      return;
    }
    if (!idTo.trim()) {
      setMsg({ text: "Enter IDNO to", type: "error" });
      return;
    }
    if (!signature.trim()) {
      setMsg({ text: "Enter your Signature.", type: "error" });
      signatureRef.current?.focus();
      return;
    }
    await loadFines("id");
  };

  // Request confirmation before transferring
  const requestDateTransfer = () => {
    if (!validateBase(false)) return;
    if (!dateFrom || !dateTo) {
      setMsg({ text: "Select valid From and To dates", type: "error" });
      return;
    }
    setConfirmAction({
      mode: "date",
      label: `Transfer all pending fines for "${selectedCollege}" between ${dateFrom} and ${dateTo} to Dead Fine Register?`,
    });
  };

  const requestIdTransfer = () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select the College Name", type: "error" });
      return;
    }
    if (!signature.trim()) {
      setMsg({ text: "Enter your Signature.", type: "error" });
      signatureRef.current?.focus();
      return;
    }
    if (!idFrom.trim()) {
      setMsg({ text: "Insert IDNO From", type: "error" });
      return;
    }
    if (!idTo.trim()) {
      setMsg({ text: "Insert IDNO to", type: "error" });
      return;
    }
    setConfirmAction({
      mode: "id",
      label: `Transfer all pending fines for "${selectedCollege}" with ID No. from ${idFrom} to ${idTo} to Dead Fine Register?`,
    });
  };

  const requestSelectedTransfer = () => {
    if (!validateBase(false)) return;
    if (selectedIndices.size === 0) {
      setMsg({ text: "Select at least one record from the grid to transfer", type: "error" });
      return;
    }
    setConfirmAction({
      mode: "selected",
      label: `Transfer ${selectedIndices.size} selected pending fine record(s) for "${selectedCollege}" to Dead Fine Register?`,
    });
  };

  // Execute confirmed transfer
  const handleConfirmTransfer = async () => {
    if (!confirmAction) return;
    const action = confirmAction;
    setConfirmAction(null);
    setTransferring(true);
    setMsg({ text: "", type: "" });

    try {
      const payload: Record<string, unknown> = {
        mode: action.mode,
        collegeName: selectedCollege,
        signature: signature.trim(),
      };

      if (action.mode === "date") {
        payload.dateFrom = dateFrom;
        payload.dateTo = dateTo;
      } else if (action.mode === "id") {
        payload.idFrom = idFrom.trim();
        payload.idTo = idTo.trim();
      } else {
        payload.items = Array.from(selectedIndices).map((idx) => {
          const row = rows[idx];
          return {
            idNo: String(row.IDNo),
            accessionNo: String(row.AccessionNo),
            dateOfIssueIso: row.DateOfIssueIso,
            lastReturnDateIso: row.LastReturnDateIso,
          };
        });
      }

      const res = await reduxApiClient.post("setting-nodue-fine-update/transfer", payload);

      if (res.success) {
        const transferredCount = Number(res.data?.data?.transferredCount || 0);
        const successText = res.data?.message || "Fine Transfered Successfully";
        if (transferredCount > 0) {
          const refreshMode: QueryMode =
            action.mode === "date" ? "date" : action.mode === "id" ? "id" : lastMode;
          await loadFines(refreshMode, {
            silentEmptyMessage: true,
            preserveSuccessMsg: `${successText} (${transferredCount} record${transferredCount === 1 ? "" : "s"})`,
          });
        } else {
          setMsg({ text: successText, type: "error" });
        }
      } else {
        const errText = res.error?.message || res.data?.message || "Failed to transfer fine records";
        if (errText.toLowerCase().includes("signature")) {
          signatureRef.current?.focus();
        }
        setMsg({ text: errText, type: "error" });
      }
    } catch (err) {
      console.error("Error transferring fines", err);
      setMsg({ text: "Network error transferring fine records", type: "error" });
    } finally {
      setTransferring(false);
    }
  };

  // Check All / individual row toggles (over all loaded rows)
  const allChecked = rows.length > 0 && selectedIndices.size === rows.length;

  const toggleAll = () => {
    if (allChecked) {
      setSelectedIndices(new Set());
    } else {
      setSelectedIndices(new Set(rows.map((_, idx) => idx)));
    }
  };

  const toggleRow = (globalIdx: number) => {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(globalIdx)) next.delete(globalIdx);
      else next.add(globalIdx);
      return next;
    });
  };

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const visibleRows = rows.slice(pageStart, pageStart + PAGE_SIZE);

  return (
    <div className="w-full space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Settings</span>
            <span>/</span>
            <span>No Due Fine Update</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            No Due Fine Update
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            View pending fine records (`FineStatus IS NULL`) and transfer cleared no-due fines to Dead Fine Register.
          </p>
        </div>

        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm ${
              msg.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
            }`}
          >
            <span>{msg.type === "success" ? "✓" : "⚠️"}</span>
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Main Controls Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm space-y-6">
        {/* Top Row: College Name, Enter Signature, Show, Close */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end border-b border-gray-100 dark:border-gray-800 pb-5">
          <div className="lg:col-span-5">
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              College Name <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedCollege}
              onChange={(e) => {
                setSelectedCollege(e.target.value);
                setRows([]);
                setTotalFine(0);
                setSelectedIndices(new Set());
                setHasSearched(false);
                setMsg({ text: "", type: "" });
              }}
              className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
            >
              <option value="Select">Select</option>
              {colleges.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Enter Signature <span className="text-red-500">*</span>
            </label>
            <input
              ref={signatureRef}
              type="password"
              value={signature}
              onChange={(e) => setSignature(e.target.value)}
              placeholder="Enter password signature"
              className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
            />
          </div>

          <div className="lg:col-span-3 flex gap-3">
            <button
              type="button"
              onClick={handleShowCollegewise}
              disabled={loading || transferring}
              className="flex-1 h-11 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Show</span>
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 h-11 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition flex items-center justify-center cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* Two Transfer GroupBoxes side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* GroupBox 1: Transfer Fine between Dates */}
          <div className="rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/60 dark:bg-[#0a1226]/60 p-4 space-y-4">
            <h2 className="text-sm font-bold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-[#1f2f55] pb-2">
              Transfer Fine between Dates
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label className="sm:col-span-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                From
              </label>
              <div className="sm:col-span-6">
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="sm:col-span-4">
                <button
                  type="button"
                  onClick={handleShowByDate}
                  disabled={loading || transferring}
                  className="w-full h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition cursor-pointer"
                >
                  Show
                </button>
              </div>

              <label className="sm:col-span-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                To
              </label>
              <div className="sm:col-span-6">
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="sm:col-span-4">
                <button
                  type="button"
                  onClick={requestDateTransfer}
                  disabled={loading || transferring}
                  className="w-full h-10 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition cursor-pointer"
                >
                  Transfer
                </button>
              </div>
            </div>
          </div>

          {/* GroupBox 2: Transfer fine by ID No. */}
          <div className="rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/60 dark:bg-[#0a1226]/60 p-4 space-y-4">
            <h2 className="text-sm font-bold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-[#1f2f55] pb-2">
              Transfer fine by ID No.
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label className="sm:col-span-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                From
              </label>
              <div className="sm:col-span-6">
                <input
                  type="text"
                  value={idFrom}
                  onChange={(e) => setIdFrom(e.target.value.replace(/\D/g, ""))}
                  placeholder="ID No. From"
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="sm:col-span-4">
                <button
                  type="button"
                  onClick={handleShowById}
                  disabled={loading || transferring}
                  className="w-full h-10 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition cursor-pointer"
                >
                  Show
                </button>
              </div>

              <label className="sm:col-span-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                To
              </label>
              <div className="sm:col-span-6">
                <input
                  type="text"
                  value={idTo}
                  onChange={(e) => setIdTo(e.target.value.replace(/\D/g, ""))}
                  placeholder="ID No. To"
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="sm:col-span-4">
                <button
                  type="button"
                  onClick={requestIdTransfer}
                  disabled={loading || transferring}
                  className="w-full h-10 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition cursor-pointer"
                >
                  Transfer
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Results Grid Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div>
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                Pending Fines ({hasSearched ? rows.length.toLocaleString() : 0} Records)
              </span>
              <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                Fine : {totalFine.toLocaleString()}
              </h3>
            </div>

            {rows.length > 0 && (
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 text-xs font-bold text-blue-700 dark:text-blue-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={toggleAll}
                  className="accent-blue-600 cursor-pointer"
                />
                <span>
                  Check All ({selectedIndices.size}/{rows.length})
                </span>
              </label>
            )}
          </div>

          <button
            type="button"
            onClick={requestSelectedTransfer}
            disabled={transferring || loading || rows.length === 0}
            className={`h-10 px-6 font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 ${
              rows.length > 0 && !transferring
                ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer"
                : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 border border-gray-200 dark:border-gray-800 cursor-not-allowed opacity-60"
            }`}
          >
            <span>{transferring ? "Transferring..." : "Transfer"}</span>
          </button>
        </div>

        <div className="overflow-x-auto max-h-[480px] min-h-[250px]">
          <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
            {rows.length > 0 && (
              <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 w-12">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={toggleAll}
                      aria-label="Check all pending fine rows"
                      className="accent-blue-600 cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-4 font-bold">DateOfFine</th>
                  <th className="py-3.5 px-4 font-bold">IDNo</th>
                  <th className="py-3.5 px-4 font-bold">Name</th>
                  <th className="py-3.5 px-4 font-bold">AccessionNo</th>
                  <th className="py-3.5 px-4 font-bold">Title</th>
                  <th className="py-3.5 px-4 font-bold">Author</th>
                  <th className="py-3.5 px-4 font-bold">DateOfIssue</th>
                  <th className="py-3.5 px-4 font-bold">LastReturnDate</th>
                  <th className="py-3.5 px-4 font-bold">Fine</th>
                  <th className="py-3.5 px-4 font-bold">Discipline</th>
                  <th className="py-3.5 px-4 font-bold">UserID</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading Pending Fines...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    {hasSearched
                      ? "Sorry! no record found."
                      : "Select College Name, enter Signature, and click Show (by College, Date Range, or ID No.)."}
                  </td>
                </tr>
              ) : (
                visibleRows.map((item, localIdx) => {
                  const globalIdx = pageStart + localIdx;
                  const checked = selectedIndices.has(globalIdx);
                  return (
                    <tr
                      key={`${item.IDNo}-${item.AccessionNo}-${globalIdx}`}
                      onClick={() => toggleRow(globalIdx)}
                      className={`cursor-pointer transition-colors ${
                        checked
                          ? "bg-amber-50/70 dark:bg-amber-950/30"
                          : "hover:bg-blue-50/40 dark:hover:bg-blue-950/20"
                      }`}
                    >
                      <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRow(globalIdx)}
                          className="accent-blue-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4">{item.DateOfFine || "-"}</td>
                      <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">
                        {item.IDNo}
                      </td>
                      <td className="py-3 px-4">{item.Name || "-"}</td>
                      <td className="py-3 px-4">{item.AccessionNo}</td>
                      <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                        {item.Title || "-"}
                      </td>
                      <td className="py-3 px-4">{item.Author || "-"}</td>
                      <td className="py-3 px-4">{item.DateOfIssue || "-"}</td>
                      <td className="py-3 px-4">{item.LastReturnDate || "-"}</td>
                      <td className="py-3 px-4 font-bold text-amber-700 dark:text-amber-300">
                        {item.Fine ?? 0}
                      </td>
                      <td className="py-3 px-4">{item.Discipline || "-"}</td>
                      <td className="py-3 px-4">{item.UserID || "-"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Client-side pagination when > 100 loaded rows */}
        {rows.length > PAGE_SIZE && (
          <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              Showing {(pageStart + 1).toLocaleString()}–
              {Math.min(pageStart + PAGE_SIZE, rows.length).toLocaleString()} of{" "}
              {rows.length.toLocaleString()}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-semibold px-2">
                Page {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Confirm Fine Transfer
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">{confirmAction.label}</p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl border border-gray-300 dark:border-[#1f2f55] text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmTransfer}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
              >
                Confirm Transfer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
