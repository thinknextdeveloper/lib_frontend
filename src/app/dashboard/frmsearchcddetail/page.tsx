"use client";

import React, { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface SearchCdDetailRow {
  CollegeName: string | null;
  Date: string | null;
  CDID: string | number | null;
  CDType: string | null;
  Title: string | null;
  VolumeNo: string | number | null;
  Author: string | null;
  Publisher: string | null;
  Month: string | null;
  Year: string | number | null;
  Remarks: string | null;
  UserID: string | null;
}

const MONTHS = [
  "Select",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function csvCell(val: string | number | null | undefined): string {
  const str = val != null ? String(val) : "";
  return `"${str.replace(/"/g, '""')}"`;
}

export default function FrmSearchCDDetail() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [publishers, setPublishers] = useState<string[]>([]);
  const [selectedPublisher, setSelectedPublisher] = useState<string>("Select");
  const [selectedMonth, setSelectedMonth] = useState<string>("Select");
  const [year, setYear] = useState<string>("");

  const [title, setTitle] = useState<string>("");
  const [allTitles, setAllTitles] = useState<string[]>([]);
  const [showTitleSuggest, setShowTitleSuggest] = useState<boolean>(false);
  const titleBoxRef = useRef<HTMLDivElement>(null);

  const [author, setAuthor] = useState<string>("");
  const [allAuthors, setAllAuthors] = useState<string[]>([]);
  const [showAuthorSuggest, setShowAuthorSuggest] = useState<boolean>(false);
  const authorBoxRef = useRef<HTMLDivElement>(null);

  const [rows, setRows] = useState<SearchCdDetailRow[]>([]);
  const [loadingLookups, setLoadingLookups] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  const [pageSize, setPageSize] = useState<number | "All">(100);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [msg, setMsg] = useState<{
    text: string;
    type: "error" | "info" | "success" | "";
  }>({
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

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        titleBoxRef.current &&
        !titleBoxRef.current.contains(e.target as Node)
      ) {
        setShowTitleSuggest(false);
      }
      if (
        authorBoxRef.current &&
        !authorBoxRef.current.contains(e.target as Node)
      ) {
        setShowAuthorSuggest(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const loadLookupsForCollege = async (college: string) => {
    if (!college || college === "Select") {
      setPublishers([]);
      setSelectedPublisher("Select");
      setAllTitles([]);
      setAllAuthors([]);
      return;
    }

    setLoadingLookups(true);
    try {
      const res = await reduxApiClient.get("search-cd-detail/lookups", {
        collegeName: college,
      });
      if (res.success && res.data?.data) {
        const d = res.data.data;
        setPublishers(Array.isArray(d.publishers) ? d.publishers : []);
        setAllTitles(Array.isArray(d.titles) ? d.titles : []);
        setAllAuthors(Array.isArray(d.authors) ? d.authors : []);
      } else {
        setPublishers([]);
        setAllTitles([]);
        setAllAuthors([]);
      }
      setSelectedPublisher("Select");
    } catch {
      setPublishers([]);
      setAllTitles([]);
      setAllAuthors([]);
      setSelectedPublisher("Select");
    } finally {
      setLoadingLookups(false);
    }
  };

  const handleCollegeChange = (college: string) => {
    setSelectedCollege(college);
    setRows([]);
    setHasSearched(false);
    setMsg({ text: "", type: "" });
    loadLookupsForCollege(college);
  };

  const filteredTitleSuggestions = useMemo(() => {
    const q = title.trim().toLowerCase();
    if (!q) return [];
    return allTitles.filter((t) => t.toLowerCase().startsWith(q)).slice(0, 150);
  }, [allTitles, title]);

  const filteredAuthorSuggestions = useMemo(() => {
    const q = author.trim().toLowerCase();
    if (!q) return [];
    return allAuthors.filter((a) => a.toLowerCase().startsWith(q)).slice(0, 150);
  }, [allAuthors, author]);

  const handleSearch = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setShowTitleSuggest(false);
    setShowAuthorSuggest(false);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setRows([]);
      setHasSearched(false);
      setMsg({ text: "Select College Name.", type: "error" });
      return;
    }

    setLoading(true);
    setHasSearched(true);
    setCurrentPage(1);

    try {
      const params: Record<string, string> = {
        collegeName: selectedCollege,
      };
      if (selectedPublisher && selectedPublisher !== "Select") {
        params.publisher = selectedPublisher;
      }
      if (selectedMonth && selectedMonth !== "Select") {
        params.month = selectedMonth;
      }
      if (year.trim()) {
        params.year = year.trim();
      }
      if (title.trim()) {
        params.title = title.trim();
      }
      if (author.trim()) {
        params.author = author.trim();
      }

      const res = await reduxApiClient.get("search-cd-detail", params);
      if (!res.success) {
        setRows([]);
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to search CD details",
          type: "error",
        });
        return;
      }

      const list: SearchCdDetailRow[] = Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      setRows(list);
      if (list.length === 0) {
        setMsg({ text: "No Record Found", type: "info" });
      }
    } catch (err: unknown) {
      console.error("Error searching CD detail:", err);
      setRows([]);
      const errMsg =
        err instanceof Error ? err.message : "Network error searching CD details";
      setMsg({ text: errMsg, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleExportToExcel = () => {
    if (rows.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    const headers = [
      "CollegeName",
      "Date",
      "CDID",
      "CDType",
      "Title",
      "VolumeNo",
      "Author",
      "Publisher",
      "Month",
      "Year",
      "Remarks",
      "UserID",
    ];

    const csvRows = rows.map((r) => [
      csvCell(r.CollegeName),
      csvCell(r.Date),
      csvCell(r.CDID),
      csvCell(r.CDType),
      csvCell(r.Title),
      csvCell(r.VolumeNo),
      csvCell(r.Author),
      csvCell(r.Publisher),
      csvCell(r.Month),
      csvCell(r.Year),
      csvCell(r.Remarks),
      csvCell(r.UserID),
    ]);

    const csvContent =
      "\uFEFF" + [headers.join(","), ...csvRows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `CD_Details_${selectedCollege.replace(/[^a-zA-Z0-9]/g, "_")}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const totalPages = useMemo(() => {
    if (pageSize === "All" || rows.length === 0) return 1;
    return Math.ceil(rows.length / pageSize);
  }, [rows.length, pageSize]);

  const paginatedRows = useMemo(() => {
    if (pageSize === "All") return rows;
    const start = (currentPage - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, currentPage, pageSize]);

  const startIndex = useMemo(() => {
    if (rows.length === 0) return 0;
    if (pageSize === "All") return 1;
    return (currentPage - 1) * pageSize + 1;
  }, [rows.length, currentPage, pageSize]);

  const endIndex = useMemo(() => {
    if (rows.length === 0) return 0;
    if (pageSize === "All") return rows.length;
    return Math.min(currentPage * pageSize, rows.length);
  }, [rows.length, currentPage, pageSize]);

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Search</span>
            <span>/</span>
            <span>Search CD Detail</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Search CD Detail
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Search CD stock records by College Name, Publisher, Month, Year, Title, and Author.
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

      {/* Search Filters Card matching screenshot */}
      <form
        onSubmit={handleSearch}
        className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm space-y-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left column: College Name, Publisher, Month + Year */}
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 items-center">
              <label
                htmlFor="scd-college"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-9">
                <select
                  id="scd-college"
                  value={selectedCollege}
                  onChange={(e) => handleCollegeChange(e.target.value)}
                  className="w-full h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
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

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 items-center">
              <label
                htmlFor="scd-publisher"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Publisher
              </label>
              <div className="sm:col-span-9">
                <select
                  id="scd-publisher"
                  value={selectedPublisher}
                  onMouseDown={() => {
                    if (!selectedCollege || selectedCollege === "Select") {
                      setMsg({ text: "Select College Name", type: "error" });
                    }
                  }}
                  onChange={(e) => setSelectedPublisher(e.target.value)}
                  disabled={loadingLookups}
                  className="w-full h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                >
                  <option value="Select">
                    {loadingLookups ? "Loading..." : "Select"}
                  </option>
                  {publishers.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 items-center">
              <label
                htmlFor="scd-month"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Month
              </label>
              <div className="sm:col-span-9 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-6">
                  <select
                    id="scd-month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="w-full h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {MONTHS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <label
                  htmlFor="scd-year"
                  className="sm:col-span-2 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider sm:text-right"
                >
                  Year
                </label>
                <div className="sm:col-span-4">
                  <input
                    id="scd-year"
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="Year"
                    className="w-full h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Title, Author, Buttons */}
          <div className="lg:col-span-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 items-center">
              <label
                htmlFor="scd-title"
                className="sm:col-span-2 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Title
              </label>
              <div ref={titleBoxRef} className="sm:col-span-10 relative">
                <input
                  id="scd-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setShowTitleSuggest(true);
                  }}
                  onFocus={() => {
                    if (title.trim()) setShowTitleSuggest(true);
                  }}
                  placeholder="Enter Title (optional)"
                  autoComplete="off"
                  className="w-full h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                {showTitleSuggest && filteredTitleSuggestions.length > 0 && (
                  <ul className="absolute z-30 left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white dark:bg-[#0f1933] border border-gray-200 dark:border-[#1f2f55] rounded-xl shadow-lg text-xs sm:text-sm">
                    {filteredTitleSuggestions.map((t) => (
                      <li key={t}>
                        <button
                          type="button"
                          onClick={() => {
                            setTitle(t);
                            setShowTitleSuggest(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                        >
                          {t}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 items-center">
              <label
                htmlFor="scd-author"
                className="sm:col-span-2 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Author
              </label>
              <div ref={authorBoxRef} className="sm:col-span-10 relative">
                <input
                  id="scd-author"
                  type="text"
                  value={author}
                  onChange={(e) => {
                    setAuthor(e.target.value);
                    setShowAuthorSuggest(true);
                  }}
                  onFocus={() => {
                    if (author.trim()) setShowAuthorSuggest(true);
                  }}
                  placeholder="Enter Author (optional)"
                  autoComplete="off"
                  className="w-full h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                {showAuthorSuggest && filteredAuthorSuggestions.length > 0 && (
                  <ul className="absolute z-30 left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white dark:bg-[#0f1933] border border-gray-200 dark:border-[#1f2f55] rounded-xl shadow-lg text-xs sm:text-sm">
                    {filteredAuthorSuggestions.map((a) => (
                      <li key={a}>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthor(a);
                            setShowAuthorSuggest(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                        >
                          {a}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-0.5">
              <button
                type="submit"
                disabled={loading}
                className="h-10 px-6 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
              >
                {loading ? "Searching..." : "Search"}
              </button>
              <button
                type="button"
                onClick={handleExportToExcel}
                disabled={loading}
                className="h-10 px-5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold text-sm rounded-xl shadow-xs transition cursor-pointer"
              >
                Export To Excel
              </button>
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="h-10 px-5 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Results Table */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              stockCD Records
            </span>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span>CD Search Results</span>
              {hasSearched && (
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                  {rows.length} records
                </span>
              )}
            </h3>
          </div>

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

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-xs sm:text-sm text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-gray-100 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55]">
              <tr>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                  CollegeName
                </th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">Date</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">CDID</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                  CDType
                </th>
                <th className="py-2.5 px-3 font-bold min-w-[180px]">Title</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                  VolumeNo
                </th>
                <th className="py-2.5 px-3 font-bold min-w-[150px]">Author</th>
                <th className="py-2.5 px-3 font-bold min-w-[140px]">
                  Publisher
                </th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">Month</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">Year</th>
                <th className="py-2.5 px-3 font-bold min-w-[120px]">Remarks</th>
                <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                  UserID
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#1f2f55]">
              {loading ? (
                <tr>
                  <td
                    colSpan={12}
                    className="py-10 text-center text-gray-500 dark:text-gray-400"
                  >
                    Searching CD records...
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={12}
                    className="py-10 text-center text-gray-500 dark:text-gray-400"
                  >
                    {hasSearched
                      ? "No Record Found"
                      : "Select College Name and click Search."}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((r, idx) => (
                  <tr
                    key={`${r.CDID ?? ""}-${idx}`}
                    className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20"
                  >
                    <td className="py-2 px-3 whitespace-nowrap">
                      {r.CollegeName || ""}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {r.Date || ""}
                    </td>
                    <td className="py-2 px-3 font-semibold whitespace-nowrap">
                      {r.CDID ?? ""}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {r.CDType || ""}
                    </td>
                    <td className="py-2 px-3">{r.Title || ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {r.VolumeNo ?? ""}
                    </td>
                    <td className="py-2 px-3">{r.Author || ""}</td>
                    <td className="py-2 px-3">{r.Publisher || ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {r.Month || ""}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {r.Year ?? ""}
                    </td>
                    <td className="py-2 px-3">{r.Remarks || ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      {r.UserID || ""}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {rows.length > 0 && (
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
                {rows.length}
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
