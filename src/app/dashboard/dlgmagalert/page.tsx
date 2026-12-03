"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface MagAlertRow {
  Title: string | null;
  SubscriptionFrom: string | null;
  SubScriptionTo: string | null;
}

export default function DlgMagAlert() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [rows, setRows] = useState<MagAlertRow[]>([]);
  const [hasLoaded, setHasLoaded] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedRowIdx, setSelectedRowIdx] = useState<number>(0);
  const [errMsg, setErrMsg] = useState<string>("");

  // Load assigned colleges (SelectedIndex = 0 -> "Select" on initial load)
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

  const showPeriodicals = async (college: string) => {
    if (!college || college === "Select") {
      setRows([]);
      setHasLoaded(false);
      setErrMsg("");
      return;
    }

    setLoading(true);
    setHasLoaded(true);
    setErrMsg("");

    try {
      const params = new URLSearchParams({ collegeName: college });
      const res = await reduxApiClient.get(`mag-alert?${params.toString()}`);

      if (res.success) {
        const data: MagAlertRow[] = res.data?.data || [];
        setRows(data);
        setSelectedRowIdx(0);
      } else {
        setRows([]);
        setErrMsg(res.error?.message || res.data?.message || "Failed to load periodical alerts");
      }
    } catch (err) {
      console.error("Failed to fetch magazine alerts", err);
      setRows([]);
      setErrMsg("Network error loading periodical alerts");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Periodicals Alert</span>
            <span>/</span>
            <span>Renew Following</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Renew Following
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Periodicals and magazines whose subscription expires within the next 60 days or has expired.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.back()}
          className="h-10 px-5 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
        >
          Close
        </button>
      </div>

      {errMsg && (
        <div className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
          ⚠️ {errMsg}
        </div>
      )}

      {/* College Name Selector Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <label className="sm:col-span-3 text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">
            College Name
          </label>
          <div className="sm:col-span-9">
            <select
              value={selectedCollege}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedCollege(next);
                void showPeriodicals(next);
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
      </div>

      {/* Periodicals Name Grid */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-200 dark:border-[#1f2f55] flex items-center justify-between bg-gray-50/70 dark:bg-[#0a1226]/70">
          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
            Periodicals Name
          </span>
          {hasLoaded && (
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              {rows.length.toLocaleString()} item(s)
            </span>
          )}
        </div>

        <div className="overflow-auto max-h-[460px] min-h-[260px]">
          <table className="w-full border-collapse text-left text-xs sm:text-[13px] whitespace-nowrap">
            {rows.length > 0 && (
              <thead className="sticky top-0 z-10 bg-gray-100 dark:bg-[#0a1226] text-gray-800 dark:text-gray-200 border-b border-gray-300 dark:border-[#1f2f55] font-semibold">
                <tr>
                  <th className="w-8 py-2 px-2 border-r border-gray-300 dark:border-[#1f2f55]" />
                  <th className="py-2 px-3 min-w-[300px] border-r border-gray-300 dark:border-[#1f2f55]">
                    Title
                  </th>
                  <th className="py-2 px-3 min-w-[130px] border-r border-gray-300 dark:border-[#1f2f55]">
                    SubscriptionFrom
                  </th>
                  <th className="py-2 px-3 min-w-[130px]">SubScriptionTo</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading Periodicals...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-20 text-center text-gray-400 dark:text-gray-500">
                    {hasLoaded
                      ? "No periodicals due for renewal within 60 days."
                      : "Select a College Name to view periodicals due for renewal."}
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const isSelected = selectedRowIdx === idx;
                  return (
                    <tr
                      key={`${row.Title || "item"}-${idx}`}
                      onClick={() => setSelectedRowIdx(idx)}
                      className={
                        isSelected
                          ? "bg-[#1a73e8] text-white cursor-pointer"
                          : "bg-white dark:bg-[#111c38] text-gray-800 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer"
                      }
                    >
                      <td
                        className={`w-8 py-1.5 px-2 text-center text-[10px] border-r select-none ${
                          isSelected
                            ? "bg-gray-200 text-gray-900 border-gray-300"
                            : "bg-gray-50 dark:bg-[#0a1226] text-gray-400 border-gray-200 dark:border-[#1f2f55]"
                        }`}
                      >
                        {isSelected ? "▶" : ""}
                      </td>
                      <td
                        className={`py-1.5 px-3 border-r ${
                          isSelected ? "border-blue-400/50" : "border-gray-200 dark:border-[#1f2f55]"
                        }`}
                      >
                        {row.Title || "-"}
                      </td>
                      <td
                        className={`py-1.5 px-3 border-r ${
                          isSelected ? "border-blue-400/50" : "border-gray-200 dark:border-[#1f2f55]"
                        }`}
                      >
                        {row.SubscriptionFrom || "-"}
                      </td>
                      <td className="py-1.5 px-3">{row.SubScriptionTo || "-"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
