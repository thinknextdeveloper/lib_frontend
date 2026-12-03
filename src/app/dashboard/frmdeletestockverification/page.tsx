"use client";

import React, { useState, useEffect, FormEvent } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface StockVerificationDeleteRow {
  CollegeName: string | null;
  AccessionNo: string | number;
  Title: string | null;
  Author: string | null;
  Edition: string | null;
  Publisher: string | null;
}

const PAGE_SIZE = 100;

export default function FrmDeleteStockVerification() {
  const { user } = useAppSelector((state) => state.auth);

  // College & Accession No input
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [accessionNo, setAccessionNo] = useState<string>("");

  // Grid, selection & server-side pagination
  const [rows, setRows] = useState<StockVerificationDeleteRow[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [selectedAccessions, setSelectedAccessions] = useState<Set<string>>(new Set());
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Loading & confirm modal
  const [loading, setLoading] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

  // Status message
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "success" | "" }>({
    text: "",
    type: "",
  });

  // Load Colleges on mount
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
        if (list.length === 1) {
          setSelectedCollege(list[0]);
        } else {
          setSelectedCollege("Select");
        }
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

  // Display matching StockVerification rows (mirrors btnshow_Click & display())
  const fetchVerificationRows = async (college: string, acc: string, pageNum: number) => {
    setLoading(true);
    setHasSearched(true);

    try {
      const params = new URLSearchParams({
        collegeName: college,
        accessionNo: acc.trim(),
        page: String(pageNum),
        pageSize: String(PAGE_SIZE),
      });
      const res = await reduxApiClient.get(`delete-stock-verification?${params.toString()}`);

      if (res.success) {
        const data: StockVerificationDeleteRow[] = res.data?.data || [];
        const total = Number(res.data?.totalRecords ?? data.length);
        setRows(data);
        setTotalRecords(total);
        setCurrentPage(pageNum);
        setSelectedAccessions(new Set());
        if (total === 0) {
          setMsg({ text: res.data?.message || "Sorry! no record found", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setRows([]);
        setTotalRecords(0);
        setSelectedAccessions(new Set());
        setMsg({ text: res.error?.message || "Sorry! no record found", type: "error" });
      }
    } catch (err: any) {
      console.error("Error loading stock verification records:", err);
      setRows([]);
      setTotalRecords(0);
      setSelectedAccessions(new Set());
      setMsg({ text: err.message || "Server error loading stock verification records", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleShow = (e?: FormEvent) => {
    if (e) e.preventDefault();

    if (!selectedCollege || selectedCollege === "Select") {
      setRows([]);
      setTotalRecords(0);
      setSelectedAccessions(new Set());
      setHasSearched(false);
      setMsg({ text: "Please select Collegename", type: "error" });
      return;
    }

    setMsg({ text: "", type: "" });
    fetchVerificationRows(selectedCollege, accessionNo, 1);
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || loading) return;
    fetchVerificationRows(selectedCollege, accessionNo, nextPage);
  };

  // Toggle single row checkbox
  const toggleRow = (accKey: string) => {
    setSelectedAccessions((prev) => {
      const next = new Set(prev);
      if (next.has(accKey)) {
        next.delete(accKey);
      } else {
        next.add(accKey);
      }
      return next;
    });
  };

  // Toggle check-all (mirrors chkall_CheckedChanged for loaded rows)
  const allChecked = rows.length > 0 && selectedAccessions.size === rows.length;
  const toggleAll = () => {
    if (allChecked) {
      setSelectedAccessions(new Set());
    } else {
      setSelectedAccessions(new Set(rows.map((r) => String(r.AccessionNo))));
    }
  };

  // Delete selected rows (mirrors btnDelete_Click)
  const handleDeleteClick = () => {
    if (rows.length === 0) return;
    if (selectedAccessions.size === 0) {
      setMsg({ text: "Select at least one record to delete", type: "error" });
      return;
    }
    setConfirmDelete(true);
  };

  const executeDelete = async () => {
    setConfirmDelete(false);
    setDeleting(true);
    setMsg({ text: "", type: "" });

    try {
      const res = await reduxApiClient.post("delete-stock-verification/delete", {
        collegeName: selectedCollege,
        accessionNos: Array.from(selectedAccessions),
      });

      if (res.success) {
        const msgText = res.data?.message || "Delete Successfully";
        await fetchVerificationRows(selectedCollege, accessionNo, 1);
        setMsg({ text: msgText, type: "success" });
      } else {
        setMsg({ text: res.error?.message || "Failed to delete records", type: "error" });
      }
    } catch (err: any) {
      setMsg({ text: err.message || "Server error deleting records", type: "error" });
    } finally {
      setDeleting(false);
    }
  };

  // Close / Reset
  const handleCloseReset = () => {
    setSelectedCollege("Select");
    setAccessionNo("");
    setRows([]);
    setTotalRecords(0);
    setSelectedAccessions(new Set());
    setHasSearched(false);
    setCurrentPage(1);
    setMsg({ text: "", type: "" });
  };

  const totalPages = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE));

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Stocks Management</span>
            <span>/</span>
            <span>Delete From Stock Verification</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Delete From Stock Verification
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            View and delete verified book entries from StockVerification by College Name and optional Accession No.
          </p>
        </div>

        {/* Live Status Message */}
        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm transition-all duration-200 ${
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

      {/* Delete Record Filter Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-7 shadow-sm">
        <div className="border-b border-gray-100 dark:border-gray-800 pb-3 mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <span className="p-1.5 bg-red-50 dark:bg-red-900/40 text-red-600 dark:text-red-400 rounded-lg text-sm">
              🗑️
            </span>
            Delete Record
          </h2>
        </div>

        <form onSubmit={handleShow} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Inputs */}
          <div className="lg:col-span-8 space-y-4">
            {/* College Name */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <label className="sm:col-span-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                College Name <span className="text-red-500">*</span>
              </label>
              <div className="sm:col-span-9">
                <select
                  value={selectedCollege}
                  onChange={(e) => {
                    setSelectedCollege(e.target.value);
                    setRows([]);
                    setTotalRecords(0);
                    setSelectedAccessions(new Set());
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
            </div>

            {/* Accession No */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <label className="sm:col-span-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Accession No
              </label>
              <div className="sm:col-span-9 flex items-center gap-3">
                <input
                  type="text"
                  value={accessionNo}
                  onChange={(e) => setAccessionNo(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter Accession No (or leave blank for all)"
                  className="flex-1 h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition placeholder:text-gray-400"
                />

                <button
                  type="submit"
                  disabled={loading}
                  className="h-11 px-6 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>👁️</span>
                  )}
                  <span>Show</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="lg:col-span-4 flex sm:flex-row lg:flex-col gap-3 justify-end lg:justify-start">
            <button
              type="button"
              onClick={handleDeleteClick}
              disabled={deleting || rows.length === 0}
              className={`w-full h-11 font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-xs ${
                rows.length > 0 && !deleting
                  ? "bg-red-600 hover:bg-red-700 text-white cursor-pointer"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 border border-gray-200 dark:border-gray-800 cursor-not-allowed opacity-60"
              }`}
            >
              <span>🗑️</span>
              <span>{deleting ? "Deleting..." : "Delete"}</span>
            </button>

            <button
              type="button"
              onClick={handleCloseReset}
              className="w-full h-11 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <span>🔄</span>
              <span>Close</span>
            </button>
          </div>
        </form>
      </div>

      {/* Results Grid Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                Stock Verification
              </span>
              <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                Total Books : {hasSearched ? totalRecords.toLocaleString() : 0}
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
                <span>Check All on Page ({selectedAccessions.size}/{rows.length})</span>
              </label>
            )}
          </div>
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
                      aria-label="Select all rows on page"
                      className="accent-blue-600 cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-4 font-bold">CollegeName</th>
                  <th className="py-3.5 px-4 font-bold">AccessionNo</th>
                  <th className="py-3.5 px-4 font-bold">Title</th>
                  <th className="py-3.5 px-4 font-bold">Author</th>
                  <th className="py-3.5 px-4 font-bold">Edition</th>
                  <th className="py-3.5 px-4 font-bold">Publisher</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading Stock Verification...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    {hasSearched
                      ? "Sorry! no record found."
                      : "Select College Name, optionally enter Accession No, and click Show."}
                  </td>
                </tr>
              ) : (
                rows.map((item, idx) => {
                  const key = String(item.AccessionNo);
                  const checked = selectedAccessions.has(key);
                  return (
                    <tr
                      key={`${key}-${idx}`}
                      onClick={() => toggleRow(key)}
                      className={`cursor-pointer transition-colors ${
                        checked
                          ? "bg-red-50/70 dark:bg-red-950/30"
                          : "hover:bg-blue-50/40 dark:hover:bg-blue-950/20"
                      }`}
                    >
                      <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRow(key)}
                          className="accent-blue-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-4">{item.CollegeName || "-"}</td>
                      <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">
                        {item.AccessionNo}
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                        {item.Title || "-"}
                      </td>
                      <td className="py-3 px-4">{item.Author || "-"}</td>
                      <td className="py-3 px-4">{item.Edition || "-"}</td>
                      <td className="py-3 px-4">{item.Publisher || "-"}</td>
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
                disabled={currentPage === 1 || loading}
                onClick={() => handlePageChange(currentPage - 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-semibold px-2">
                Page {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage === totalPages || loading}
                onClick={() => handlePageChange(currentPage + 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] max-w-md w-full p-6 shadow-xl space-y-4">
            <h4 className="text-lg font-bold text-gray-900 dark:text-white">Confirm Delete</h4>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Are you sure you want to delete{" "}
              <span className="font-bold">{selectedAccessions.size}</span> selected record(s) from{" "}
              <span className="font-semibold">{selectedCollege}</span> Stock Verification?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="h-10 px-5 rounded-xl border border-gray-300 dark:border-[#1f2f55] text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDelete}
                className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
