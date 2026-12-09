"use client";

import React, { useEffect, useState } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface OverdueBookRow {
  IDNo: string | number;
  StudentName: string | null;
  StudentMobileNo: string | null;
  AccessionNo: string | number;
  Title: string | null;
  Author: string | null;
}

interface BookOverDateData {
  collegeName: string;
  totalRecords: number;
  rows: OverdueBookRow[];
  routes: string[];
}

export default function FrmBookOverDate() {
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [routes, setRoutes] = useState<string[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<string>("");
  const [rows, setRows] = useState<OverdueBookRow[]>([]);

  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);
  const [msg, setMsg] = useState<{
    text: string;
    type: "error" | "success" | "info" | "";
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

  const handleCollegeChange = async (college: string) => {
    setSelectedCollege(college);
    setRows([]);
    setRoutes([]);
    setSelectedRoute("");
    setMsg({ text: "", type: "" });

    if (!college || college === "Select") {
      return;
    }

    setLoadingData(true);
    try {
      const res = await reduxApiClient.get("book-over-date", {
        collegeName: college,
      });

      if (!res.success) {
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to load overdue books",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as BookOverDateData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return;
      }

      if (payload.rows.length === 0) {
        setMsg({ text: "No Record Found", type: "info" });
        return;
      }

      setRows(payload.rows);
      const routeList = Array.isArray(payload.routes) ? payload.routes : [];
      setRoutes(routeList);
      setSelectedRoute(routeList.length > 0 ? routeList[0] : "");
    } catch (err: unknown) {
      console.error("Error loading overdue books:", err);
      const errMsg =
        err instanceof Error ? err.message : "Network error loading overdue books";
      setMsg({ text: errMsg, type: "error" });
    } finally {
      setLoadingData(false);
    }
  };

  const handleSend = async () => {
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    if (!selectedRoute.trim()) {
      setMsg({ text: "Please specify Route", type: "error" });
      return;
    }

    if (rows.length === 0) {
      setMsg({ text: "No record found to send SMS.", type: "error" });
      return;
    }

    setSending(true);
    try {
      const res = await reduxApiClient.post("book-over-date/send", {
        collegeName: selectedCollege,
        route: selectedRoute.trim(),
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to send SMS",
          type: "error",
        });
        return;
      }

      const serverMsg = res.data?.message || "SMS has been sent successfully";
      const stats = res.data?.data as
        | { sentCount?: number; skippedCount?: number; failedCount?: number }
        | undefined;
      const detail =
        stats && typeof stats.sentCount === "number"
          ? ` (Sent: ${stats.sentCount}${stats.skippedCount ? `, Skipped: ${stats.skippedCount}` : ""}${stats.failedCount ? `, Failed: ${stats.failedCount}` : ""})`
          : "";

      setMsg({
        text: `${serverMsg}${detail}`,
        type: serverMsg.toLowerCase().includes("no record") ? "info" : "success",
      });
    } catch (err: unknown) {
      console.error("Error sending SMS:", err);
      const errMsg = err instanceof Error ? err.message : "Network error sending SMS";
      setMsg({ text: errMsg, type: "error" });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>SMS</span>
            <span>/</span>
            <span>After Overdue</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Book Over Date
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            View overdue student book issues and send reminder SMS via selected route.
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
              {msg.type === "error" ? "⚠️" : msg.type === "success" ? "✅" : "ℹ️"}
            </span>
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Filter & Send Controls Card matching screenshot */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 flex flex-col sm:flex-row sm:items-center gap-2">
            <label
              htmlFor="bod-college"
              className="sm:w-28 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider shrink-0"
            >
              College Name
            </label>
            <select
              id="bod-college"
              value={selectedCollege}
              onChange={(e) => handleCollegeChange(e.target.value)}
              disabled={loadingData || sending}
              className="flex-1 h-10 px-3 bg-white dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            >
              <option value="Select">Select</option>
              {colleges.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row sm:items-center gap-2">
            <label
              htmlFor="bod-route"
              className="sm:w-28 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider shrink-0"
            >
              Select Route :
            </label>
            <select
              id="bod-route"
              value={selectedRoute}
              onChange={(e) => {
                setSelectedRoute(e.target.value);
                setMsg({ text: "", type: "" });
              }}
              disabled={loadingData || sending || routes.length === 0}
              className="flex-1 h-10 px-3 bg-white dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
            >
              {routes.length === 0 ? (
                <option value=""></option>
              ) : (
                routes.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="lg:col-span-2 flex justify-end">
            <button
              type="button"
              onClick={handleSend}
              disabled={loadingData || sending}
              className="w-full lg:w-28 h-10 px-5 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {sending ? "Sending..." : "Send"}
            </button>
          </div>
        </div>

        {/* DataGridView Table */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1">
            <span>
              {loadingData
                ? "Loading overdue records..."
                : `Total Records: ${rows.length}`}
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-[#1f2f55] max-h-[540px] overflow-y-auto">
            <table className="w-full text-xs sm:text-sm text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-gray-100 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55]">
                <tr>
                  <th className="py-2.5 px-3 font-bold whitespace-nowrap">IDNo</th>
                  <th className="py-2.5 px-3 font-bold">StudentName</th>
                  <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                    StudentMobileNo
                  </th>
                  <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                    AccessionNo
                  </th>
                  <th className="py-2.5 px-3 font-bold">Title</th>
                  <th className="py-2.5 px-3 font-bold">Author</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1f2f55]">
                {loadingData ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-gray-500 dark:text-gray-400"
                    >
                      Loading...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 text-center text-gray-500 dark:text-gray-400"
                    >
                      {selectedCollege === "Select"
                        ? "Select College Name to view overdue books."
                        : "No Record Found"}
                    </td>
                  </tr>
                ) : (
                  rows.map((r, i) => (
                    <tr
                      key={`${r.IDNo}-${r.AccessionNo}-${i}`}
                      className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20"
                    >
                      <td className="py-2 px-3 font-medium whitespace-nowrap">
                        {r.IDNo}
                      </td>
                      <td className="py-2 px-3">{r.StudentName || ""}</td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {r.StudentMobileNo || ""}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {r.AccessionNo}
                      </td>
                      <td className="py-2 px-3">{r.Title || ""}</td>
                      <td className="py-2 px-3">{r.Author || ""}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
