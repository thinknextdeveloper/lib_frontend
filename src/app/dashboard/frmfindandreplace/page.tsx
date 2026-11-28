"use client";

import React, { useState, useEffect, useRef, FormEvent } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

type SearchField =
  | "Place"
  | "Publisher"
  | "Source"
  | "Title"
  | "Author"
  | "Category"
  | "ClassNo"
  | "BookNo";

const FIELD_OPTIONS: { value: SearchField; label: string }[] = [
  { value: "Place", label: "Place" },
  { value: "Publisher", label: "Publisher" },
  { value: "Source", label: "Source" },
  { value: "Title", label: "Title" },
  { value: "Author", label: "Author" },
  { value: "Category", label: "Category" },
  { value: "ClassNo", label: "Class No" },
  { value: "BookNo", label: "Book No" },
];

interface StockMatchRow {
  AccessionNo: string | number;
  FieldValue: string | null;
}

export default function FrmFindAndReplace() {
  const { user } = useAppSelector((state) => state.auth);

  // College & field selection
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [selectedField, setSelectedField] = useState<SearchField | null>(null);
  const [loadingSuggestions, setLoadingSuggestions] = useState<boolean>(false);

  // Find / Replace inputs & autocomplete suggestions (mirrors VB.NET AutoCompleteCustomSource)
  const [findText, setFindText] = useState<string>("");
  const [replaceWith, setReplaceWith] = useState<string>("");
  const [allSuggestions, setAllSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const suggestBoxRef = useRef<HTMLDivElement>(null);

  // Grid & row selection
  const [rows, setRows] = useState<StockMatchRow[]>([]);
  const [selectedAccessions, setSelectedAccessions] = useState<Set<string>>(new Set());
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  // Loading & confirmation modal
  const [loading, setLoading] = useState<boolean>(false);
  const [updating, setUpdating] = useState<boolean>(false);
  const [confirmReplaceAll, setConfirmReplaceAll] = useState<boolean>(false);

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

  // Load all distinct values dynamically (mirrors VB.NET listtitle1() with @Title = '%%')
  const fetchSuggestions = async (college: string, field: SearchField | null) => {
    if (!college || college === "Select" || !field) {
      setAllSuggestions([]);
      return;
    }
    setLoadingSuggestions(true);
    try {
      const params = new URLSearchParams({
        collegeName: college,
        field,
        query: "",
      });
      const res = await reduxApiClient.get(`find-replace/suggestions?${params.toString()}`);
      if (res.success && Array.isArray(res.data?.data)) {
        setAllSuggestions(res.data.data);
      } else {
        setAllSuggestions([]);
      }
    } catch {
      setAllSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  // Mirrors WinForms AutoCompleteMode.Suggest: prefix (startsWith) match
  const filteredSuggestions = React.useMemo(() => {
    const q = findText.trim().toLowerCase();
    if (!q) return allSuggestions.slice(0, 200);
    return allSuggestions.filter((item) => item.toLowerCase().startsWith(q)).slice(0, 200);
  }, [allSuggestions, findText]);

  // Handle College Change (mirrors cmbcollegename_SelectedIndexChanged)
  const handleCollegeChange = (college: string) => {
    setSelectedCollege(college);
    setRows([]);
    setSelectedAccessions(new Set());
    setHasSearched(false);
    setFindText("");
    setReplaceWith("");
    setMsg({ text: "", type: "" });
    if (college && college !== "Select") {
      setSelectedField("Place");
      fetchSuggestions(college, "Place");
    } else {
      setSelectedField(null);
      setAllSuggestions([]);
    }
  };

  // Handle Radio Click / Change (mirrors check() + listtitle1())
  const handleFieldClick = (field: SearchField) => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Please select CollegeName", type: "error" });
      return;
    }
    setSelectedField(field);
    setRows([]);
    setSelectedAccessions(new Set());
    setHasSearched(false);
    setFindText("");
    setShowSuggestions(false);
    setMsg({ text: "", type: "" });
    fetchSuggestions(selectedCollege, field);
  };

  // Find matching rows (mirrors btnFind_Click)
  const handleFind = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setShowSuggestions(false);

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Please select CollegeName", type: "error" });
      return;
    }
    if (!selectedField) {
      setMsg({ text: "Please select a field to Find", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });
    setHasSearched(true);

    try {
      const params = new URLSearchParams({
        collegeName: selectedCollege,
        field: selectedField,
        findText: findText.trim(),
      });

      const res = await reduxApiClient.get(`find-replace/find?${params.toString()}`);

      if (res.success) {
        const data: StockMatchRow[] = res.data?.data || [];
        setRows(data);
        setSelectedAccessions(new Set());
        if (data.length === 0) {
          setMsg({ text: res.data?.message || "Sorry! no record found", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setRows([]);
        setSelectedAccessions(new Set());
        setMsg({ text: res.error?.message || "Sorry! no record found", type: "error" });
      }
    } catch (err: any) {
      console.error("Error finding records:", err);
      setRows([]);
      setSelectedAccessions(new Set());
      setMsg({ text: err.message || "An unexpected error occurred", type: "error" });
    } finally {
      setLoading(false);
    }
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

  // Toggle select-all checkbox (mirrors chkall_CheckedChanged)
  const allChecked = rows.length > 0 && selectedAccessions.size === rows.length;
  const toggleAll = () => {
    if (allChecked) {
      setSelectedAccessions(new Set());
    } else {
      setSelectedAccessions(new Set(rows.map((r) => String(r.AccessionNo))));
    }
  };

  // Replace selected rows (mirrors btnGo_Click)
  const handleReplaceSelected = async () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Please select CollegeName", type: "error" });
      return;
    }
    if (!selectedField) {
      setMsg({ text: "Please select a field to Find", type: "error" });
      return;
    }
    if (rows.length === 0) {
      setMsg({ text: "Find records first before replacing", type: "error" });
      return;
    }
    if (selectedAccessions.size === 0) {
      setMsg({ text: "Please select at least one record to update", type: "error" });
      return;
    }

    setUpdating(true);
    setMsg({ text: "", type: "" });

    try {
      const res = await reduxApiClient.post("find-replace/replace-selected", {
        collegeName: selectedCollege,
        field: selectedField,
        findText: findText.trim(),
        replaceWith,
        accessionNos: Array.from(selectedAccessions),
      });

      if (res.success) {
        setRows([]);
        setSelectedAccessions(new Set());
        setHasSearched(false);
        setFindText("");
        setReplaceWith("");
        setMsg({ text: res.data?.message || "Successfully Updated", type: "success" });
        fetchSuggestions(selectedCollege, selectedField);
      } else {
        setMsg({ text: res.error?.message || "Failed to update records", type: "error" });
      }
    } catch (err: any) {
      setMsg({ text: err.message || "Failed to update records", type: "error" });
    } finally {
      setUpdating(false);
    }
  };

  // Replace All (mirrors btnReplaceAll_Click)
  const handleReplaceAllClick = () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Please select CollegeName", type: "error" });
      return;
    }
    if (!selectedField) {
      setMsg({ text: "Please select a field to Find", type: "error" });
      return;
    }
    setConfirmReplaceAll(true);
  };

  const executeReplaceAll = async () => {
    setConfirmReplaceAll(false);
    setUpdating(true);
    setMsg({ text: "", type: "" });

    try {
      const res = await reduxApiClient.post("find-replace/replace-all", {
        collegeName: selectedCollege,
        field: selectedField,
        findText: findText.trim(),
        replaceWith,
      });

      if (res.success) {
        const count = res.data?.data?.updatedCount ?? 0;
        setRows([]);
        setSelectedAccessions(new Set());
        setHasSearched(false);
        setFindText("");
        setReplaceWith("");
        setMsg({
          text:
            count > 0
              ? `Successfully Updated (${count} record${count === 1 ? "" : "s"})`
              : res.data?.message || "Sorry! no record found",
          type: count > 0 ? "success" : "error",
        });
        fetchSuggestions(selectedCollege, selectedField);
      } else {
        setMsg({ text: res.error?.message || "Failed to replace records", type: "error" });
      }
    } catch (err: any) {
      setMsg({ text: err.message || "Failed to replace records", type: "error" });
    } finally {
      setUpdating(false);
    }
  };

  // Close / Reset (mirrors BtnCollege_Click)
  const handleCloseReset = () => {
    setSelectedCollege("Select");
    setSelectedField(null);
    setFindText("");
    setReplaceWith("");
    setAllSuggestions([]);
    setShowSuggestions(false);
    setRows([]);
    setSelectedAccessions(new Set());
    setHasSearched(false);
    setMsg({ text: "", type: "" });
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Stock Management</span>
            <span>/</span>
            <span>Find And Replace</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Find And Replace
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Find and bulk-update Stock Register fields (Place, Publisher, Source, Title, Author, Category, Class No, Book No).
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

      {/* Controls Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-7 shadow-sm space-y-6">
        {/* College Name Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <label className="sm:col-span-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
            College Name <span className="text-red-500">*</span>
          </label>
          <div className="sm:col-span-6">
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
        </div>

        {/* Field Radio Buttons Row */}
        <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-[#0a1226] border border-gray-200 dark:border-[#1f2f55]">
          <div className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
            Select Field to Find & Replace
          </div>
          <div className="flex flex-wrap gap-3 sm:gap-5">
            {FIELD_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer border transition ${
                  selectedField === opt.value
                    ? "bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300"
                    : "bg-white dark:bg-[#111c38] border-gray-200 dark:border-[#1f2f55] text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#162344]"
                }`}
              >
                <input
                  type="radio"
                  name="searchField"
                  value={opt.value}
                  checked={selectedField === opt.value}
                  onChange={() => {}}
                  onClick={() => handleFieldClick(opt.value)}
                  className="accent-blue-600 cursor-pointer"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Find & Replace With Inputs */}
        <form onSubmit={handleFind} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Find + Suggestions */}
          <div className="lg:col-span-5 flex items-center gap-3">
            <label className="w-24 shrink-0 text-sm font-semibold text-gray-700 dark:text-gray-300">
              Find
            </label>
            <div ref={suggestBoxRef} className="relative flex-1">
              <input
                type="text"
                value={findText}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setFindText(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder={
                  !selectedField
                    ? "Select College & Field..."
                    : loadingSuggestions
                    ? `Loading ${selectedField}...`
                    : `Enter ${selectedField} (${allSuggestions.length})...`
                }
                className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition placeholder:text-gray-400"
              />
              {showSuggestions && filteredSuggestions.length > 0 && (
                <ul className="absolute z-30 mt-1 w-full max-h-60 overflow-y-auto bg-white dark:bg-[#0f1a36] border border-gray-200 dark:border-[#1f2f55] rounded-xl shadow-lg divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                  {filteredSuggestions.map((item, i) => (
                    <li
                      key={`${item}-${i}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setFindText(item);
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
            <button
              type="submit"
              disabled={loading}
              className="h-11 px-5 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-md hover:shadow-lg transition flex items-center gap-2 cursor-pointer shrink-0"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>🔍</span>
              )}
              <span>Find</span>
            </button>
          </div>

          {/* Replace With + GO */}
          <div className="lg:col-span-7 flex items-center gap-3">
            <label className="w-28 shrink-0 text-sm font-semibold text-gray-700 dark:text-gray-300">
              Replace With
            </label>
            <input
              type="text"
              value={replaceWith}
              onChange={(e) => setReplaceWith(e.target.value)}
              placeholder={`New ${selectedField || "field"} value...`}
              className="flex-1 h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition placeholder:text-gray-400"
            />
            <button
              type="button"
              onClick={handleReplaceSelected}
              disabled={updating || rows.length === 0}
              className="h-11 px-6 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl shadow-md transition cursor-pointer shrink-0"
            >
              {updating ? "Updating..." : "GO"}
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
                Matched Records ({selectedField || "Select Field"})
              </span>
              <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                StockRegister Matches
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
                <span>Check All ({selectedAccessions.size}/{rows.length})</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleReplaceAllClick}
              disabled={updating || selectedCollege === "Select"}
              className="h-10 px-5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/30 dark:hover:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Replace All
            </button>
            <button
              type="button"
              onClick={handleCloseReset}
              className="h-10 px-5 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        <div className="overflow-x-auto min-h-[250px] max-h-[480px]">
          <table className="w-full text-left text-xs sm:text-sm">
            {rows.length > 0 && (
              <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 w-12">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={toggleAll}
                      aria-label="Select all rows"
                      className="accent-blue-600 cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-4 font-bold">AccessionNo</th>
                  <th className="py-3.5 px-4 font-bold">{selectedField || "Field"}</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={3} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Searching StockRegister...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    {hasSearched
                      ? "Sorry! no record found."
                      : "Select College Name, choose a field, enter Find value, and click Find."}
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const key = String(r.AccessionNo);
                  const checked = selectedAccessions.has(key);
                  return (
                    <tr
                      key={key}
                      onClick={() => toggleRow(key)}
                      className={`cursor-pointer transition-colors ${
                        checked
                          ? "bg-blue-50/70 dark:bg-blue-950/30"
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
                      <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">
                        {r.AccessionNo}
                      </td>
                      <td className="py-3 px-4">{r.FieldValue || "-"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Replace All Confirmation Modal */}
      {confirmReplaceAll && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] max-w-md w-full p-6 shadow-xl space-y-4">
            <h4 className="text-lg font-bold text-gray-900 dark:text-white">Confirmation</h4>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Do you want to replace all <span className="font-bold">{selectedField}</span> matching{" "}
              <span className="font-semibold">&quot;{findText.trim()}&quot;</span> with{" "}
              <span className="font-semibold">&quot;{replaceWith}&quot;</span> for{" "}
              <span className="font-semibold">{selectedCollege}</span>?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmReplaceAll(false)}
                className="h-10 px-5 rounded-xl border border-gray-300 dark:border-[#1f2f55] text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
              >
                No
              </button>
              <button
                type="button"
                onClick={executeReplaceAll}
                className="h-10 px-5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
              >
                Yes, Replace All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
