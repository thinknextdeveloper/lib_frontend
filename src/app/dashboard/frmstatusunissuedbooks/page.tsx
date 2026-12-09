"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface UnissuedBookRecord {
  DateEntry: string | null;
  AccessionNo: string | number | null;
  Title: string | null;
  Author: string | null;
  Edition: string | null;
  Source: string | null;
  Publisher: string | null;
  ClassNo: string | null;
  BookNo: string | null;
}

function csvCell(val: string | number | null | undefined): string {
  const str = val != null ? String(val) : "";
  return `"${str.replace(/"/g, '""')}"`;
}

export default function FrmStatusUnissuedBooks() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");

  const [books, setBooks] = useState<UnissuedBookRecord[]>([]);
  const [totalUnissued, setTotalUnissued] = useState<number | string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [searchFilter, setSearchFilter] = useState<string>("");

  const [msg, setMsg] = useState<{
    text: string;
    type: "error" | "info" | "success" | "";
  }>({
    text: "",
    type: "",
  });

  const [pageSize, setPageSize] = useState<number | "All">(50);
  const [currentPage, setCurrentPage] = useState<number>(1);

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

  useEffect(() => {
    if (!selectedCollege || selectedCollege === "Select") {
      setBooks([]);
      setTotalUnissued("");
      setMsg({ text: "", type: "" });
      setCurrentPage(1);
      return;
    }

    let cancelled = false;
    async function loadUnissued() {
      setLoading(true);
      setMsg({ text: "", type: "" });
      setCurrentPage(1);

      try {
        const res = await reduxApiClient.get("status-unissued-books", {
          collegeName: selectedCollege,
        });
        if (cancelled) return;

        if (!res.success) {
          setBooks([]);
          setTotalUnissued("");
          setMsg({
            text:
              res.error?.message ||
              res.data?.message ||
              "Failed to load unissued books",
            type: "error",
          });
          return;
        }

        const data = res.data?.data;
        const list: UnissuedBookRecord[] = Array.isArray(data?.books)
          ? data.books
          : [];
        setBooks(list);
        setTotalUnissued(data?.totalUnissued ?? list.length);

        if (list.length === 0) {
          setMsg({ text: "No Record Found", type: "info" });
        }
      } catch (err: unknown) {
        if (cancelled) return;
        console.error("Error fetching unissued books:", err);
        setBooks([]);
        setTotalUnissued("");
        const errMsg =
          err instanceof Error
            ? err.message
            : "Network error loading unissued books";
        setMsg({ text: errMsg, type: "error" });
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadUnissued();
    return () => {
      cancelled = true;
    };
  }, [selectedCollege]);

  const handleExportToExcel = () => {
    if (books.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    const headers = [
      "Date Entry",
      "Accession No.",
      "Title",
      "Author",
      "Edition",
      "Source",
      "Publisher",
      "Class No.",
      "Book No.",
    ];

    const rows = books.map((b) => [
      csvCell(b.DateEntry),
      csvCell(b.AccessionNo),
      csvCell(b.Title),
      csvCell(b.Author),
      csvCell(b.Edition),
      csvCell(b.Source),
      csvCell(b.Publisher),
      csvCell(b.ClassNo),
      csvCell(b.BookNo),
    ]);

    const csvContent =
      "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Unissued_Books_${selectedCollege.replace(/[^a-zA-Z0-9]/g, "_")}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredBooks = useMemo(() => {
    if (!searchFilter.trim()) return books;
    const q = searchFilter.toLowerCase();
    return books.filter(
      (b) =>
        (b.AccessionNo != null && String(b.AccessionNo).toLowerCase().includes(q)) ||
        (b.Title && b.Title.toLowerCase().includes(q)) ||
        (b.Author && b.Author.toLowerCase().includes(q)) ||
        (b.Publisher && b.Publisher.toLowerCase().includes(q)) ||
        (b.Source && b.Source.toLowerCase().includes(q)) ||
        (b.ClassNo && b.ClassNo.toLowerCase().includes(q)) ||
        (b.BookNo && b.BookNo.toLowerCase().includes(q))
    );
  }, [books, searchFilter]);

  const totalPages = useMemo(() => {
    if (pageSize === "All" || filteredBooks.length === 0) return 1;
    return Math.ceil(filteredBooks.length / pageSize);
  }, [filteredBooks.length, pageSize]);

  const paginatedBooks = useMemo(() => {
    if (pageSize === "All") return filteredBooks;
    const start = (currentPage - 1) * pageSize;
    return filteredBooks.slice(start, start + pageSize);
  }, [filteredBooks, currentPage, pageSize]);

  const startIndex = useMemo(() => {
    if (filteredBooks.length === 0) return 0;
    if (pageSize === "All") return 1;
    return (currentPage - 1) * pageSize + 1;
  }, [filteredBooks.length, currentPage, pageSize]);

  const endIndex = useMemo(() => {
    if (filteredBooks.length === 0) return 0;
    if (pageSize === "All") return filteredBooks.length;
    return Math.min(currentPage * pageSize, filteredBooks.length);
  }, [filteredBooks.length, currentPage, pageSize]);

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Status Management</span>
            <span>/</span>
            <span>Unissued Books</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Unissued Books
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Select College Name to view all unissued books in StockRegister and export to Excel.
          </p>
        </div>

        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm ${
              msg.type === "error"
                ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                : msg.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                : "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
            }`}
          >
            <span>
              {msg.type === "error" ? "⚠️" : msg.type === "success" ? "✓" : "ℹ️"}
            </span>
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Controls Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-7 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <label
                htmlFor="uib-college"
                className="sm:col-span-3 text-sm font-semibold text-gray-700 dark:text-gray-300"
              >
                College Name <span className="text-red-500">*</span>
              </label>
              <div className="sm:col-span-9">
                <select
                  id="uib-college"
                  value={selectedCollege}
                  onChange={(e) => setSelectedCollege(e.target.value)}
                  disabled={loading}
                  className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition disabled:opacity-60"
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

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                <span>Total Unissued Books :</span>
                <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl font-bold">
                  {totalUnissued !== "" ? totalUnissued : "-"}
                </span>
              </div>

              {loading && (
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  <span className="inline-block w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  <span>Loading unissued books...</span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 flex sm:flex-row lg:flex-col gap-3 justify-end lg:justify-start">
            <button
              type="button"
              onClick={handleExportToExcel}
              disabled={books.length === 0 || loading}
              className={`w-full h-11 font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-xs ${
                books.length > 0 && !loading
                  ? "bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 border border-gray-200 dark:border-gray-800 cursor-not-allowed opacity-60"
              }`}
            >
              <span>📊</span>
              <span>Export To Excel ({books.length})</span>
            </button>

            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="w-full h-11 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <span>Close</span>
            </button>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Stock Register (Not Issued)
            </span>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span>Unissued Books List</span>
              {books.length > 0 && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                  {filteredBooks.length} records
                </span>
              )}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => {
                setSearchFilter(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Filter by Accession, Title, Author..."
              className="flex-1 md:w-64 h-9 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-xs sm:text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />

            <select
              value={String(pageSize)}
              onChange={(e) => {
                const v = e.target.value;
                setPageSize(v === "All" ? "All" : Number(v));
                setCurrentPage(1);
              }}
              className="h-9 px-2.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="50">50 / page</option>
              <option value="100">100 / page</option>
              <option value="250">250 / page</option>
              <option value="500">500 / page</option>
              <option value="All">All</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-xs sm:text-sm text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-gray-100 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55]">
              <tr>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap w-[100px]">
                  Date Entry
                </th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap w-[120px]">
                  Accession No.
                </th>
                <th className="py-2.5 px-3 font-bold min-w-[200px]">Title</th>
                <th className="py-2.5 px-3 font-bold min-w-[180px]">Author</th>
                <th className="py-2.5 px-3 font-bold w-[100px]">Edition</th>
                <th className="py-2.5 px-3 font-bold min-w-[120px]">Source</th>
                <th className="py-2.5 px-3 font-bold min-w-[120px]">Publisher</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap w-[90px]">
                  Class No.
                </th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap w-[90px]">
                  Book No.
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#1f2f55]">
              {loading ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 text-center text-gray-500 dark:text-gray-400"
                  >
                    Loading unissued books...
                  </td>
                </tr>
              ) : paginatedBooks.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 text-center text-gray-500 dark:text-gray-400"
                  >
                    {selectedCollege === "Select"
                      ? "Select College Name to view unissued books."
                      : "No Record Found"}
                  </td>
                </tr>
              ) : (
                paginatedBooks.map((item, idx) => (
                  <tr
                    key={`${item.AccessionNo ?? ""}-${idx}`}
                    className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20"
                  >
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {item.DateEntry || "-"}
                    </td>
                    <td className="py-2.5 px-3 font-semibold whitespace-nowrap">
                      {item.AccessionNo ?? "-"}
                    </td>
                    <td className="py-2.5 px-3">{item.Title || "-"}</td>
                    <td className="py-2.5 px-3">{item.Author || "-"}</td>
                    <td className="py-2.5 px-3">{item.Edition || "-"}</td>
                    <td className="py-2.5 px-3">{item.Source || "-"}</td>
                    <td className="py-2.5 px-3">{item.Publisher || "-"}</td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {item.ClassNo || "-"}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {item.BookNo || "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filteredBooks.length > 0 && (
          <div className="p-4 border-t border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
            <div>
              Showing{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {startIndex}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {endIndex}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-900 dark:text-white">
                {filteredBooks.length}
              </span>{" "}
              entries
            </div>

            {pageSize !== "All" && totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] bg-gray-50 dark:bg-[#0a1226] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold transition cursor-pointer"
                >
                  « First
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] bg-gray-50 dark:bg-[#0a1226] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold transition cursor-pointer"
                >
                  ‹ Prev
                </button>

                <span className="px-3 py-1.5 font-semibold text-xs text-gray-800 dark:text-gray-100 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-lg">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] bg-gray-50 dark:bg-[#0a1226] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold transition cursor-pointer"
                >
                  Next ›
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] bg-gray-50 dark:bg-[#0a1226] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold transition cursor-pointer"
                >
                  Last »
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
