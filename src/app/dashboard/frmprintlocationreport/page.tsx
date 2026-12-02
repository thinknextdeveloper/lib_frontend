"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchColleges } from "@/store/slices/stockSlice";
import { clearReport, fetchLocationReport } from "@/store/slices/locationPrintSlice";

const css = `
.lrp-page {
  --r-card:#111827; --r-card2:#1b2538; --r-input:#0b1220; --r-border:#2a3650;
  --r-text:#e5e7eb; --r-muted:#9ca3af; --r-accent:#5b9cf5;
  width:100%; padding:40px 20px; text-align:left; color:var(--r-text); font-size:13px;
  box-sizing:border-box; background:transparent;
}
.lrp-page *, .lrp-page *::before, .lrp-page *::after { box-sizing:border-box; }

.lrp-top { display:flex; gap:16px; align-items:flex-start; justify-content:center; flex-wrap:wrap; }
.lrp-card { width:100%; max-width:560px; background:var(--r-card); border:1px solid var(--r-border);
  border-radius:14px; padding:20px 22px; }
.lrp-group { margin:0; border:1px solid var(--r-border); border-radius:12px; padding:18px 20px 8px; min-width:0; }
.lrp-group > legend { padding:0 8px; font-size:13px; font-weight:600; color:var(--r-accent); }
.lrp-f { display:grid; grid-template-columns:110px minmax(0,1fr); gap:10px; align-items:center; margin-bottom:12px; }
.lrp-label { display:block; margin:0; font-weight:400; color:var(--r-muted); text-align:left; }

.lrp-page .lrp-select { display:block; width:100%; height:34px; margin:0; padding:6px 10px;
  background:var(--r-input); color:var(--r-text); border:1px solid var(--r-border); border-radius:8px;
  font:inherit; outline:none; }
.lrp-page .lrp-select:focus { border-color:var(--r-accent); box-shadow:0 0 0 2px rgba(91,156,245,.25); }

.lrp-actions { display:flex; flex-direction:column; gap:10px; width:120px; }
.lrp-page .lrp-btn { height:36px; padding:0 14px; border-radius:9px; cursor:pointer; font:inherit; font-weight:500;
  color:var(--r-text); background:var(--r-card2); border:1px solid var(--r-border); }
.lrp-page .lrp-btn:hover:not(:disabled) { border-color:var(--r-accent); }
.lrp-page .lrp-btn.primary { background:var(--r-accent); border-color:var(--r-accent); color:#fff; }
.lrp-page .lrp-btn:disabled { opacity:.5; cursor:not-allowed; }

.lrp-notice { max-width:560px; margin:16px auto 0; padding:9px 12px; border-radius:9px; }
.lrp-notice.error { background:rgba(239,68,68,.12); border:1px solid rgba(239,68,68,.4); color:#fca5a5; }
.lrp-notice.info { background:rgba(91,156,245,.12); border:1px solid rgba(91,156,245,.4); color:#bfdbfe; }

/* ---- report (paper look, also what gets printed) ---- */
.lrp-report { background:#fff; color:#111; max-width:900px; margin:28px auto 0; padding:24px 28px;
  border-radius:8px; font-family:Arial, Helvetica, sans-serif; }
.lrp-report .head { text-align:center; margin-bottom:12px; }
.lrp-report .head h2 { margin:0 0 4px; font-size:18px; }
.lrp-report .head p { margin:0; font-size:12px; color:#444; }
.lrp-report .sub { display:flex; justify-content:space-between; font-size:13px; font-weight:600; margin:10px 0 8px; }
.lrp-report table { width:100%; border-collapse:collapse; font-size:12px; table-layout:fixed; }
.lrp-report th, .lrp-report td { border:1px solid #999; padding:5px 6px; text-align:left; vertical-align:top;
  overflow-wrap:anywhere; }
.lrp-report th { background:#eee; }

@media print {
  @page { size: A4 portrait; margin: 12mm; }
  body * { visibility:hidden !important; }
  .lrp-report, .lrp-report * { visibility:visible !important; }
  .lrp-report { position:absolute; left:0; top:0; width:100%; max-width:none; margin:0; padding:0; border-radius:0; }
  .lrp-report thead { display:table-header-group; }
  .lrp-report tr { page-break-inside:avoid; }
}
@media (max-width: 700px) {
  .lrp-actions { width:100%; flex-direction:row; }
  .lrp-f { grid-template-columns:1fr; gap:4px; }
}
`;

export default function LocationReportPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const colleges = useAppSelector((s) => s.stock.colleges);
  const { loading, report, error } = useAppSelector((s) => s.locationPrint);

  const [college, setCollege] = useState("Select");
  const [notice, setNotice] = useState<{ type: "error" | "info"; text: string } | null>(null);

  useEffect(() => {
    dispatch(fetchColleges());
    return () => {
      dispatch(clearReport());
    };
  }, [dispatch]);

  const handlePrint = async () => {
    setNotice(null);
    dispatch(clearReport());
    if (college === "Select") {
      setNotice({ type: "error", text: "Select College Name" });
      return;
    }

    const res = await dispatch(fetchLocationReport(college));
    if (fetchLocationReport.fulfilled.match(res)) {
      if (res.payload.rows.length > 0) {
        setTimeout(() => window.print(), 300); // let the report render first
      } else {
        setNotice({ type: "info", text: "No Record Found" });
      }
    }
  };

  const showReport = report && report.rows.length > 0;

  return (
    <div className="lrp-page">
      <style>{css}</style>

      <div className="lrp-top">
        <div className="lrp-card">
          <fieldset className="lrp-group">
            <legend>Location Report</legend>
            <div className="lrp-f">
              <span className="lrp-label">College Name</span>
              <select
                className="lrp-select"
                value={college}
                onChange={(e) => {
                  setCollege(e.target.value);
                  setNotice(null);
                  dispatch(clearReport());
                }}
              >
                <option>Select</option>
                {colleges.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </fieldset>
        </div>

        <div className="lrp-actions">
          <button className="lrp-btn primary" onClick={handlePrint} disabled={loading}>
            {loading ? "Loading..." : "Print"}
          </button>
          <button className="lrp-btn" onClick={() => router.push("/dashboard")}>
            Close
          </button>
        </div>
      </div>

      {(notice || error) && (
        <div className={`lrp-notice ${notice ? notice.type : "error"}`}>{notice ? notice.text : error}</div>
      )}

      {showReport && report && (
        <div className="lrp-report">
          <div className="head">
            <h2>{report.college}</h2>
            {report.address1 && <p>{report.address1}</p>}
            {report.address2 && <p>{report.address2}</p>}
          </div>

          <div className="sub">
            <span>Location Report</span>
            <span>Total Records : {report.rows.length}</span>
          </div>

          <table>
            <colgroup>
              <col style={{ width: "14%" }} />
              <col style={{ width: "28%" }} />
              <col style={{ width: "42%" }} />
              <col style={{ width: "16%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Location</th>
                <th>Author</th>
                <th>Title</th>
                <th>Edition</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.Location}</td>
                  <td>{r.Author}</td>
                  <td>{r.Title}</td>
                  <td>{r.Edition}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}