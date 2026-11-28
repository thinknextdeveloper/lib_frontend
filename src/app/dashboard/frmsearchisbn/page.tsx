"use client";

import React, { useState, useEffect, useMemo, FormEvent } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface IsbnBookRecord {
  Title: string | null;
  AccessionNo: string | number | null;
  Author: string | null;
  Publisher: string | null;
  Edition: string | null;
  ISBN: string | null;
  ClassNo: string | null;
  BookNo: string | null;
  Year: string | number | null;
  Pages: string | number | null;
  Price: string | number | null;
  NetPrice: string | number | null;
  Location: string | null;
}

const PAGE_SIZE = 100;

export default function FrmSearchISBN() {
  const { user } = useAppSelector((state) => state.auth);

  // College & ISBN input
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [isbn, setIsbn] = useState<string>("");

  // Results & pagination
  const [books, setBooks] = useState<IsbnBookRecord[]>([]);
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

  // Search by ISBN (mirrors VB.NET search())
  const handleSearch = async (e?: FormEvent) => {
    if (e) e.preventDefault();

    if (!selectedCollege || selectedCollege === "Select") {
      setBooks([]);
      setHasSearched(false);
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });
    setHasSearched(true);
    setCurrentPage(1);

    try {
      const params = new URLSearchParams({
        collegeName: selectedCollege,
        isbn: isbn.trim(),
      });

      const res = await reduxApiClient.get(`search-isbn?${params.toString()}`);

      if (res.success) {
        const data: IsbnBookRecord[] = res.data?.data || [];
        setBooks(data);
        if (data.length === 0) {
          setMsg({ text: res.data?.message || "No Records are Found", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setBooks([]);
        setMsg({ text: res.error?.message || "No Records are Found", type: "error" });
      }
    } catch (err: any) {
      console.error("Error searching ISBN:", err);
      setBooks([]);
      setMsg({ text: err.message || "Server error searching ISBN", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // Export to Excel (CSV)
  const handleExportToExcel = () => {
    if (books.length === 0) return;

    const escapeCsv = (val: string | number | null | undefined) => {
      const str = val != null ? String(val) : "";
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Title",
      "AccessionNo",
      "Author",
      "Publisher",
      "Edition",
      "ISBN",
      "ClassNo",
      "BookNo",
      "Year",
      "Pages",
      "Price",
      "NetPrice",
      "Location",
    ];

    const rows = books.map((b) => [
      escapeCsv(b.Title),
      escapeCsv(b.AccessionNo),
      escapeCsv(b.Author),
      escapeCsv(b.Publisher),
      escapeCsv(b.Edition),
      escapeCsv(b.ISBN),
      escapeCsv(b.ClassNo),
      escapeCsv(b.BookNo),
      escapeCsv(b.Year),
      escapeCsv(b.Pages),
      escapeCsv(b.Price),
      escapeCsv(b.NetPrice),
      escapeCsv(b.Location),
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Search_ISBN_${(isbn.trim() || "all").replace(/[^a-zA-Z0-9_-]/g, "_")}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Close / Reset
  const handleCloseReset = () => {
    setSelectedCollege("Select");
    setIsbn("");
    setBooks([]);
    setHasSearched(false);
    setCurrentPage(1);
    setMsg({ text: "", type: "" });
  };

  const totalPages = Math.max(1, Math.ceil(books.length / PAGE_SIZE));
  const paginatedBooks = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return books.slice(start, start + PAGE_SIZE);
  }, [books, currentPage]);

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Search Management</span>
            <span>/</span>
            <span>Search ISBN No.</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Search ISBN No.
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Search Stock Register books by College Name and ISBN Number.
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

      {/* Enter ISBN NO Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-7 shadow-sm">
        <div className="border-b border-gray-100 dark:border-gray-800 pb-3 mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <span className="p-1.5 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-lg text-sm">
              📖
            </span>
            Enter ISBN NO
          </h2>
        </div>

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
                    setBooks([]);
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

            {/* Enter ISBN No. */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <label className="sm:col-span-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Enter ISBN No.
              </label>
              <div className="sm:col-span-9">
                <input
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="Enter ISBN number"
                  className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition placeholder:text-gray-400"
                />
              </div>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="lg:col-span-4 flex sm:flex-row lg:flex-col gap-3 justify-end lg:justify-start">
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>🔍</span>
              )}
              <span>Search</span>
            </button>

            <button
              type="button"
              onClick={handleExportToExcel}
              disabled={books.length === 0}
              className={`w-full h-11 font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-xs ${
                books.length > 0
                  ? "bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 border border-gray-200 dark:border-gray-800 cursor-not-allowed opacity-60"
              }`}
            >
              <span>📊</span>
              <span>Export to Excel</span>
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
          <div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Stock Register
            </span>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
              Total Books
            </h3>
          </div>
          {books.length > 0 && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Total Record Found : {books.length}
            </span>
          )}
        </div>

        <div className="overflow-x-auto max-h-[480px] min-h-[250px]">
          <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
            {books.length > 0 && (
              <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 font-bold">Title</th>
                  <th className="py-3.5 px-4 font-bold">AccessionNo</th>
                  <th className="py-3.5 px-4 font-bold">Author</th>
                  <th className="py-3.5 px-4 font-bold">Publisher</th>
                  <th className="py-3.5 px-4 font-bold">Edition</th>
                  <th className="py-3.5 px-4 font-bold">ISBN</th>
                  <th className="py-3.5 px-4 font-bold">ClassNo</th>
                  <th className="py-3.5 px-4 font-bold">BookNo</th>
                  <th className="py-3.5 px-4 font-bold">Year</th>
                  <th className="py-3.5 px-4 font-bold">Pages</th>
                  <th className="py-3.5 px-4 font-bold">Price</th>
                  <th className="py-3.5 px-4 font-bold">NetPrice</th>
                  <th className="py-3.5 px-4 font-bold">Location</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={13} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Searching books by ISBN...</span>
                    </div>
                  </td>
                </tr>
              ) : books.length === 0 ? (
                <tr>
                  <td colSpan={13} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    {hasSearched
                      ? "No Records are Found."
                      : "Select College Name, enter ISBN No., and click Search."}
                  </td>
                </tr>
              ) : (
                paginatedBooks.map((item, idx) => (
                  <tr
                    key={`${item.AccessionNo ?? idx}-${idx}`}
                    className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                      {item.Title || "-"}
                    </td>
                    <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">
                      {item.AccessionNo ?? "-"}
                    </td>
                    <td className="py-3 px-4">{item.Author || "-"}</td>
                    <td className="py-3 px-4">{item.Publisher || "-"}</td>
                    <td className="py-3 px-4">{item.Edition || "-"}</td>
                    <td className="py-3 px-4">{item.ISBN || "-"}</td>
                    <td className="py-3 px-4">{item.ClassNo || "-"}</td>
                    <td className="py-3 px-4">{item.BookNo || "-"}</td>
                    <td className="py-3 px-4">{item.Year ?? "-"}</td>
                    <td className="py-3 px-4">{item.Pages ?? "-"}</td>
                    <td className="py-3 px-4">{item.Price != null ? item.Price : "-"}</td>
                    <td className="py-3 px-4">{item.NetPrice != null ? item.NetPrice : "-"}</td>
                    <td className="py-3 px-4">{item.Location || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {books.length > PAGE_SIZE && (
          <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, books.length)} of {books.length}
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
