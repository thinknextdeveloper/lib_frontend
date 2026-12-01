"use client";

import React, { useState, useEffect, useMemo, FormEvent } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface PersonTransactionRecord {
  TransactionDate: string | null;
  TransactionTime: string | null;
  TransactionName: string | null;
  Type: string | null;
  AccessionNo: string | number | null;
  Title: string | null;
  IDNo: string | number | null;
  PersonName: string | null;
  PersonType: string | null;
  RenewalDate: string | null;
}

const PAGE_SIZE = 100;

export default function FrmSearchDetailPersonID() {
  const { user } = useAppSelector((state) => state.auth);

  // College & Person ID input
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [personId, setPersonId] = useState<string>("");

  // Results & pagination
  const [records, setRecords] = useState<PersonTransactionRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);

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
        setSelectedCollege("Select");
      } catch (err) {
        console.error("Failed to load colleges", err);
        if (user?.collegeName) {
          setColleges([user.collegeName]);
        }
        setSelectedCollege("Select");
      }
    }
    fetchColleges();
  }, [user]);

  // Search Transactions by Person ID (mirrors btnsearch_Click & txtpersonid_KeyPress)
  const handleSearch = async (e?: FormEvent) => {
    if (e) e.preventDefault();

    if (!selectedCollege || selectedCollege === "Select") {
      setRecords([]);
      setHasSearched(false);
      setMsg({ text: "Enter the collegename", type: "error" });
      return;
    }

    if (!personId.trim()) {
      setRecords([]);
      setHasSearched(false);
      setMsg({ text: "Enter the Person ID", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });
    setHasSearched(true);
    setCurrentPage(1);

    try {
      const params = new URLSearchParams({
        collegeName: selectedCollege,
        personId: personId.trim(),
      });

      const res = await reduxApiClient.get(`search-detail-person-id?${params.toString()}`);

      if (res.success) {
        const data: PersonTransactionRecord[] = res.data?.data || [];
        setRecords(data);
        if (data.length === 0) {
          setMsg({ text: res.data?.message || "No Records are Found", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setRecords([]);
        setMsg({ text: res.error?.message || "No Records are Found", type: "error" });
      }
    } catch (err: any) {
      console.error("Error searching Person ID:", err);
      setRecords([]);
      setMsg({ text: err.message || "Server error searching Person ID", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // Close / Reset
  const handleCloseReset = () => {
    setSelectedCollege("Select");
    setPersonId("");
    setRecords([]);
    setHasSearched(false);
    setCurrentPage(1);
    setMsg({ text: "", type: "" });
  };

  const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return records.slice(start, start + PAGE_SIZE);
  }, [records, currentPage]);

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Search Management</span>
            <span>/</span>
            <span>Search Detail Person ID</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Search Detail Person ID
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Search complete library transaction history by College Name and Person ID.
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

      {/* Search Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-7 shadow-sm">
        <form onSubmit={handleSearch} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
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
                    setRecords([]);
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

            {/* Enter Person ID */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <label className="sm:col-span-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Enter Person ID <span className="text-red-500">*</span>
              </label>
              <div className="sm:col-span-9 flex items-center gap-3">
                <input
                  type="text"
                  value={personId}
                  onChange={(e) => setPersonId(e.target.value)}
                  placeholder="Enter Person ID"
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
                    <span>🔍</span>
                  )}
                  <span>Search</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Action Button */}
          <div className="lg:col-span-4 flex sm:flex-row lg:flex-col gap-3 justify-end lg:justify-start">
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
          <div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Transactions Table
            </span>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
              Person Transaction History
            </h3>
          </div>
          {records.length > 0 && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Total Records : {records.length}
            </span>
          )}
        </div>

        <div className="overflow-x-auto max-h-[480px] min-h-[250px]">
          <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
            {records.length > 0 && (
              <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 font-bold">TransactionDate</th>
                  <th className="py-3.5 px-4 font-bold">TransactionTime</th>
                  <th className="py-3.5 px-4 font-bold">TransactionName</th>
                  <th className="py-3.5 px-4 font-bold">Type</th>
                  <th className="py-3.5 px-4 font-bold">AccessionNo</th>
                  <th className="py-3.5 px-4 font-bold">Title</th>
                  <th className="py-3.5 px-4 font-bold">IDNo</th>
                  <th className="py-3.5 px-4 font-bold">PersonName</th>
                  <th className="py-3.5 px-4 font-bold">PersonType</th>
                  <th className="py-3.5 px-4 font-bold">RenewalDate</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Searching transactions...</span>
                    </div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    {hasSearched
                      ? "No Records are Found."
                      : "Select College Name, enter Person ID, and click Search."}
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((item, idx) => (
                  <tr
                    key={`${item.AccessionNo ?? idx}-${idx}`}
                    className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-blue-600 dark:text-blue-400">
                      {item.TransactionDate || "-"}
                    </td>
                    <td className="py-3 px-4">{item.TransactionTime || "-"}</td>
                    <td className="py-3 px-4">{item.TransactionName || "-"}</td>
                    <td className="py-3 px-4">{item.Type || "-"}</td>
                    <td className="py-3 px-4 font-semibold">{item.AccessionNo ?? "-"}</td>
                    <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                      {item.Title || "-"}
                    </td>
                    <td className="py-3 px-4">{item.IDNo ?? "-"}</td>
                    <td className="py-3 px-4">{item.PersonName || "-"}</td>
                    <td className="py-3 px-4">{item.PersonType || "-"}</td>
                    <td className="py-3 px-4">{item.RenewalDate || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {records.length > PAGE_SIZE && (
          <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, records.length)} of {records.length}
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
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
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
