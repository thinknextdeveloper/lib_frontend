"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchColleges } from "@/store/slices/stockSlice";
import { clearLocations, fetchLocations } from "@/store/slices/locationSlice";

const PAGE_SIZE = 100;

const css = `
.loc-page {
  --l-card:#111827; --l-card2:#1b2538; --l-input:#0b1220; --l-border:#2a3650;
  --l-text:#e5e7eb; --l-muted:#9ca3af; --l-accent:#5b9cf5;
  width:100%; max-width:1100px; margin:0 auto; padding:24px 20px 40px; text-align:left;
  color:var(--l-text); font-size:13px; box-sizing:border-box; background:transparent;
}
.loc-page *, .loc-page *::before, .loc-page *::after { box-sizing:border-box; }

.loc-top { display:flex; gap:16px; align-items:flex-start; margin-bottom:16px; flex-wrap:wrap; }
.loc-group { margin:0; background:var(--l-card); border:1px solid var(--l-border); border-radius:12px;
  padding:14px 16px; min-width:0; }
.loc-group > legend { padding:0 8px; font-size:12px; font-weight:600; color:var(--l-accent); }
.loc-select-card { flex:1 1 420px; max-width:560px; }
.loc-f { display:grid; grid-template-columns:100px minmax(0,1fr); gap:10px; align-items:center; margin-bottom:12px; }
.loc-f .loc-label { color:var(--l-muted); }
.loc-label { display:block; margin:0; font-weight:400; text-align:left; }

.loc-page .loc-select { display:block; width:100%; height:34px; padding:6px 10px; margin:0;
  background:var(--l-input); color:var(--l-text); border:1px solid var(--l-border); border-radius:8px;
  font:inherit; outline:none; }
.loc-page .loc-select:focus { border-color:var(--l-accent); box-shadow:0 0 0 2px rgba(91,156,245,.25); }

.loc-page .loc-btn { height:34px; padding:0 18px; border-radius:9px; cursor:pointer; font:inherit;
  font-weight:500; color:var(--l-text); background:var(--l-card2); border:1px solid var(--l-border);
  white-space:nowrap; }
.loc-page .loc-btn:hover:not(:disabled) { border-color:var(--l-accent); }
.loc-page .loc-btn.primary { background:var(--l-accent); border-color:var(--l-accent); color:#fff; }
.loc-page .loc-btn:disabled { opacity:.5; cursor:not-allowed; }
.loc-actions { display:flex; flex-direction:column; gap:10px; width:150px; }
.loc-actions .loc-btn { width:100%; }

.loc-msg { min-height:20px; margin:0 0 10px; font-size:13px; }
.loc-msg.error { color:#fca5a5; }
.loc-msg.info { color:var(--l-muted); }

.loc-tablewrap { max-height:540px; overflow:auto; border:1px solid var(--l-border); border-radius:10px;
  background:var(--l-input); }
.loc-table { width:100%; border-collapse:collapse; table-layout:fixed; }
.loc-table th { position:sticky; top:0; background:var(--l-card2); text-align:left; padding:9px 12px;
  font-weight:600; border-bottom:1px solid var(--l-border); }
.loc-table td { padding:8px 12px; border-bottom:1px solid rgba(42,54,80,.6); text-align:left;
  overflow-wrap:anywhere; vertical-align:top; }
.loc-table tr:hover td { background:rgba(91,156,245,.07); }
.loc-empty { padding:40px 20px; text-align:center; color:var(--l-muted); }

.loc-pager { display:flex; gap:10px; align-items:center; justify-content:space-between; margin-top:12px;
  color:var(--l-muted); flex-wrap:wrap; }
.loc-pager .loc-btn { height:30px; padding:0 14px; }

@media (max-width: 700px) {
  .loc-actions { width:100%; flex-direction:row; }
  .loc-f { grid-template-columns:1fr; gap:4px; }
}
`;

// keep spreadsheet apps from running cell text that starts with a formula character
const csvCell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

export default function SettingLocationPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const colleges = useAppSelector((s) => s.stock.colleges);
  const { loading, rows, loaded, error } = useAppSelector((s) => s.locationReport);

  const [college, setCollege] = useState("Select");
  const [msg, setMsg] = useState<string | null>(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    dispatch(fetchColleges());
    return () => {
      dispatch(clearLocations());
    };
  }, [dispatch]);

  const onCollege = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCollege(e.target.value);
    setMsg(null);
    setPage(0);
    dispatch(clearLocations());
  };

  const onDisplay = async () => {
    if (college === "Select") {
      setMsg("Select College Name");
      return;
    }
    setMsg(null);
    setPage(0);
    await dispatch(fetchLocations(college));
  };

  const exportCsv = () => {
    if (rows.length === 0) {
      setMsg("No Record to Export");
      return;
    }
    const lines = [
      ["Location", "Title", "Author", "Edition"].map(csvCell).join(","),
      ...rows.map((r) => [r.Location, r.Title, r.Author, r.Edition].map(csvCell).join(",")),
    ];
    // BOM so Excel reads UTF-8 correctly
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safe = college.replace(/[^\w\-]+/g, "_").slice(0, 40);
    a.href = url;
    a.download = `Location_${safe}_${new Date().toLocaleDateString("en-CA")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visible = rows.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const message = msg || error || (loaded && rows.length === 0 ? "No Record Found" : "");
  const messageType = msg || error ? "error" : "info";

  return (
    <div className="loc-page">
      <style>{css}</style>

      <div className="loc-top">
        <fieldset className="loc-group loc-select-card">
          <legend>Location</legend>
          <div className="loc-f">
            <span className="loc-label">College Name</span>
            <select className="loc-select" value={college} onChange={onCollege}>
              <option>Select</option>
              {colleges.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <button className="loc-btn primary" onClick={onDisplay} disabled={loading}>
            {loading ? "Loading..." : "Display"}
          </button>
        </fieldset>

        <div className="loc-actions">
          <button className="loc-btn" onClick={exportCsv} disabled={rows.length === 0}>
            Export To Excel
          </button>
          <button className="loc-btn" onClick={() => router.push("/dashboard")}>
            Close
          </button>
        </div>
      </div>

      <div className={`loc-msg ${messageType}`}>{message}</div>

      <fieldset className="loc-group">
        <legend>Location Details</legend>

        <div className="loc-tablewrap">
          {rows.length === 0 ? (
            <div className="loc-empty">
              {loading ? "Loading..." : "Select a college and click Display"}
            </div>
          ) : (
            <table className="loc-table">
              <colgroup>
                <col style={{ width: "14%" }} />
                <col style={{ width: "40%" }} />
                <col style={{ width: "30%" }} />
                <col style={{ width: "16%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th>Location</th>
                  <th>Title</th>
                  <th>Author</th>
                  <th>Edition</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r, i) => (
                  <tr key={page * PAGE_SIZE + i}>
                    <td>{r.Location}</td>
                    <td>{r.Title}</td>
                    <td>{r.Author}</td>
                    <td>{r.Edition}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {rows.length > 0 && (
          <div className="loc-pager">
            <span>
              Total Records : {rows.length} &nbsp;|&nbsp; Page {page + 1} of {pageCount}
            </span>
            <span style={{ display: "flex", gap: 8 }}>
              <button className="loc-btn" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                Prev
              </button>
              <button
                className="loc-btn"
                disabled={page >= pageCount - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </span>
          </div>
        )}
      </fieldset>
    </div>
  );
}