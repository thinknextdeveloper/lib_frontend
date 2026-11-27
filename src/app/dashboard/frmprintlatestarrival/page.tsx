"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchColleges } from "@/store/slices/stockSlice";
import { clearReport, fetchLatestArrivals } from "@/store/slices/latestArrivalSlice";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const css = `
.lar-page {
  --a-card:#111827; --a-card2:#1b2538; --a-input:#0b1220; --a-border:#2a3650;
  --a-text:#e5e7eb; --a-muted:#9ca3af; --a-accent:#5b9cf5;
  width:100%; padding:40px 20px; text-align:left; color:var(--a-text); font-size:13px;
  box-sizing:border-box; background:transparent;
}
.lar-page *, .lar-page *::before, .lar-page *::after { box-sizing:border-box; }

.lar-top { display:flex; gap:16px; align-items:flex-start; justify-content:center; flex-wrap:wrap; }
.lar-card { width:100%; max-width:560px; background:var(--a-card); border:1px solid var(--a-border);
  border-radius:14px; padding:20px 22px; }
.lar-group { margin:0; border:1px solid var(--a-border); border-radius:12px; padding:16px 18px 6px; min-width:0; }
.lar-group > legend { padding:0 8px; font-size:13px; font-weight:600; color:var(--a-accent); }
.lar-sub { margin:4px 0 12px; padding:12px 14px 4px; border:1px solid var(--a-border); border-radius:10px; }
.lar-sub > legend { padding:0 8px; font-size:12px; color:var(--a-muted); }
.lar-sub:disabled, .lar-sub[disabled] { opacity:.5; }

.lar-f { display:grid; grid-template-columns:110px minmax(0,1fr); gap:10px; align-items:center; margin-bottom:12px; }
.lar-label { display:block; margin:0; font-weight:400; color:var(--a-muted); text-align:left; }
.lar-check { display:flex; align-items:center; gap:8px; margin:0 0 12px 120px; color:var(--a-text); cursor:pointer; }

.lar-page .lar-input, .lar-page .lar-select { display:block; width:100%; height:34px; margin:0; padding:6px 10px;
  background:var(--a-input); color:var(--a-text); border:1px solid var(--a-border); border-radius:8px;
  font:inherit; outline:none; }
.lar-page .lar-input:focus, .lar-page .lar-select:focus { border-color:var(--a-accent);
  box-shadow:0 0 0 2px rgba(91,156,245,.25); }
.lar-page .lar-input:disabled, .lar-page .lar-select:disabled { opacity:.5; cursor:not-allowed; }
.lar-page input[type="date"].lar-input { color-scheme:dark; }

.lar-actions { display:flex; flex-direction:column; gap:10px; width:120px; }
.lar-page .lar-btn { height:36px; padding:0 14px; border-radius:9px; cursor:pointer; font:inherit; font-weight:500;
  color:var(--a-text); background:var(--a-card2); border:1px solid var(--a-border); }
.lar-page .lar-btn:hover:not(:disabled) { border-color:var(--a-accent); }
.lar-page .lar-btn.primary { background:var(--a-accent); border-color:var(--a-accent); color:#fff; }
.lar-page .lar-btn:disabled { opacity:.5; cursor:not-allowed; }

.lar-notice { max-width:560px; margin:16px auto 0; padding:9px 12px; border-radius:9px; }
.lar-notice.error { background:rgba(239,68,68,.12); border:1px solid rgba(239,68,68,.4); color:#fca5a5; }
.lar-notice.info { background:rgba(91,156,245,.12); border:1px solid rgba(91,156,245,.4); color:#bfdbfe; }

/* ---- report (paper look, also what gets printed) ---- */
.lar-report { background:#fff; color:#111; max-width:960px; margin:28px auto 0; padding:24px 28px;
  border-radius:8px; font-family:Arial, Helvetica, sans-serif; }
.lar-report .head { text-align:center; margin-bottom:12px; }
.lar-report .head h2 { margin:0 0 4px; font-size:18px; }
.lar-report .head p { margin:0; font-size:12px; color:#444; }
.lar-report .sub { display:flex; justify-content:space-between; font-size:13px; font-weight:600; margin:10px 0 8px; }
.lar-report table { width:100%; border-collapse:collapse; font-size:11px; }
.lar-report th, .lar-report td { border:1px solid #999; padding:4px 5px; text-align:left; vertical-align:top; }
.lar-report th { background:#eee; }
.lar-report td.num, .lar-report th.num { text-align:right; }
.lar-report tfoot td { font-weight:700; background:#f5f5f5; }

@media print {
  @page { size: A4 portrait; margin: 12mm; }
  body * { visibility:hidden !important; }
  .lar-report, .lar-report * { visibility:visible !important; }
  .lar-report { position:absolute; left:0; top:0; width:100%; max-width:none; margin:0; padding:0; border-radius:0; }
  .lar-report thead { display:table-header-group; }
  .lar-report tr { page-break-inside:avoid; }
}
@media (max-width: 700px) {
  .lar-actions { width:100%; flex-direction:row; }
  .lar-f { grid-template-columns:1fr; gap:4px; }
  .lar-check { margin-left:0; }
}
`;

const todayStr = () => new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd
const ddmmyyyy = (iso: string) => iso.split("-").reverse().join("/");
const money = (v: unknown) => (parseFloat(String(v)) || 0).toFixed(2);

export default function LatestArrivalPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const colleges = useAppSelector((s) => s.stock.colleges);
  const { loading, report, error } = useAppSelector((s) => s.latestArrival);

  const [college, setCollege] = useState("Select");
  const [month, setMonth] = useState("0"); // 0 = Select
  const [between, setBetween] = useState(false);
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState(todayStr());
  const [notice, setNotice] = useState<{ type: "error" | "info"; text: string } | null>(null);
  const [period, setPeriod] = useState("");

  useEffect(() => {
    dispatch(fetchColleges());
    return () => {
      dispatch(clearReport());
    };
  }, [dispatch]);

  const reset = () => {
    setNotice(null);
    dispatch(clearReport());
  };

  const handlePrint = async () => {
    reset();
    if (college === "Select") return setNotice({ type: "error", text: "Select College Name" });

    let args;
    if (!between) {
      if (month === "0") return setNotice({ type: "error", text: "Select Month" });
      args = { college, mode: "month" as const, month: parseInt(month, 10) };
      setPeriod(`Month : ${MONTHS[parseInt(month, 10) - 1]}`);
    } else {
      if (!from || !to || from > to)
        return setNotice({ type: "error", text: "Select valid Dates" });
      args = { college, mode: "dates" as const, from, to };
      setPeriod(`From ${ddmmyyyy(from)} To ${ddmmyyyy(to)}`);
    }

    const res = await dispatch(fetchLatestArrivals(args));
    if (fetchLatestArrivals.fulfilled.match(res)) {
      if (res.payload.rows.length > 0) {
        setTimeout(() => window.print(), 300); // let the report render first
      } else {
        setNotice({ type: "info", text: "No Record Found" });
      }
    }
  };

  const showReport = report && report.rows.length > 0;

  return (
    <div className="lar-page">
      <style>{css}</style>

      <div className="lar-top">
        <div className="lar-card">
          <fieldset className="lar-group">
            <legend>Latest Arrivals</legend>

            <div className="lar-f">
              <span className="lar-label">College Name</span>
              <select
                className="lar-select"
                value={college}
                onChange={(e) => {
                  setCollege(e.target.value);
                  reset();
                }}
              >
                <option>Select</option>
                {colleges.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="lar-f">
              <span className="lar-label">Select Month</span>
              <select
                className="lar-select"
                value={month}
                disabled={between}
                onChange={(e) => {
                  setMonth(e.target.value);
                  reset();
                }}
              >
                <option value="0">Select</option>
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <label className="lar-check">
              <input
                type="checkbox"
                checked={between}
                onChange={(e) => {
                  setBetween(e.target.checked);
                  reset();
                }}
              />
              Between Dates
            </label>

            <fieldset className="lar-sub" disabled={!between}>
              <legend>Between Two dates</legend>
              <div className="lar-f">
                <span className="lar-label">From</span>
                <input className="lar-input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div className="lar-f">
                <span className="lar-label">To</span>
                <input className="lar-input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
            </fieldset>
          </fieldset>
        </div>

        <div className="lar-actions">
          <button className="lar-btn primary" onClick={handlePrint} disabled={loading}>
            {loading ? "Loading..." : "Print"}
          </button>
          <button className="lar-btn" onClick={() => router.push("/dashboard")}>
            Close
          </button>
        </div>
      </div>

      {(notice || error) && (
        <div className={`lar-notice ${notice ? notice.type : "error"}`}>{notice ? notice.text : error}</div>
      )}

      {showReport && report && (
        <div className="lar-report">
          <div className="head">
            <h2>{report.college}</h2>
            {report.address1 && <p>{report.address1}</p>}
            {report.address2 && <p>{report.address2}</p>}
          </div>

          <div className="sub">
            <span>Latest Arrivals ({period})</span>
            <span>Total Records : {report.rows.length}</span>
          </div>

          <table>
            <thead>
              <tr>
                <th>Acc. No.</th>
                <th>Date</th>
                <th>Title</th>
                <th>Author</th>
                <th>Publisher</th>
                <th>Edition</th>
                <th>Year</th>
                <th className="num">Price</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.AccessionNo}</td>
                  <td>{r.DateEntry}</td>
                  <td>{r.Title}</td>
                  <td>{r.Author}</td>
                  <td>{r.Publisher}</td>
                  <td>{r.Edition}</td>
                  <td>{r.Year}</td>
                  <td className="num">{money(r.Price)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={7} className="num">
                  Grand Total
                </td>
                <td className="num">{money(report.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}