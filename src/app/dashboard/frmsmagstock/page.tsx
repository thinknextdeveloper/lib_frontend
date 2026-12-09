"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface SMagStockRow {
  DateEntry1: string | null;
  SerialNo: string | number | null;
  Title: string | null;
  Source: string | null;
  Publisher: string | null;
  SubscriptionFrom: string | null;
  SubscriptionTo: string | null;
  DateOfFirstIssue: string | null;
  Periodicity: string | null;
  NumberOfCopies: number | string | null;
  NumberOfIssues: number | string | null;
  SubscriptionNo: string | null;
  TotalAmount: number | string | null;
  PriceperCopy: number | string | null;
  Remarks: string | null;
  Category: string | null;
  OrderNo: string | null;
  DraftNo: string | null;
  BillNo: string | null;
  ReceiveDate: string | null;
  ReceiveTitle: string | null;
  CopiesToReceive: number | string | null;
  Received: number | string | null;
  LibUser: string | null;
  Volume: string | number | null;
  Number: string | number | null;
  Remarks1: string | null;
}

interface SMagStockReportData {
  collegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  rows: SMagStockRow[];
}

interface SerialGroup {
  serialNo: string;
  head: SMagStockRow;
  rows: SMagStockRow[];
}

function getPrintDateTime(): { dateStr: string; timeStr: string } {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  const hours24 = now.getHours();
  const ampm = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  const hh = String(hours12);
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
.sms-report-wrap {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.sms-sheet {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  width: 100%;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.sms-sheet .sms-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1.5px solid #000000;
}
.sms-sheet .sms-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.sms-sheet .sms-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.sms-sheet .sms-head {
  text-align: center;
}
.sms-sheet .sms-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.sms-sheet .sms-head p {
  margin: 1px 0 0;
  font-size: 10.5px;
  font-weight: 700;
  color: #000000;
}
.sms-sheet .sms-box {
  border: 1px solid #000000;
  padding: 6px 8px;
  margin-top: 6px;
  font-size: 9.5px;
  line-height: 1.45;
}
.sms-sheet .sms-meta-row {
  display: grid;
  grid-template-columns: 72px 1.25fr 84px 0.95fr 98px 1.05fr;
  gap: 4px 8px;
  align-items: baseline;
  padding: 1px 0;
}
.sms-sheet .sms-meta-row-sub {
  display: grid;
  grid-template-columns: 95px 1fr 98px 0.9fr 112px 0.9fr;
  gap: 4px 8px;
  align-items: baseline;
  padding: 1px 0;
}
.sms-sheet .sms-meta-remarks {
  display: grid;
  grid-template-columns: 72px 1fr;
  gap: 4px 8px;
  padding: 1px 0;
}
.sms-sheet .sms-lbl {
  font-weight: 700;
  white-space: nowrap;
}
.sms-sheet .sms-val {
  word-break: break-word;
  overflow-wrap: break-word;
}
.sms-sheet table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9px;
  line-height: 1.3;
  margin-top: 6px;
  border-bottom: 1px solid #000000;
}
.sms-sheet thead th {
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
  padding: 4px 4px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.sms-sheet thead th.ctr,
.sms-sheet tbody td.ctr {
  text-align: center;
}
.sms-sheet tbody td {
  border: none;
  padding: 2.5px 4px;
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
  .sms-no-print {
    display: none !important;
  }
  .sms-report-wrap,
  .sms-report-wrap * {
    visibility: visible !important;
  }
  .sms-report-wrap {
    display: block !important;
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
  }
  .sms-sheet {
    max-width: none;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: 0;
    box-shadow: none;
    break-after: page;
    page-break-after: always;
  }
  .sms-sheet:last-child {
    break-after: auto;
    page-break-after: auto;
  }
  .sms-sheet thead {
    display: table-header-group;
  }
  .sms-sheet tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmSMagStock() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [periodicities, setPeriodicities] = useState<string[]>([]);
  const [selectedPeriodicity, setSelectedPeriodicity] = useState<string>("");
  const [loadingPer, setLoadingPer] = useState<boolean>(false);

  const [report, setReport] = useState<SMagStockReportData | null>(null);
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

  const loadPeriodicities = async (college: string) => {
    if (!college || college === "Select") {
      setPeriodicities([]);
      setSelectedPeriodicity("");
      return;
    }

    setLoadingPer(true);
    try {
      const res = await reduxApiClient.get("print-smag-stock/periodicities", {
        collegeName: college,
      });
      if (res.success && Array.isArray(res.data?.data)) {
        setPeriodicities(res.data.data);
      } else {
        setPeriodicities([]);
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to load periodicities",
          type: "error",
        });
      }
      setSelectedPeriodicity("");
    } catch (err) {
      console.error("Failed to load periodicities", err);
      setPeriodicities([]);
      setSelectedPeriodicity("");
    } finally {
      setLoadingPer(false);
    }
  };

  const handleCollegeChange = (college: string) => {
    setSelectedCollege(college);
    setReport(null);
    setMsg({ text: "", type: "" });

    if (college !== "Select" && college !== "") {
      loadPeriodicities(college);
    } else {
      setPeriodicities([]);
      setSelectedPeriodicity("");
    }
  };

  const handlePrint = async (printAll: boolean) => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    if (!printAll && !selectedPeriodicity.trim()) {
      setMsg({ text: "Select Periodicity", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const params: Record<string, string> = {
        collegeName: selectedCollege,
        printAll: String(printAll),
      };
      if (!printAll) {
        params.periodicity = selectedPeriodicity.trim();
      }

      const res = await reduxApiClient.get("print-smag-stock", params);

      if (!res.success) {
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to load magazine stock report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as SMagStockReportData | undefined;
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
      console.error("Error loading magazine stock report:", err);
      const errMsg =
        err instanceof Error
          ? err.message
          : "Network error loading magazine stock report";
      setMsg({ text: errMsg, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const groups = useMemo<SerialGroup[]>(() => {
    if (!report || !Array.isArray(report.rows) || report.rows.length === 0) {
      return [];
    }

    const map = new Map<string, SMagStockRow[]>();
    for (const row of report.rows) {
      const key = String(row.SerialNo ?? "");
      let list = map.get(key);
      if (!list) {
        list = [];
        map.set(key, list);
      }
      list.push(row);
    }

    return Array.from(map.entries()).map(([serialNo, rows]) => ({
      serialNo,
      head: rows[0],
      rows,
    }));
  }, [report]);

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="sms-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Record of Magazines in Stock</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Record of Magazines in Stock
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print periodical stock and issue receipt register grouped by Serial No.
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
      <div className="sms-no-print max-w-2xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm space-y-5">
        <fieldset className="w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label
              htmlFor="sms-college"
              className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              CollegeName
            </label>
            <div className="sm:col-span-8">
              <select
                id="sms-college"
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
              htmlFor="sms-periodicity"
              className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              Periodicity
            </label>
            <div className="sm:col-span-8">
              <select
                id="sms-periodicity"
                value={selectedPeriodicity}
                onMouseDown={() => {
                  if (selectedCollege === "Select" || !selectedCollege.trim()) {
                    setMsg({ text: "Select College Name", type: "error" });
                  }
                }}
                onChange={(e) => {
                  setSelectedPeriodicity(e.target.value);
                  setReport(null);
                  setMsg({ text: "", type: "" });
                }}
                disabled={loadingPer}
                className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              >
                <option value="">{loadingPer ? "Loading..." : ""}</option>
                {periodicities.map((per) => (
                  <option key={per} value={per}>
                    {per}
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
            className="h-10 px-5 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer whitespace-nowrap"
          >
            {loading ? "Loading..." : "Print Only Periodical"}
          </button>
          <button
            type="button"
            onClick={() => handlePrint(true)}
            disabled={loading}
            className="w-28 h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
          >
            Print All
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

      {/* Printable Report Sheets (rptMagStock1 equivalent, one sheet per SerialNo) */}
      {report && groups.length > 0 && (
        <div className="sms-report-wrap">
          {groups.map((grp, grpIdx) => {
            const { head } = grp;
            const issueRows = grp.rows.filter(
              (r) =>
                (r.ReceiveTitle != null && String(r.ReceiveTitle).trim() !== "") ||
                r.Volume != null ||
                r.Number != null ||
                r.CopiesToReceive != null ||
                r.Received != null ||
                (r.ReceiveDate != null && String(r.ReceiveDate).trim() !== "") ||
                (r.Remarks1 != null && String(r.Remarks1).trim() !== "")
            );

            return (
              <div key={`${grp.serialNo}-${grpIdx}`} className="sms-sheet">
                <div className="sms-header-grid">
                  <div className="sms-dt-left">{printStamp.dateStr}</div>
                  <div className="sms-head">
                    <h2>{report.collegeName}</h2>
                    {report.address1 && <p>{report.address1}</p>}
                    {report.address2 && <p>{report.address2}</p>}
                  </div>
                  <div className="sms-dt-right">{printStamp.timeStr}</div>
                </div>

                {/* Box 1: StockMagazine header details */}
                <div className="sms-box">
                  <div className="sms-meta-row">
                    <span className="sms-lbl">Title</span>
                    <span className="sms-val">{head.Title || ""}</span>
                    <span className="sms-lbl">Date</span>
                    <span className="sms-val">{head.DateEntry1 || ""}</span>
                    <span className="sms-lbl">Serial No.</span>
                    <span className="sms-val">{head.SerialNo ?? ""}</span>
                  </div>

                  <div className="sms-meta-row">
                    <span className="sms-lbl">Publisher</span>
                    <span className="sms-val">{head.Publisher || ""}</span>
                    <span className="sms-lbl">Periodicity</span>
                    <span className="sms-val">{head.Periodicity || ""}</span>
                    <span className="sms-lbl">No. Of Copies</span>
                    <span className="sms-val">{head.NumberOfCopies ?? ""}</span>
                  </div>

                  <div className="sms-meta-row">
                    <span className="sms-lbl">Source</span>
                    <span className="sms-val">{head.Source || ""}</span>
                    <span className="sms-lbl">Price Per Copy</span>
                    <span className="sms-val">{formatPrice(head.PriceperCopy)}</span>
                    <span className="sms-lbl">Order No. &amp; Date</span>
                    <span className="sms-val">{head.OrderNo || ""}</span>
                  </div>

                  <div className="sms-meta-row">
                    <span className="sms-lbl">Category</span>
                    <span className="sms-val">{head.Category || ""}</span>
                    <span className="sms-lbl">Bill No. &amp; Date</span>
                    <span className="sms-val">{head.BillNo || ""}</span>
                    <span className="sms-lbl">Draft No. &amp; Date</span>
                    <span className="sms-val">{head.DraftNo || ""}</span>
                  </div>

                  <div className="sms-meta-remarks">
                    <span className="sms-lbl">Remarks</span>
                    <span className="sms-val">{head.Remarks || ""}</span>
                  </div>
                </div>

                {/* Box 2: Subscription details */}
                <div className="sms-box">
                  <div className="sms-meta-row-sub">
                    <span className="sms-lbl">Subscription No.</span>
                    <span className="sms-val">{head.SubscriptionNo || ""}</span>
                    <span className="sms-lbl">Subscription From</span>
                    <span className="sms-val">{head.SubscriptionFrom || ""}</span>
                    <span className="sms-lbl">Subscription To</span>
                    <span className="sms-val">{head.SubscriptionTo || ""}</span>
                  </div>

                  <div className="sms-meta-row-sub">
                    <span className="sms-lbl">Date Of First Issue</span>
                    <span className="sms-val">{head.DateOfFirstIssue || ""}</span>
                    <span className="sms-lbl">No. Of Issues</span>
                    <span className="sms-val">{head.NumberOfIssues ?? ""}</span>
                    <span className="sms-lbl">Total Amount Payable</span>
                    <span className="sms-val">{formatPrice(head.TotalAmount)}</span>
                  </div>
                </div>

                {/* Issues Table */}
                <table>
                  <colgroup>
                    <col style={{ width: "31%" }} />
                    <col style={{ width: "8%" }} />
                    <col style={{ width: "8%" }} />
                    <col style={{ width: "13%" }} />
                    <col style={{ width: "9%" }} />
                    <col style={{ width: "13%" }} />
                    <col style={{ width: "18%" }} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th className="ctr">Volume</th>
                      <th className="ctr">Number</th>
                      <th className="ctr">Copies To Receive</th>
                      <th className="ctr">Received</th>
                      <th className="ctr">Date of Receipt</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issueRows.map((r, idx) => (
                      <tr key={`${grp.serialNo}-${r.ReceiveTitle ?? ""}-${idx}`}>
                        <td>{r.ReceiveTitle || ""}</td>
                        <td className="ctr">{r.Volume ?? ""}</td>
                        <td className="ctr">{r.Number ?? ""}</td>
                        <td className="ctr">{r.CopiesToReceive ?? ""}</td>
                        <td className="ctr">{r.Received ?? ""}</td>
                        <td className="ctr">{r.ReceiveDate || ""}</td>
                        <td>{r.Remarks1 || ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
