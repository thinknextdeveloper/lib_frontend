"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface CategoryWiseRow {
  Title: string | null;
  Author: string | null;
  Quantity: number;
}

interface CategoryWiseReportData {
  collegeName: string;
  category: string;
  printCollegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  totalQuantity: number;
  rows: CategoryWiseRow[];
}

function getPrintDateTime(): { dateStr: string; timeStr: string } {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  const hours24 = now.getHours();
  const ampm = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  const hh = String(hours12).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  const sec = String(now.getSeconds()).padStart(2, "0");
  return {
    dateStr: `${dd}/${mm}/${yyyy}`,
    timeStr: `${hh}:${min}:${sec}${ampm}`,
  };
}

const printCss = `
.pcr-report {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.pcr-report .pcr-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  margin-bottom: 8px;
}
.pcr-report .pcr-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.pcr-report .pcr-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.pcr-report .pcr-head {
  text-align: center;
}
.pcr-report .pcr-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.pcr-report .pcr-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.pcr-report .pcr-sub {
  display: grid;
  grid-template-columns: 180px 1fr 180px;
  align-items: center;
  padding: 5px 0 6px;
  margin-top: 4px;
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
}
.pcr-report .pcr-sub-left {
  font-size: 10.5px;
  font-weight: 700;
  text-align: left;
}
.pcr-report .pcr-sub-center {
  font-size: 13.5px;
  font-weight: 700;
  text-align: center;
}
.pcr-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 10.5px;
  line-height: 1.3;
}
.pcr-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 5px 6px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.pcr-report tbody td {
  border: none;
  padding: 2px 6px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.pcr-report .pcr-total-row {
  display: grid;
  grid-template-columns: 46% 38% 16%;
  border-top: 1px solid #000000;
  padding: 6px 0;
  font-size: 11px;
  font-weight: 700;
  break-inside: avoid;
  page-break-inside: avoid;
}
.pcr-report .pcr-total-label {
  grid-column: 1 / 3;
  text-align: right;
  padding: 0 18px 0 6px;
}
.pcr-report .pcr-total-val {
  grid-column: 3 / 4;
  text-align: left;
  padding: 0 6px;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 12mm;
  }
  body * {
    visibility: hidden !important;
  }
  .pcr-no-print {
    display: none !important;
  }
  .pcr-report,
  .pcr-report * {
    visibility: visible !important;
  }
  .pcr-report {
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
  .pcr-report thead {
    display: table-header-group;
  }
  .pcr-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintCategoryReport() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const printCollegeRef = useRef<HTMLInputElement>(null);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("Select");
  const [loadingCats, setLoadingCats] = useState<boolean>(false);
  const [printCollegeName, setPrintCollegeName] = useState<string>("");

  const [report, setReport] = useState<CategoryWiseReportData | null>(null);
  const [printStamp, setPrintStamp] = useState<{ dateStr: string; timeStr: string }>({
    dateStr: "",
    timeStr: "",
  });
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

  const loadCategoriesForCollege = async (college: string) => {
    if (!college || college === "Select") {
      setCategories([]);
      setSelectedCategory("Select");
      return;
    }

    setLoadingCats(true);
    try {
      const res = await reduxApiClient.get("print-category-report/categories", {
        collegeName: college,
      });
      if (res.success && Array.isArray(res.data?.data)) {
        setCategories(res.data.data);
      } else {
        setCategories([]);
      }
      setSelectedCategory("Select");
    } catch (err) {
      console.error("Failed to load categories", err);
      setCategories([]);
      setSelectedCategory("Select");
    } finally {
      setLoadingCats(false);
    }
  };

  const handleCollegeChange = (college: string) => {
    setSelectedCollege(college);
    setReport(null);
    setMsg({ text: "", type: "" });

    if (college !== "Select" && college !== "") {
      setPrintCollegeName(college);
      loadCategoriesForCollege(college);
    } else {
      setCategories([]);
      setSelectedCategory("Select");
    }
  };

  const handleShowReport = async () => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCategory || selectedCategory === "Select") {
      setMsg({ text: "Select Category", type: "error" });
      return;
    }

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
      const res = await reduxApiClient.get("print-category-report", {
        collegeName: selectedCollege,
        category: selectedCategory,
        printCollegeName: printCollegeName.trim(),
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load category report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as CategoryWiseReportData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return;
      }

      if (payload.rows.length === 0) {
        setMsg({ text: "No Record Found", type: "info" });
        return;
      }

      setPrintStamp(getPrintDateTime());
      setReport(payload);
      setTimeout(() => window.print(), 300);
    } catch (err: any) {
      console.error("Error loading category report:", err);
      setMsg({
        text: err?.message || "Network error loading category report",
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
      <div className="pcr-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Category-wise</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Category Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print category-wise title, author, and quantity report from StockRegister.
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
      <div className="pcr-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Category Report
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="pcr-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-8">
                <select
                  id="pcr-college"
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
                htmlFor="pcr-category"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Select Category
              </label>
              <div className="sm:col-span-8">
                <select
                  id="pcr-category"
                  value={selectedCategory}
                  onMouseDown={() => {
                    if (selectedCollege === "Select" || !selectedCollege.trim()) {
                      setMsg({ text: "Select College Name.", type: "error" });
                    }
                  }}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  disabled={loadingCats}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                >
                  <option value="Select">
                    {loadingCats ? "Loading..." : "Select"}
                  </option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="pcr-print-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Print College Name
              </label>
              <div className="sm:col-span-8">
                <input
                  ref={printCollegeRef}
                  id="pcr-print-college"
                  type="text"
                  value={printCollegeName}
                  onChange={(e) => setPrintCollegeName(e.target.value)}
                  placeholder="College name to print on report header"
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </fieldset>

          <div className="w-full md:w-36 flex flex-row md:flex-col gap-3">
            <button
              type="button"
              onClick={handleShowReport}
              disabled={loading}
              className="flex-1 md:flex-none h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              {loading ? "Loading..." : "Show Report"}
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

      {/* Printable Report Sheet (rptCategorywiseReport equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="pcr-report">
          <div className="pcr-header-grid">
            <div className="pcr-dt-left">{printStamp.dateStr}</div>
            <div className="pcr-head">
              <h2>{report.printCollegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="pcr-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="pcr-sub">
            <div className="pcr-sub-left">
              Total Record : &nbsp;&nbsp;&nbsp;{report.totalRecords}
            </div>
            <div className="pcr-sub-center">Category :{report.category}</div>
            <div />
          </div>

          <table>
            <colgroup>
              <col style={{ width: "46%" }} />
              <col style={{ width: "38%" }} />
              <col style={{ width: "16%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Title</th>
                <th>Author</th>
                <th>Quantity</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.Title ?? ""}-${r.Author ?? ""}-${i}`}>
                  <td>{r.Title || ""}</td>
                  <td>{r.Author || ""}</td>
                  <td>{r.Quantity ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pcr-total-row">
            <div className="pcr-total-label">Total Quantity :</div>
            <div className="pcr-total-val">{report.totalQuantity}</div>
          </div>
        </div>
      )}
    </div>
  );
}
