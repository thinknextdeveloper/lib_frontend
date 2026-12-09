"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface BindingBookRow {
  AccessionNo: string | number | null;
  Author: string | null;
  Title: string | null;
  Edition: string | null;
  Quantity: number;
}

interface BindingBooksReportData {
  collegeName: string;
  printCollegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  rows: BindingBookRow[];
}

function getPrintDate(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

const printCss = `
.pbb-report {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.pbb-report .pbb-top-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 10.5px;
  margin-bottom: 6px;
}
.pbb-report .pbb-head {
  text-align: center;
  margin-bottom: 8px;
}
.pbb-report .pbb-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.pbb-report .pbb-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.pbb-report .pbb-sub {
  display: grid;
  grid-template-columns: 190px 1fr 190px;
  align-items: center;
  padding: 6px 10px;
  margin-top: 6px;
  margin-bottom: 4px;
  border: 1px solid #000000;
}
.pbb-report .pbb-sub-left {
  font-size: 10.5px;
  font-weight: 400;
  text-align: left;
}
.pbb-report .pbb-sub-left strong {
  font-weight: 700;
  margin-left: 24px;
}
.pbb-report .pbb-sub-center {
  font-size: 13.5px;
  font-weight: 700;
  text-align: center;
}
.pbb-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 10px;
  line-height: 1.3;
}
.pbb-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 5px 6px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.pbb-report thead th.num,
.pbb-report tbody td.num {
  text-align: right;
  padding-right: 12px;
}
.pbb-report tbody td {
  border: none;
  padding: 2.5px 6px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 12mm;
  }
  body * {
    visibility: hidden !important;
  }
  .pbb-no-print {
    display: none !important;
  }
  .pbb-report,
  .pbb-report * {
    visibility: visible !important;
  }
  .pbb-report {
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
  .pbb-report thead {
    display: table-header-group;
  }
  .pbb-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintBindingBooks() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const printCollegeRef = useRef<HTMLInputElement>(null);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [printCollegeName, setPrintCollegeName] = useState<string>("");

  const [report, setReport] = useState<BindingBooksReportData | null>(null);
  const [printDate, setPrintDate] = useState<string>("");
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

  const handleCollegeChange = (college: string) => {
    setSelectedCollege(college);
    setReport(null);
    setMsg({ text: "", type: "" });

    if (college !== "Select" && college !== "") {
      setPrintCollegeName(college);
    }
  };

  const handlePrint = async () => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    if (!printCollegeName.trim()) {
      setMsg({ text: "Enter College Name", type: "error" });
      printCollegeRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await reduxApiClient.get("print-binding-books", {
        collegeName: selectedCollege,
        printCollegeName: printCollegeName.trim(),
      });

      if (!res.success) {
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to load binding books report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as BindingBooksReportData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return;
      }

      if (payload.rows.length === 0) {
        setMsg({ text: "no record found to print", type: "info" });
        return;
      }

      setPrintDate(getPrintDate());
      setReport(payload);
      setTimeout(() => window.print(), 300);
    } catch (err: unknown) {
      console.error("Error loading binding books report:", err);
      const errMsg =
        err instanceof Error ? err.message : "Network error loading binding books report";
      setMsg({
        text: errMsg,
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
      <div className="pbb-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Print Binding Books</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Print Binding Books
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print binding books report from BindingBooks by College Name.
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

      {/* Form Card */}
      <div className="pbb-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Print Binding Report
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="pbb-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-8">
                <select
                  id="pbb-college"
                  value={selectedCollege}
                  onChange={(e) => handleCollegeChange(e.target.value)}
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

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="pbb-print-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Print College Name
              </label>
              <div className="sm:col-span-8">
                <input
                  ref={printCollegeRef}
                  id="pbb-print-college"
                  type="text"
                  value={printCollegeName}
                  onChange={(e) => {
                    setPrintCollegeName(e.target.value);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handlePrint();
                    }
                  }}
                  placeholder="College name to print on report header"
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </fieldset>

          <div className="w-full md:w-32 flex flex-row md:flex-col gap-3">
            <button
              type="button"
              onClick={handlePrint}
              disabled={loading}
              className="flex-1 md:flex-none h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              {loading ? "Loading..." : "Print"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              disabled={loading}
              className="flex-1 md:flex-none h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Printable Report Sheet (RptBindingBooks equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="pbb-report">
          <div className="pbb-top-meta">
            <span>{printDate}</span>
            <span>Page 1 of 1</span>
          </div>

          <div className="pbb-head">
            <h2>{report.printCollegeName}</h2>
            {report.address1 && <p>{report.address1}</p>}
            {report.address2 && <p>{report.address2}</p>}
          </div>

          <div className="pbb-sub">
            <div className="pbb-sub-left">
              Total Record :<strong>{report.totalRecords}</strong>
            </div>
            <div className="pbb-sub-center">Binding Books Report</div>
            <div />
          </div>

          <table>
            <colgroup>
              <col style={{ width: "16%" }} />
              <col style={{ width: "27%" }} />
              <col style={{ width: "43%" }} />
              <col style={{ width: "14%" }} />
            </colgroup>
            <thead>
              <tr>
                <th className="num">AccessionNo</th>
                <th>Author</th>
                <th>Title</th>
                <th>Edition</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.AccessionNo ?? ""}-${i}`}>
                  <td className="num">{r.AccessionNo ?? ""}</td>
                  <td>{r.Author || ""}</td>
                  <td>{r.Title || ""}</td>
                  <td>{r.Edition || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
