"use client";

import React, { useState, useEffect, useMemo } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface TransactionDetailRow {
  CollegeName: string | null;
  TransactionDate: string | null;
  "Transaction Time": string | null;
  TransactionName: string | null;
  Type: string | null;
  AccessionNo: string | number | null;
  Title: string | null;
  IDNo: string | number | null;
  PersonName: string | null;
  PersonType: string | null;
  RenewalDate: string | null;
  UserID: string | number | null;
  UserName: string | null;
}

const PAGE_SIZE = 100;

export default function FrmTransactionDetail() {
  const { user } = useAppSelector((state) => state.auth);

  // College & User ID list
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [userIds, setUserIds] = useState<string[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [loadingUsers, setLoadingUsers] = useState<boolean>(false);

  // Transactions grid & pagination
  const [rows, setRows] = useState<TransactionDetailRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Status message
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "success" | "" }>({
    text: "",
    type: "",
  });

  // 1. Load Colleges on mount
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

  // 2. Load User IDs when College changes (mirrors cmbCollegeName_SelectedIndexChanged)
  const handleCollegeChange = async (college: string) => {
    setSelectedCollege(college);
    setSelectedUserIds(new Set());
    setRows([]);
    setHasSearched(false);
    setCurrentPage(1);
    setMsg({ text: "", type: "" });

    if (!college || college === "Select") {
      setUserIds([]);
      return;
    }

    setLoadingUsers(true);
    try {
      const res = await reduxApiClient.get(
        `transaction-detail/users?collegeName=${encodeURIComponent(college)}`
      );
      if (res.success && Array.isArray(res.data?.data)) {
        setUserIds(res.data.data);
      } else {
        setUserIds([]);
      }
    } catch (err) {
      console.error("Failed to load user IDs", err);
      setUserIds([]);
    } finally {
      setLoadingUsers(false);
    }
  };

  // Toggle single User ID checkbox
  const toggleUserId = (uid: string) => {
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) {
        next.delete(uid);
      } else {
        next.add(uid);
      }
      return next;
    });
  };

  // Toggle Select All User ID No.
  const allUsersChecked = userIds.length > 0 && selectedUserIds.size === userIds.length;
  const toggleAllUserIds = () => {
    if (allUsersChecked) {
      setSelectedUserIds(new Set());
    } else {
      setSelectedUserIds(new Set(userIds));
    }
  };

  // 3. Show Transaction Details (mirrors btnShow_Click + FillTransactionDetail)
  const handleShow = async () => {
    if (selectedUserIds.size === 0) {
      setRows([]);
      setHasSearched(false);
      setMsg({ text: "You must select an User ID No.", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });
    setHasSearched(true);
    setCurrentPage(1);

    try {
      const res = await reduxApiClient.post("transaction-detail/search", {
        userIds: Array.from(selectedUserIds),
      });

      if (res.success) {
        const data: TransactionDetailRow[] = res.data?.data || [];
        setRows(data);
        if (data.length === 0) {
          setMsg({ text: res.data?.message || "No Record found", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setRows([]);
        setMsg({ text: res.error?.message || "No Record found", type: "error" });
      }
    } catch (err: any) {
      console.error("Error loading transaction details:", err);
      setRows([]);
      setMsg({ text: err.message || "Server error loading transaction details", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // 4. Close / Reset
  const handleCloseReset = () => {
    setSelectedCollege("Select");
    setUserIds([]);
    setSelectedUserIds(new Set());
    setRows([]);
    setHasSearched(false);
    setCurrentPage(1);
    setMsg({ text: "", type: "" });
  };

  // Pagination for smooth rendering on large histories
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return rows.slice(start, start + PAGE_SIZE);
  }, [rows, currentPage]);

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Status / Reports</span>
            <span>/</span>
            <span>Transactions Detail</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Transactions Detail
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Select a College Name, check one or more User ID numbers, and click Show to view transactions.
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

      {/* Top Controls Card: Select College Name + Show / Close */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <label className="lg:col-span-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
            College Name <span className="text-red-500">*</span>
          </label>
          <div className="lg:col-span-6">
            <select
              value={selectedCollege}
              onChange={(e) => handleCollegeChange(e.target.value)}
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
          <div className="lg:col-span-4 flex items-center gap-3 lg:justify-end">
            <button
              type="button"
              onClick={handleShow}
              disabled={loading}
              className="h-11 px-7 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>👁️</span>
              )}
              <span>Show</span>
            </button>

            <button
              type="button"
              onClick={handleCloseReset}
              className="h-11 px-6 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <span>🔄</span>
              <span>Close</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Section: Left User ID Checklist + Right Transactions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Panel: User ID No. Checklist */}
        <div className="lg:col-span-3 bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-blue-50/60 dark:bg-[#0a1226]">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allUsersChecked}
                disabled={userIds.length === 0}
                onChange={toggleAllUserIds}
                className="w-4 h-4 accent-blue-600 cursor-pointer"
              />
              <span className="text-sm font-bold text-gray-800 dark:text-gray-100">
                Select All User ID No.
              </span>
            </label>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {selectedUserIds.size} of {userIds.length} selected
            </div>
          </div>

          <div className="max-h-[460px] min-h-[280px] overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800">
            {loadingUsers ? (
              <div className="py-16 text-center text-xs text-gray-400 dark:text-gray-500">
                Loading User IDs...
              </div>
            ) : userIds.length === 0 ? (
              <div className="py-16 px-4 text-center text-xs text-gray-400 dark:text-gray-500">
                {selectedCollege === "Select"
                  ? "Select a College Name to load User ID numbers."
                  : "No User IDs found for this college."}
              </div>
            ) : (
              userIds.map((uid) => {
                const checked = selectedUserIds.has(uid);
                return (
                  <label
                    key={uid}
                    className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium cursor-pointer transition-colors ${
                      checked
                        ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300"
                        : "text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#162344]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleUserId(uid)}
                      className="w-4 h-4 accent-blue-600 cursor-pointer"
                    />
                    <span>{uid}</span>
                  </label>
                );
              })
            )}
          </div>
        </div>

        {/* Right Panel: Transactions Data Grid */}
        <div className="lg:col-span-9 bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                Transactions Table
              </span>
              <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                Transaction Records
              </h3>
            </div>
            {rows.length > 0 && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                Total Records : {rows.length}
              </span>
            )}
          </div>

          <div className="overflow-x-auto max-h-[460px] min-h-[280px]">
            <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
              {rows.length > 0 && (
                <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 font-bold">CollegeName</th>
                    <th className="py-3.5 px-4 font-bold">TransactionDate</th>
                    <th className="py-3.5 px-4 font-bold">Transaction Time</th>
                    <th className="py-3.5 px-4 font-bold">TransactionName</th>
                    <th className="py-3.5 px-4 font-bold">Type</th>
                    <th className="py-3.5 px-4 font-bold">AccessionNo</th>
                    <th className="py-3.5 px-4 font-bold">Title</th>
                    <th className="py-3.5 px-4 font-bold">IDNo</th>
                    <th className="py-3.5 px-4 font-bold">PersonName</th>
                    <th className="py-3.5 px-4 font-bold">PersonType</th>
                    <th className="py-3.5 px-4 font-bold">RenewalDate</th>
                    <th className="py-3.5 px-4 font-bold">UserID</th>
                    <th className="py-3.5 px-4 font-bold">UserName</th>
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={13} className="py-16 text-center text-gray-400 dark:text-gray-500">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        <span>Loading transactions...</span>
                      </div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="py-16 text-center text-gray-400 dark:text-gray-500">
                      {hasSearched
                        ? "No Record found."
                        : "Select College Name, check one or more User IDs, and click Show."}
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((item, idx) => (
                    <tr
                      key={`${item.AccessionNo ?? ""}-${item.UserID ?? ""}-${idx}`}
                      className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                    >
                      <td className="py-3 px-4">{item.CollegeName || "-"}</td>
                      <td className="py-3 px-4 font-semibold text-blue-600 dark:text-blue-400">
                        {item.TransactionDate || "-"}
                      </td>
                      <td className="py-3 px-4">{item["Transaction Time"] || "-"}</td>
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
                      <td className="py-3 px-4">{item.UserID ?? "-"}</td>
                      <td className="py-3 px-4">{item.UserName || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {rows.length > PAGE_SIZE && (
            <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs sm:text-sm">
              <span className="text-gray-500 dark:text-gray-400">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                {Math.min(currentPage * PAGE_SIZE, rows.length)} of {rows.length}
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
    </div>
  );
}
