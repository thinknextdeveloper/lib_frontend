"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface PeriodicalCategoryRow {
  SerialNo: string | number | null;
  ReceiveTitle: string | null;
  Source: string | null;
  Publisher: string | null;
  Category: string | null;
  SubscriptionFrom: string | null;
  SubscriptionTo: string | null;
  SubscriptionNo: string | null;
  Periodicity: string | null;
  NumberofCopies: number | string | null;
  NumberofIssues: number | string | null;
  PriceperCopy: number | string | null;
  TotalAmount: number | string | null;
  Remarks: string | null;
  Title: string | null;
  CopiesToReceive: number | string | null;
  Received: number | string | null;
  Date: string | null;
}

interface PeriodicalCategoryReportData {
  collegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  rows: PeriodicalCategoryRow[];
}

interface PeriodicityGroup {
  periodicity: string;
  head: PeriodicalCategoryRow;
  rows: PeriodicalCategoryRow[];
}

interface CategoryGroup {
  category: string;
  periodicities: PeriodicityGroup[];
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

function formatPrice(val: number | string | null | undefined): string {
  if (val == null || String(val).trim() === "") return "";
  const num = Number(val);
  if (Number.isNaN(num)) return String(val).trim();
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const printCss = `
.ppc-report {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.ppc-report .ppc-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1.5px solid #000000;
}
.ppc-report .ppc-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.ppc-report .ppc-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.ppc-report .ppc-head {
  text-align: center;
}
.ppc-report .ppc-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.ppc-report .ppc-head p {
  margin: 1px 0 0;
  font-size: 10.5px;
  font-weight: 700;
  color: #000000;
}
.ppc-report .ppc-cat-title {
  font-size: 11px;
  margin: 8px 0 6px;
  display: flex;
  gap: 16px;
  align-items: baseline;
}
.ppc-report .ppc-cat-title span:first-child {
  font-weight: 700;
}
.ppc-report .ppc-cat-title strong {
  font-weight: 700;
}
.ppc-report .ppc-per-block {
  margin-bottom: 10px;
  padding-bottom: 6px;
  border-bottom: 1px solid #000000;
}
.ppc-report .ppc-per-title {
  font-size: 11px;
  margin: 4px 0 8px;
  display: flex;
  gap: 16px;
  align-items: baseline;
}
.ppc-report .ppc-per-title span:first-child {
  font-weight: 700;
}
.ppc-report .ppc-per-title strong {
  font-weight: 700;
}
.ppc-report .ppc-meta-grid {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-bottom: 8px;
  padding-left: 16px;
  font-size: 10px;
}
.ppc-report .ppc-meta-row1 {
  display: grid;
  grid-template-columns: 78px 1fr 74px 120px;
  gap: 6px;
  align-items: baseline;
}
.ppc-report .ppc-meta-row2 {
  display: grid;
  grid-template-columns: 78px 160px 104px 86px 94px 86px;
  gap: 6px;
  align-items: baseline;
}
.ppc-report .ppc-meta-row3 {
  display: grid;
  grid-template-columns: 78px 160px 104px 1fr;
  gap: 6px;
  align-items: baseline;
}
.ppc-report .ppc-meta-lbl {
  font-weight: 700;
}
.ppc-report .ppc-meta-val {
  word-break: break-word;
}
.ppc-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9.5px;
  line-height: 1.3;
}
.ppc-report thead th {
  border-top: 1px solid #000000;
  border-bottom: 1px solid #000000;
  padding: 4px 6px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.ppc-report thead th.ctr,
.ppc-report tbody td.ctr {
  text-align: center;
}
.ppc-report tbody td {
  border: none;
  padding: 2px 6px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 10mm;
  }
  body * {
    visibility: hidden !important;
  }
  .ppc-no-print {
    display: none !important;
  }
  .ppc-report,
  .ppc-report * {
    visibility: visible !important;
  }
  .ppc-report {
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
  .ppc-report thead {
    display: table-header-group;
  }
  .ppc-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintPeriodicalCategory() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [loadingCats, setLoadingCats] = useState<boolean>(false);

  const [report, setReport] = useState<PeriodicalCategoryReportData | null>(null);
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
      setSelectedCategory("");
      return;
    }

    setLoadingCats(true);
    try {
      const res = await reduxApiClient.get("print-periodical-category/categories", {
        collegeName: college,
      });
      if (res.success && Array.isArray(res.data?.data)) {
        setCategories(res.data.data);
      } else {
        setCategories([]);
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to load categories (check backend server)",
          type: "error",
        });
      }
      setSelectedCategory("");
    } catch (err) {
      console.error("Failed to load categories", err);
      setCategories([]);
      setSelectedCategory("");
    } finally {
      setLoadingCats(false);
    }
  };

  const handleCollegeChange = (college: string) => {
    setSelectedCollege(college);
    setReport(null);
    setMsg({ text: "", type: "" });

    if (college !== "Select" && college !== "") {
      loadCategoriesForCollege(college);
    } else {
      setCategories([]);
      setSelectedCategory("");
    }
  };

  const handlePrint = async (printAll: boolean) => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    if (!printAll && !selectedCategory.trim()) {
      setMsg({ text: "Select Category", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const params: Record<string, string> = {
        collegeName: selectedCollege,
        printAll: String(printAll),
      };
      if (!printAll) {
        params.category = selectedCategory.trim();
      }

      const res = await reduxApiClient.get("print-periodical-category", params);

      if (!res.success) {
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to load periodical category report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as PeriodicalCategoryReportData | undefined;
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
    } catch (err: unknown) {
      console.error("Error loading periodical category report:", err);
      const errMsg =
        err instanceof Error
          ? err.message
          : "Network error loading periodical category report";
      setMsg({ text: errMsg, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const groupedReport = useMemo<CategoryGroup[]>(() => {
    if (!report || !Array.isArray(report.rows) || report.rows.length === 0) {
      return [];
    }

    const catMap = new Map<string, Map<string, PeriodicalCategoryRow[]>>();
    for (const row of report.rows) {
      const cat = String(row.Category ?? "").trim();
      const per = String(row.Periodicity ?? "").trim();
      let perMap = catMap.get(cat);
      if (!perMap) {
        perMap = new Map<string, PeriodicalCategoryRow[]>();
        catMap.set(cat, perMap);
      }
      let list = perMap.get(per);
      if (!list) {
        list = [];
        perMap.set(per, list);
      }
      list.push(row);
    }

    return Array.from(catMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, perMap]) => ({
        category,
        periodicities: Array.from(perMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([periodicity, rows]) => ({
            periodicity,
            head: rows[0],
            rows,
          })),
      }));
  }, [report]);

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="ppc-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Print Category</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Periodical Category Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print periodical stock and received issue details by College Name and Category.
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
      <div className="ppc-no-print max-w-2xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm space-y-5">
        <fieldset className="w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label
              htmlFor="ppc-college"
              className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              CollegeName
            </label>
            <div className="sm:col-span-8">
              <select
                id="ppc-college"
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
              htmlFor="ppc-category"
              className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              Category
            </label>
            <div className="sm:col-span-8">
              <select
                id="ppc-category"
                value={selectedCategory}
                onMouseDown={() => {
                  if (selectedCollege === "Select" || !selectedCollege.trim()) {
                    setMsg({ text: "Please select collegename", type: "error" });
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
                <option value="">{loadingCats ? "Loading..." : ""}</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => handlePrint(false)}
            disabled={loading}
            className="w-28 h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
          >
            {loading ? "Loading..." : "Print"}
          </button>
          <button
            type="button"
            onClick={() => handlePrint(true)}
            disabled={loading}
            className="w-28 h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
          >
            PrintAll
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            disabled={loading}
            className="w-28 h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Printable Report Sheet (rptCategory equivalent) */}
      {report && groupedReport.length > 0 && (
        <div className="ppc-report">
          <div className="ppc-header-grid">
            <div className="ppc-dt-left">{printStamp.dateStr}</div>
            <div className="ppc-head">
              <h2>{report.collegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="ppc-dt-right">{printStamp.timeStr}</div>
          </div>

          {groupedReport.map((catGroup) => (
            <div key={catGroup.category || "__uncategorized__"}>
              <div className="ppc-cat-title">
                <span>Category :</span>
                <strong>{catGroup.category}</strong>
              </div>

              {catGroup.periodicities.map((perGroup) => {
                const { head } = perGroup;
                const issueRows = perGroup.rows.filter(
                  (r) =>
                    (r.Title != null && String(r.Title).trim() !== "") ||
                    (r.CopiesToReceive != null && String(r.CopiesToReceive).trim() !== "") ||
                    (r.Received != null && String(r.Received).trim() !== "")
                );

                return (
                  <div
                    key={`${catGroup.category}-${perGroup.periodicity || "__none__"}`}
                    className="ppc-per-block"
                  >
                    <div className="ppc-per-title">
                      <span>Periodicity :</span>
                      <strong>{perGroup.periodicity}</strong>
                    </div>

                    <div className="ppc-meta-grid">
                      <div className="ppc-meta-row1">
                        <span className="ppc-meta-lbl">Title :</span>
                        <span className="ppc-meta-val">{head.ReceiveTitle || ""}</span>
                        <span className="ppc-meta-lbl">Sr. No. :</span>
                        <span className="ppc-meta-val">{head.SerialNo ?? ""}</span>
                      </div>

                      <div className="ppc-meta-row2">
                        <span className="ppc-meta-lbl">Publisher :</span>
                        <span className="ppc-meta-val">{head.Publisher || ""}</span>
                        <span className="ppc-meta-lbl">Subscription From :</span>
                        <span className="ppc-meta-val">{head.SubscriptionFrom || ""}</span>
                        <span className="ppc-meta-lbl">Subscription To :</span>
                        <span className="ppc-meta-val">{head.SubscriptionTo || ""}</span>
                      </div>

                      <div className="ppc-meta-row3">
                        <span className="ppc-meta-lbl">Source :</span>
                        <span className="ppc-meta-val">{head.Source || ""}</span>
                        <span className="ppc-meta-lbl">Price per Copy :</span>
                        <span className="ppc-meta-val">{formatPrice(head.PriceperCopy)}</span>
                      </div>
                    </div>

                    <table>
                      <colgroup>
                        <col style={{ width: "62%" }} />
                        <col style={{ width: "20%" }} />
                        <col style={{ width: "18%" }} />
                      </colgroup>
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th className="ctr">Copies To Receive</th>
                          <th className="ctr">Received</th>
                        </tr>
                      </thead>
                      <tbody>
                        {issueRows.map((r, idx) => (
                          <tr key={`${r.SerialNo ?? ""}-${r.Title ?? ""}-${idx}`}>
                            <td>{r.Title || ""}</td>
                            <td className="ctr">{r.CopiesToReceive ?? ""}</td>
                            <td className="ctr">{r.Received ?? ""}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
