"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface CatalogEntry {
  AccessionNo: string;
  ClassNo: string;
  BookNo: string;
  FirstAuthor: string;
  FullTitle: string;
}

interface CatalogReportData {
  collegeName: string;
  totalRecords: number;
  rows: CatalogEntry[];
}

const printCss = `
.cat-sheet {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 28px 34px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: "Times New Roman", Times, serif;
  font-size: 13px;
  line-height: 1.35;
}
.cat-sheet-meta {
  display: flex;
  justify-content: space-between;
  font-family: Arial, Helvetica, sans-serif;
  font-size: 11px;
  font-weight: 700;
  color: #374151;
  margin-bottom: 16px;
  padding-bottom: 6px;
  border-bottom: 1px solid #d1d5db;
}
.cat-entry {
  display: flex;
  align-items: flex-start;
  gap: 24px;
  margin-bottom: 26px;
  break-inside: avoid;
  page-break-inside: avoid;
}
.cat-left {
  width: 96px;
  flex-shrink: 0;
}
.cat-class {
  min-height: 17px;
}
.cat-book {
  min-height: 17px;
}
.cat-acc {
  margin-top: 22px;
}
.cat-right {
  flex: 1;
  min-width: 0;
}
.cat-author {
  margin-bottom: 4px;
}
.cat-title {
  white-space: pre-wrap;
  word-break: break-word;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 12mm;
  }
  body * {
    visibility: hidden !important;
  }
  .cat-no-print {
    display: none !important;
  }
  .cat-sheet,
  .cat-sheet * {
    visibility: visible !important;
  }
  .cat-sheet {
    display: block !important;
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    max-width: none;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
  .cat-sheet-meta {
    display: none !important;
  }
}
`;

export default function FrmCatalogRpt() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [report, setReport] = useState<CatalogReportData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "" }>({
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

  const handlePrint = async () => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const res = await reduxApiClient.get("catalog-rpt", {
        collegeName: selectedCollege,
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load catalogue report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as CatalogReportData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return;
      }

      if (payload.rows.length === 0) {
        setMsg({
          text: res.data?.message || "No book is there in Stock Register",
          type: "info",
        });
        return;
      }

      setReport(payload);
      setTimeout(() => window.print(), 300);
    } catch (err: any) {
      console.error("Error loading catalogue report:", err);
      setMsg({
        text: err?.message || "Network error loading catalogue report",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="cat-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Catalogue Main AACR2</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Catalogue Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Generate and print AACR2 catalogue cards from Stock Register by College Name.
          </p>
        </div>

        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm ${
              msg.type === "error"
                ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                : "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
            }`}
          >
            <span>{msg.type === "error" ? "⚠️" : "ℹ️"}</span>
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Form Card matching screenshot */}
      <div className="cat-no-print max-w-xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <fieldset className="rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-5">
          <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
            Catalogue Report
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label
              htmlFor="cat-college"
              className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              College Name
            </label>
            <div className="sm:col-span-8">
              <select
                id="cat-college"
                value={selectedCollege}
                onChange={(e) => {
                  setSelectedCollege(e.target.value);
                  setReport(null);
                  setMsg({ text: "", type: "" });
                }}
                className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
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

          <div className="flex items-center justify-center gap-4 pt-1">
            <button
              type="button"
              onClick={handlePrint}
              disabled={loading}
              className="w-32 h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loading ? "Loading..." : "Print"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              disabled={loading}
              className="w-32 h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </fieldset>
      </div>

      {/* Printable AACR2 Catalogue Cards Sheet (rptCatalog equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="cat-sheet">
          <div className="cat-sheet-meta">
            <span>{report.collegeName}</span>
            <span>Total Records : {report.totalRecords}</span>
          </div>

          {report.rows.map((r, i) => (
            <div key={`${r.AccessionNo}-${i}`} className="cat-entry">
              <div className="cat-left">
                <div className="cat-class">{r.ClassNo}</div>
                <div className="cat-book">{r.BookNo}</div>
                <div className="cat-acc">{r.AccessionNo}</div>
              </div>
              <div className="cat-right">
                <div className="cat-author">{r.FirstAuthor}</div>
                <div className="cat-title">{r.FullTitle}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
