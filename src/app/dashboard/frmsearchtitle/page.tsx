"use client";

import React, { useState, useEffect, useMemo, useRef, FormEvent } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface IssuedTitleBook {
  Title: string | null;
  AccessionNo: string | number | null;
  Author: string | null;
  IDNo: string | number | null;
  WhomIssued: string | null;
  LastReturnDate: string | null;
  Type: string | null;
}

interface UnissuedTitleBook {
  Title: string | null;
  AccessionNo: string | number | null;
  Author: string | null;
  Edition: string | null;
  Location: string | null;
}

const PAGE_SIZE = 100;

export default function FrmSearchTitle() {
  const { user } = useAppSelector((state) => state.auth);

  // College & title input + autocomplete suggestions
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [title, setTitle] = useState<string>("");
  const [allTitles, setAllTitles] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const suggestBoxRef = useRef<HTMLDivElement>(null);

  // Results & counts
  const [issuedBooks, setIssuedBooks] = useState<IssuedTitleBook[]>([]);
  const [unissuedBooks, setUnissuedBooks] = useState<UnissuedTitleBook[]>([]);
  const [studentCount, setStudentCount] = useState<number>(0);
  const [staffCount, setStaffCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [issuedPage, setIssuedPage] = useState<number>(1);
  const [unissuedPage, setUnissuedPage] = useState<number>(1);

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

  // Close suggestions dropdown on outside click
  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (suggestBoxRef.current && !suggestBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Load distinct titles when College changes (mirrors cmbcollegename_SelectedIndexChanged -> listtitle1())
  const fetchTitleSuggestions = async (college: string) => {
    if (!college || college === "Select") {
      setAllTitles([]);
      return;
    }
    try {
      const params = new URLSearchParams({
        collegeName: college,
        query: "",
      });
      const res = await reduxApiClient.get(`search-title/suggestions?${params.toString()}`);
      if (res.success && Array.isArray(res.data?.data)) {
        setAllTitles(res.data.data);
      } else {
        setAllTitles([]);
      }
    } catch {
      setAllTitles([]);
    }
  };

  // Mirrors WinForms AutoCompleteMode.Suggest: show only while typing, matching from start
  const filteredTitles = useMemo(() => {
    const q = title.trim().toLowerCase();
    if (!q) return [];
    return allTitles.filter((t) => t.toLowerCase().startsWith(q)).slice(0, 200);
  }, [allTitles, title]);

  // Search Issued & UnIssued Books (mirrors BtnSearch_Click)
  const handleSearch = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setShowSuggestions(false);

    if (!selectedCollege || selectedCollege === "Select") {
      setIssuedBooks([]);
      setUnissuedBooks([]);
      setStudentCount(0);
      setStaffCount(0);
      setHasSearched(false);
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });
    setHasSearched(true);
    setIssuedPage(1);
    setUnissuedPage(1);

    try {
      const params = new URLSearchParams({
        collegeName: selectedCollege,
        title: title.trim(),
      });

      const res = await reduxApiClient.get(`search-title?${params.toString()}`);

      if (res.success) {
        const data = res.data?.data || {};
        const issued: IssuedTitleBook[] = data.issuedBooks || [];
        const unissued: UnissuedTitleBook[] = data.unissuedBooks || [];

        setIssuedBooks(issued);
        setUnissuedBooks(unissued);
        setStudentCount(data.studentCount ?? 0);
        setStaffCount(data.staffCount ?? 0);

        if (issued.length === 0 && unissued.length === 0) {
          setMsg({ text: res.data?.message || "_No Record Found_", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setIssuedBooks([]);
        setUnissuedBooks([]);
        setStudentCount(0);
        setStaffCount(0);
        setMsg({ text: res.error?.message || "_No Record Found_", type: "error" });
      }
    } catch (err: any) {
      console.error("Error searching title books:", err);
      setIssuedBooks([]);
      setUnissuedBooks([]);
      setStudentCount(0);
      setStaffCount(0);
      setMsg({ text: err.message || "Server error searching title books", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // Close / Reset
  const handleCloseReset = () => {
    setSelectedCollege("Select");
    setTitle("");
    setAllTitles([]);
    setShowSuggestions(false);
    setIssuedBooks([]);
    setUnissuedBooks([]);
    setStudentCount(0);
    setStaffCount(0);
    setHasSearched(false);
    setIssuedPage(1);
    setUnissuedPage(1);
    setMsg({ text: "", type: "" });
  };

  const issuedTotalPages = Math.max(1, Math.ceil(issuedBooks.length / PAGE_SIZE));
  const paginatedIssued = useMemo(() => {
    const start = (issuedPage - 1) * PAGE_SIZE;
    return issuedBooks.slice(start, start + PAGE_SIZE);
  }, [issuedBooks, issuedPage]);

  const unissuedTotalPages = Math.max(1, Math.ceil(unissuedBooks.length / PAGE_SIZE));
  const paginatedUnissued = useMemo(() => {
    const start = (unissuedPage - 1) * PAGE_SIZE;
    return unissuedBooks.slice(start, start + PAGE_SIZE);
  }, [unissuedBooks, unissuedPage]);

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Search Management</span>
            <span>/</span>
            <span>Search Title</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Search Title
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Search Issued and UnIssued books in Stock Register by College Name and Title.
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

      {/* Search Books Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-7 shadow-sm">
        <div className="border-b border-gray-100 dark:border-gray-800 pb-3 mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <span className="p-1.5 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-lg text-sm">
              📚
            </span>
            Search Books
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
                    const col = e.target.value;
                    setSelectedCollege(col);
                    setTitle("");
                    setShowSuggestions(false);
                    setIssuedBooks([]);
                    setUnissuedBooks([]);
                    setStudentCount(0);
                    setStaffCount(0);
                    setHasSearched(false);
                    setMsg({ text: "", type: "" });
                    fetchTitleSuggestions(col);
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

            {/* Enter Title */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <label className="sm:col-span-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Enter Title
              </label>
              <div ref={suggestBoxRef} className="sm:col-span-9 relative">
                <input
                  type="text"
                  value={title}
                  onFocus={() => {
                    if (selectedCollege !== "Select" && title.trim().length > 0) {
                      setShowSuggestions(true);
                    }
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTitle(val);
                    setShowSuggestions(selectedCollege !== "Select" && val.trim().length > 0);
                  }}
                  placeholder="Enter book title"
                  autoComplete="off"
                  className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition placeholder:text-gray-400"
                />
                {showSuggestions && filteredTitles.length > 0 && (
                  <ul className="absolute z-30 mt-1 w-full max-h-60 overflow-y-auto bg-white dark:bg-[#0f1a36] border border-gray-200 dark:border-[#1f2f55] rounded-xl shadow-lg divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                    {filteredTitles.map((item, i) => (
                      <li
                        key={`${item}-${i}`}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setTitle(item);
                          setShowSuggestions(false);
                        }}
                        className="px-3.5 py-2 cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/40 text-gray-800 dark:text-gray-200 truncate"
                        title={item}
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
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
              onClick={handleCloseReset}
              className="w-full h-11 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <span>🔄</span>
              <span>Close</span>
            </button>
          </div>
        </form>
      </div>

      {/* Split Panels: Issued Books Detail & UnIssued Books Details */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Left Panel: Issued Books Detail */}
        <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                Currently Issued
              </span>
              <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                Issued Books Detail
              </h3>
            </div>
            {issuedBooks.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                  Student: {studentCount}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                  Staff: {staffCount}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  Total Issued Books : {issuedBooks.length}
                </span>
              </div>
            )}
          </div>

          <div className="overflow-x-auto max-h-[460px] min-h-[260px]">
            <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
              {issuedBooks.length > 0 && (
                <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 font-bold">Title</th>
                    <th className="py-3.5 px-4 font-bold">Accession No.</th>
                    <th className="py-3.5 px-4 font-bold">Author</th>
                    <th className="py-3.5 px-4 font-bold">ID No.</th>
                    <th className="py-3.5 px-4 font-bold">Whom Issued</th>
                    <th className="py-3.5 px-4 font-bold">Last Return Date</th>
                    <th className="py-3.5 px-4 font-bold">Type</th>
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-gray-400 dark:text-gray-500">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        <span>Searching issued books...</span>
                      </div>
                    </td>
                  </tr>
                ) : issuedBooks.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-gray-400 dark:text-gray-500">
                      {hasSearched
                        ? "No issued books found."
                        : "Select College Name, enter Title, and click Search."}
                    </td>
                  </tr>
                ) : (
                  paginatedIssued.map((b, idx) => (
                    <tr
                      key={`${b.AccessionNo ?? idx}-${idx}`}
                      className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                        {b.Title || "-"}
                      </td>
                      <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">
                        {b.AccessionNo ?? "-"}
                      </td>
                      <td className="py-3 px-4">{b.Author || "-"}</td>
                      <td className="py-3 px-4">{b.IDNo ?? "-"}</td>
                      <td className="py-3 px-4">{b.WhomIssued || "-"}</td>
                      <td className="py-3 px-4">{b.LastReturnDate || "-"}</td>
                      <td className="py-3 px-4">{b.Type || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {issuedBooks.length > PAGE_SIZE && (
            <div className="p-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs">
              <span className="text-gray-500 dark:text-gray-400">
                {(issuedPage - 1) * PAGE_SIZE + 1}–
                {Math.min(issuedPage * PAGE_SIZE, issuedBooks.length)} of {issuedBooks.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={issuedPage === 1}
                  onClick={() => setIssuedPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <span className="font-semibold">
                  {issuedPage}/{issuedTotalPages}
                </span>
                <button
                  type="button"
                  disabled={issuedPage === issuedTotalPages}
                  onClick={() => setIssuedPage((p) => Math.min(issuedTotalPages, p + 1))}
                  className="px-2.5 py-1 rounded border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: UnIssued Books Details */}
        <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                Available in Stock
              </span>
              <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                UnIssued Books Details
              </h3>
            </div>
            {unissuedBooks.length > 0 && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                Total Unissued Books : {unissuedBooks.length}
              </span>
            )}
          </div>

          <div className="overflow-x-auto max-h-[460px] min-h-[260px]">
            <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
              {unissuedBooks.length > 0 && (
                <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 font-bold">Title</th>
                    <th className="py-3.5 px-4 font-bold">Accession No.</th>
                    <th className="py-3.5 px-4 font-bold">Author</th>
                    <th className="py-3.5 px-4 font-bold">Edition</th>
                    <th className="py-3.5 px-4 font-bold">Location</th>
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-gray-400 dark:text-gray-500">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        <span>Searching unissued books...</span>
                      </div>
                    </td>
                  </tr>
                ) : unissuedBooks.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-gray-400 dark:text-gray-500">
                      {hasSearched
                        ? "No unissued books found."
                        : "Select College Name, enter Title, and click Search."}
                    </td>
                  </tr>
                ) : (
                  paginatedUnissued.map((b, idx) => (
                    <tr
                      key={`${b.AccessionNo ?? idx}-${idx}`}
                      className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                        {b.Title || "-"}
                      </td>
                      <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">
                        {b.AccessionNo ?? "-"}
                      </td>
                      <td className="py-3 px-4">{b.Author || "-"}</td>
                      <td className="py-3 px-4">{b.Edition || "-"}</td>
                      <td className="py-3 px-4">{b.Location || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {unissuedBooks.length > PAGE_SIZE && (
            <div className="p-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs">
              <span className="text-gray-500 dark:text-gray-400">
                {(unissuedPage - 1) * PAGE_SIZE + 1}–
                {Math.min(unissuedPage * PAGE_SIZE, unissuedBooks.length)} of {unissuedBooks.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={unissuedPage === 1}
                  onClick={() => setUnissuedPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <span className="font-semibold">
                  {unissuedPage}/{unissuedTotalPages}
                </span>
                <button
                  type="button"
                  disabled={unissuedPage === unissuedTotalPages}
                  onClick={() => setUnissuedPage((p) => Math.min(unissuedTotalPages, p + 1))}
                  className="px-2.5 py-1 rounded border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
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
