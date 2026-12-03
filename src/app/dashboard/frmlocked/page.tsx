"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";

interface LockedAccountRow {
  DateEntry: string | null;
  IDNo: string | number;
  Name: string | null;
  Locked: string | null;
  UserID: string | number | null;
}

const PAGE_SIZE = 100;

export default function FrmLocked() {
  const router = useRouter();

  // Form fields
  const [idNo, setIdNo] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [collegeName, setCollegeName] = useState<string>("");
  const [personType, setPersonType] = useState<"Student" | "Staff" | "">("");
  const [courseOrDesignation, setCourseOrDesignation] = useState<string>("");
  const [batchOrDepartment, setBatchOrDepartment] = useState<string>("");

  // Locked table & pagination
  const [rows, setRows] = useState<LockedAccountRow[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedRowIdx, setSelectedRowIdx] = useState<number>(0);

  // Busy & message state
  const [loadingGrid, setLoadingGrid] = useState<boolean>(false);
  const [lookingUp, setLookingUp] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "success" | "" }>({
    text: "",
    type: "",
  });

  const fetchLockedList = async (pageNum: number, preserveMsg?: { text: string; type: "success" | "error" }) => {
    setLoadingGrid(true);
    try {
      const params = new URLSearchParams({
        page: String(pageNum),
        pageSize: String(PAGE_SIZE),
      });
      const res = await reduxApiClient.get(`locked?${params.toString()}`);

      if (res.success) {
        const data: LockedAccountRow[] = res.data?.data || [];
        const total = Number(res.data?.totalRecords ?? data.length);
        setRows(data);
        setTotalRecords(total);
        setCurrentPage(pageNum);
        setSelectedRowIdx(0);
        if (preserveMsg) setMsg(preserveMsg);
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load locked accounts",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Failed to fetch locked accounts", err);
      setMsg({ text: "Network error loading locked accounts", type: "error" });
    } finally {
      setLoadingGrid(false);
    }
  };

  useEffect(() => {
    void fetchLockedList(1);
  }, []);

  const resetDetails = (clearId = true) => {
    if (clearId) setIdNo("");
    setName("");
    setCollegeName("");
    setPersonType("");
    setCourseOrDesignation("");
    setBatchOrDepartment("");
  };

  const handleLookupId = async (targetId?: string) => {
    const cleanId = (targetId ?? idNo).trim();
    if (!cleanId) {
      setMsg({ text: "Enter ID No.", type: "error" });
      return;
    }
    if (cleanId.length !== 6 && cleanId.length !== 10) {
      resetDetails(false);
      setMsg({ text: "Invalid ID No. (must be 6 digits for Staff or 10 digits for Student)", type: "error" });
      return;
    }

    setLookingUp(true);
    setMsg({ text: "", type: "" });
    try {
      const params = new URLSearchParams({ idNo: cleanId });
      const res = await reduxApiClient.get(`locked/lookup?${params.toString()}`);

      if (res.success && res.data?.data) {
        const p = res.data.data;
        setPersonType(p.personType);
        setName(p.name || "");
        setCollegeName(p.collegeName || "");
        setCourseOrDesignation(p.courseOrDesignation || "");
        setBatchOrDepartment(p.batchOrDepartment || "");
      } else {
        setPersonType(cleanId.length === 6 ? "Staff" : "Student");
        setName("");
        setCollegeName("");
        setCourseOrDesignation("");
        setBatchOrDepartment("");
        setMsg({
          text: res.error?.message || res.data?.message || "No record found for this ID No.",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error looking up person ID", err);
      setMsg({ text: "Network error looking up ID No.", type: "error" });
    } finally {
      setLookingUp(false);
    }
  };

  const handleLock = async () => {
    if (!name.trim()) {
      setMsg({ text: "Zero 'Name' Length is not allowed", type: "error" });
      return;
    }
    if (!idNo.trim()) {
      setMsg({ text: "Enter ID No.", type: "error" });
      return;
    }

    setSubmitting(true);
    setMsg({ text: "", type: "" });
    try {
      const res = await reduxApiClient.post("locked/lock", {
        idNo: idNo.trim(),
        name: name.trim(),
      });
      if (res.success) {
        await fetchLockedList(1, {
          text: res.data?.message || "Locked Successfully.",
          type: "success",
        });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to lock account",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error locking account", err);
      setMsg({ text: "Network error locking account", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlock = async () => {
    if (!name.trim()) {
      setMsg({ text: "Zero 'Name' Length is not allowed", type: "error" });
      return;
    }
    if (!idNo.trim()) {
      setMsg({ text: "Enter ID No.", type: "error" });
      return;
    }

    setSubmitting(true);
    setMsg({ text: "", type: "" });
    try {
      const res = await reduxApiClient.post("locked/unlock", {
        idNo: idNo.trim(),
        name: name.trim(),
      });
      if (res.success) {
        await fetchLockedList(currentPage, {
          text: res.data?.message || "Unlocked Successfully.",
          type: "success",
        });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to unlock account",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error unlocking account", err);
      setMsg({ text: "Network error unlocking account", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE));
  const labelFirst = personType === "Staff" ? "Designation" : "Course";
  const labelSecond = personType === "Staff" ? "Department" : "Batch";

  return (
    <div className="w-full space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Settings</span>
            <span>/</span>
            <span>Lock Account</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Lock Account
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Look up a Staff (6-digit) or Student (10-digit) ID No. to lock or unlock their Library account.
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

      {/* Lock Library Account Form Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm max-w-3xl">
        <h2 className="text-base font-bold text-gray-800 dark:text-gray-100 border-b border-gray-100 dark:border-gray-800 pb-3 mb-4">
          Lock Library Account
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <label className="sm:col-span-3 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
            ID No. <span className="text-red-500">*</span>
          </label>
          <div className="sm:col-span-9 flex gap-2">
            <input
              type="text"
              value={idNo}
              onChange={(e) => setIdNo(e.target.value.replace(/\D/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleLookupId();
                }
              }}
              placeholder="Enter 6-digit Staff ID or 10-digit Student ID & press Enter"
              className="flex-1 h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={() => void handleLookupId()}
              disabled={lookingUp}
              className="h-10 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-lg transition cursor-pointer"
            >
              {lookingUp ? "..." : "Find"}
            </button>
          </div>

          <label className="sm:col-span-3 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
            Name
          </label>
          <div className="sm:col-span-9">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <label className="sm:col-span-3 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
            College Name
          </label>
          <div className="sm:col-span-9">
            <input
              type="text"
              readOnly
              value={collegeName}
              className="w-full h-10 px-3 bg-gray-100 dark:bg-[#0a1226]/70 border border-gray-200 dark:border-[#1f2f55] rounded-lg text-sm text-gray-700 dark:text-gray-300"
            />
          </div>

          <label className="sm:col-span-3 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
            Person Type
          </label>
          <div className="sm:col-span-9 flex items-center gap-6 px-3 py-2 rounded-lg border border-gray-200 dark:border-[#1f2f55] bg-gray-50/60 dark:bg-[#0a1226]/60">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
              <input
                type="radio"
                name="personType"
                checked={personType === "Student"}
                onChange={() => setPersonType("Student")}
                className="accent-blue-600"
              />
              <span>Student</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
              <input
                type="radio"
                name="personType"
                checked={personType === "Staff"}
                onChange={() => setPersonType("Staff")}
                className="accent-blue-600"
              />
              <span>Staff</span>
            </label>
          </div>

          <label className="sm:col-span-3 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
            {labelFirst}
          </label>
          <div className="sm:col-span-9">
            <input
              type="text"
              readOnly
              value={courseOrDesignation}
              className="w-full h-10 px-3 bg-gray-100 dark:bg-[#0a1226]/70 border border-gray-200 dark:border-[#1f2f55] rounded-lg text-sm text-gray-700 dark:text-gray-300"
            />
          </div>

          <label className="sm:col-span-3 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
            {labelSecond}
          </label>
          <div className="sm:col-span-9">
            <input
              type="text"
              readOnly
              value={batchOrDepartment}
              className="w-full h-10 px-3 bg-gray-100 dark:bg-[#0a1226]/70 border border-gray-200 dark:border-[#1f2f55] rounded-lg text-sm text-gray-700 dark:text-gray-300"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 mt-5 border-t border-gray-100 dark:border-gray-800">
          <button
            type="button"
            onClick={handleLock}
            disabled={submitting || lookingUp}
            className="h-10 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition cursor-pointer"
          >
            Lock
          </button>
          <button
            type="button"
            onClick={handleUnlock}
            disabled={submitting || lookingUp}
            className="h-10 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm rounded-lg transition cursor-pointer"
          >
            Unlock
          </button>
          <button
            type="button"
            onClick={() => {
              resetDetails(true);
              setMsg({ text: "", type: "" });
            }}
            className="h-10 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm rounded-lg transition cursor-pointer"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="h-10 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-lg transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Locked Accounts Spreadsheet Grid */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-200 dark:border-[#1f2f55] flex flex-wrap items-center justify-between gap-2 bg-gray-50/70 dark:bg-[#0a1226]/70">
          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
            Locked Accounts ({totalRecords.toLocaleString()})
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Double-click any row to load its ID No. and Name above.
          </span>
        </div>

        <div className="overflow-auto max-h-[420px] min-h-[240px]">
          <table className="w-full border-collapse text-left text-xs sm:text-[13px] whitespace-nowrap">
            <thead className="sticky top-0 z-10 bg-gray-100 dark:bg-[#0a1226] text-gray-800 dark:text-gray-200 border-b border-gray-300 dark:border-[#1f2f55] font-semibold">
              <tr>
                <th className="w-8 py-2 px-2 border-r border-gray-300 dark:border-[#1f2f55]" />
                <th className="py-2 px-3 min-w-[170px] border-r border-gray-300 dark:border-[#1f2f55]">
                  DateEntry
                </th>
                <th className="py-2 px-3 min-w-[120px] border-r border-gray-300 dark:border-[#1f2f55]">
                  IDNo
                </th>
                <th className="py-2 px-3 min-w-[220px] border-r border-gray-300 dark:border-[#1f2f55]">
                  Name
                </th>
                <th className="py-2 px-3 min-w-[90px] border-r border-gray-300 dark:border-[#1f2f55]">
                  Locked
                </th>
                <th className="py-2 px-3 min-w-[110px]">UserID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loadingGrid ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading Locked Accounts...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    No Locked Accounts Found.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const isSelected = selectedRowIdx === idx;
                  return (
                    <tr
                      key={`${row.IDNo}-${idx}`}
                      onClick={() => setSelectedRowIdx(idx)}
                      onDoubleClick={() => {
                        const rowId = String(row.IDNo);
                        setIdNo(rowId);
                        setName(row.Name || "");
                        if (rowId.length === 6 || rowId.length === 10) {
                          void handleLookupId(rowId);
                        }
                      }}
                      className={
                        isSelected
                          ? "bg-[#1a73e8] text-white cursor-pointer"
                          : "bg-white dark:bg-[#111c38] text-gray-800 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer"
                      }
                    >
                      <td
                        className={`w-8 py-1.5 px-2 text-center text-[10px] border-r select-none ${
                          isSelected
                            ? "bg-gray-200 text-gray-900 border-gray-300"
                            : "bg-gray-50 dark:bg-[#0a1226] text-gray-400 border-gray-200 dark:border-[#1f2f55]"
                        }`}
                      >
                        {isSelected ? "▶" : ""}
                      </td>
                      <td
                        className={`py-1.5 px-3 border-r ${
                          isSelected ? "border-blue-400/50" : "border-gray-200 dark:border-[#1f2f55]"
                        }`}
                      >
                        {row.DateEntry || "-"}
                      </td>
                      <td
                        className={`py-1.5 px-3 border-r ${
                          isSelected ? "border-blue-400/50" : "border-gray-200 dark:border-[#1f2f55]"
                        }`}
                      >
                        {row.IDNo}
                      </td>
                      <td
                        className={`py-1.5 px-3 border-r ${
                          isSelected ? "border-blue-400/50" : "border-gray-200 dark:border-[#1f2f55]"
                        }`}
                      >
                        {row.Name || "-"}
                      </td>
                      <td
                        className={`py-1.5 px-3 border-r ${
                          isSelected ? "border-blue-400/50" : "border-gray-200 dark:border-[#1f2f55]"
                        }`}
                      >
                        {row.Locked || "-"}
                      </td>
                      <td className="py-1.5 px-3">{row.UserID ?? "-"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Server-side Pagination Footer */}
        {totalRecords > PAGE_SIZE && (
          <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              Showing {((currentPage - 1) * PAGE_SIZE + 1).toLocaleString()}–
              {Math.min(currentPage * PAGE_SIZE, totalRecords).toLocaleString()} of{" "}
              {totalRecords.toLocaleString()}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1 || loadingGrid}
                onClick={() => void fetchLockedList(currentPage - 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-semibold px-2">
                Page {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages || loadingGrid}
                onClick={() => void fetchLockedList(currentPage + 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
