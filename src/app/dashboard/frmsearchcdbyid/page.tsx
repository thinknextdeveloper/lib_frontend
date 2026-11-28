"use client";

import React, { useState, useEffect, FormEvent } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface CdDetailRecord {
  CollegeName: string | null;
  Date: string | null;
  CDID: number | string | null;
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

export default function FrmSearchCDByID() {
  const { user } = useAppSelector((state) => state.auth);

  // College selection (optional: "Select" searches across all colleges)
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");

  // Search input & results
  const [cdNo, setCdNo] = useState<string>("");
  const [cdRecords, setCdRecords] = useState<CdDetailRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // Status message
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "success" | "" }>({
    text: "",
    type: "",
  });

  // Load College list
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

  // Search CD details by CDID (and CollegeName if selected)
  const handleSearch = async (e?: FormEvent) => {
    if (e) e.preventDefault();

    const trimmedCd = cdNo.trim();
    if (!trimmedCd) {
      setCdRecords([]);
      setMsg({ text: "Enter CD No.", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });

    try {
      const params = new URLSearchParams({
        cdNo: trimmedCd,
        collegeName: selectedCollege || "Select",
      });

      const res = await reduxApiClient.get(`search-cd?${params.toString()}`);

      if (res.success) {
        const data: CdDetailRecord[] = res.data?.data || [];
        setCdRecords(data);
        if (data.length === 0) {
          setMsg({ text: res.data?.message || "No Record Found", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setCdRecords([]);
        setMsg({ text: res.error?.message || "No Record Found", type: "error" });
      }
    } catch (err: any) {
      console.error("Error searching CD details:", err);
      setCdRecords([]);
      setMsg({ text: err.message || "An unexpected error occurred", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // Export results to Excel-compatible CSV
  const handleExportToExcel = () => {
    if (cdRecords.length === 0) return;

    const escapeCsv = (val: string | number | null | undefined) => {
      const str = val != null ? String(val) : "";
      return `"${str.replace(/"/g, '""')}"`;
    };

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

    const rows = cdRecords.map((r) => [
      escapeCsv(r.CollegeName),
      escapeCsv(r.Date),
      escapeCsv(r.CDID),
      escapeCsv(r.CDType),
      escapeCsv(r.Title),
      escapeCsv(r.VolumeNo),
      escapeCsv(r.Author),
      escapeCsv(r.Publisher),
      escapeCsv(r.Month),
      escapeCsv(r.Year),
      escapeCsv(r.Remarks),
      escapeCsv(r.UserID),
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Search_CD_${(cdNo.trim() || "all").replace(/[^a-zA-Z0-9_-]/g, "_")}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Reset / Clear form
  const handleCloseReset = () => {
    setSelectedCollege("Select");
    setCdNo("");
    setCdRecords([]);
    setMsg({ text: "", type: "" });
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Banner / Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Search Management</span>
            <span>/</span>
            <span>Search CD By ID</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Search CD By ID
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Search CD stock records by CD No. and optionally filter by College Name.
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

      {/* Search Filters Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-7 shadow-sm">
        <div className="border-b border-gray-100 dark:border-gray-800 pb-3 mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <span className="p-1.5 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-lg text-sm">
              💿
            </span>
            Search CD Details
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form Inputs */}
          <form onSubmit={handleSearch} className="lg:col-span-8 space-y-4">
            {/* College Name */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <label className="sm:col-span-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                College Name
              </label>
              <div className="sm:col-span-9">
                <select
                  value={selectedCollege}
                  onChange={(e) => {
                    setSelectedCollege(e.target.value);
                    setCdRecords([]);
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

            {/* Enter CD No. */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <label className="sm:col-span-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Enter CD No. <span className="text-red-500">*</span>
              </label>
              <div className="sm:col-span-9 flex items-center gap-3">
                <input
                  type="text"
                  value={cdNo}
                  onChange={(e) => setCdNo(e.target.value)}
                  placeholder="Enter CD No."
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
          </form>

          {/* Action Buttons */}
          <div className="lg:col-span-4 flex sm:flex-row lg:flex-col gap-3 justify-end lg:justify-start">
            <button
              type="button"
              onClick={handleExportToExcel}
              disabled={cdRecords.length === 0}
              className={`w-full h-11 font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-xs ${
                cdRecords.length > 0
                  ? "bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 border border-gray-200 dark:border-gray-800 cursor-not-allowed opacity-60"
              }`}
            >
              <span>📊</span>
              <span>Export To Excel</span>
            </button>

            <button
              type="button"
              onClick={handleCloseReset}
              className="w-full h-11 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              <span>🔄</span>
              <span>Close / Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* CD Details Grid */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Stock CD Register
            </span>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
              CD Details
            </h3>
          </div>
          {cdRecords.length > 0 && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Total Records : {cdRecords.length}
            </span>
          )}
        </div>

        <div className="overflow-x-auto min-h-[250px]">
          <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
            <thead className="bg-gray-50/80 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
              <tr>
                <th className="py-3.5 px-4 font-bold">CollegeName</th>
                <th className="py-3.5 px-4 font-bold">Date</th>
                <th className="py-3.5 px-4 font-bold">CDID</th>
                <th className="py-3.5 px-4 font-bold">CDType</th>
                <th className="py-3.5 px-4 font-bold">Title</th>
                <th className="py-3.5 px-4 font-bold">VolumeNo</th>
                <th className="py-3.5 px-4 font-bold">Author</th>
                <th className="py-3.5 px-4 font-bold">Publisher</th>
                <th className="py-3.5 px-4 font-bold">Month</th>
                <th className="py-3.5 px-4 font-bold">Year</th>
                <th className="py-3.5 px-4 font-bold">Remarks</th>
                <th className="py-3.5 px-4 font-bold">UserID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Searching CD details...</span>
                    </div>
                  </td>
                </tr>
              ) : cdRecords.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    No CD records to display. Enter a CD No. and click Search.
                  </td>
                </tr>
              ) : (
                cdRecords.map((item, idx) => (
                  <tr
                    key={`${item.CDID ?? idx}-${idx}`}
                    className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                  >
                    <td className="py-3 px-4">{item.CollegeName || "-"}</td>
                    <td className="py-3 px-4">{item.Date || "-"}</td>
                    <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">
                      {item.CDID ?? "-"}
                    </td>
                    <td className="py-3 px-4">{item.CDType || "-"}</td>
                    <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                      {item.Title || "-"}
                    </td>
                    <td className="py-3 px-4">{item.VolumeNo ?? "-"}</td>
                    <td className="py-3 px-4">{item.Author || "-"}</td>
                    <td className="py-3 px-4">{item.Publisher || "-"}</td>
                    <td className="py-3 px-4">{item.Month || "-"}</td>
                    <td className="py-3 px-4">{item.Year ?? "-"}</td>
                    <td className="py-3 px-4">{item.Remarks || "-"}</td>
                    <td className="py-3 px-4">{item.UserID || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
