"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../../store/index";
import {
  fetchLoginTypes,
  findStaff,
  generatePassword,
  resetUserMgmt,
  clearMessages,
} from "@/store/slices/userManagementSlice";

const inputCls =
  "w-full rounded border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-sm text-slate-200 disabled:opacity-80";

function ReadField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <label className="w-28 shrink-0 text-sm text-slate-300">{label}</label>
      <input readOnly value={value} className={inputCls} />
    </div>
  );
}

export default function UserManagementPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { loginTypes, staff, photo, colleges, users, finding, generating, message, error } =
    useSelector((s: RootState) => s.userMgmt);

  const [idNo, setIdNo] = useState("");
  const [loginType, setLoginType] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [localErr, setLocalErr] = useState("");

  const found = !!staff;

  useEffect(() => {
    dispatch(fetchLoginTypes());
  }, [dispatch]);

  // new staff / reset => clear checked colleges
  useEffect(() => {
    setSelected([]);
  }, [staff]);

  const handleFind = async () => {
    setLocalErr("");
    dispatch(clearMessages());
    const id = idNo.trim();
    if (!id) return setLocalErr("Please specify ID No.");
    if (!/^\d{6}$/.test(id)) return setLocalErr("Please specify valid ID No.");
    if (!loginType) return setLocalErr("Please specify Login Type");
    const r = await dispatch(findStaff(id));
    if (findStaff.rejected.match(r)) {
      setIdNo("");
    }
  };

  const handleNewEntry = () => {
    setIdNo("");
    setLoginType("");
    setSelected([]);
    setLocalErr("");
    dispatch(resetUserMgmt());
  };

  const allChecked = colleges.length > 0 && selected.length === colleges.length;

  const toggleAll = (checked: boolean) => setSelected(checked ? [...colleges] : []);

  const toggleOne = (c: string) =>
    setSelected((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));

  const handleGenerate = () => {
    setLocalErr("");
    if (!staff) return;
    if (!/^\d{6}$/.test(staff.idNo)) return setLocalErr("Please specify valid ID No.");
    if (!loginType) return setLocalErr("Please specify Login Type");
    if (!selected.length) return setLocalErr("Please specify College Name");
    dispatch(generatePassword({ idNo: staff.idNo, loginType, colleges: selected }));
  };

  const shownError = localErr || error;

  return (
    <div className="space-y-4 p-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-slate-300">Enter ID No. :</label>
        <input
          value={idNo}
          onChange={(e) => setIdNo(e.target.value.replace(/\D/g, "").slice(0, 6))}
          onKeyDown={(e) => e.key === "Enter" && handleFind()}
          inputMode="numeric"
          maxLength={6}
          className="w-36 rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm text-slate-100 outline-none focus:border-blue-500"
        />
        <label className="ml-3 text-sm text-slate-300">Login Type :</label>
        <select
          value={loginType}
          onChange={(e) => setLoginType(e.target.value)}
          className="w-48 rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm text-slate-100 outline-none focus:border-blue-500"
        >
          <option value="">Select</option>
          {loginTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <button
          onClick={handleFind}
          disabled={finding}
          className="rounded bg-blue-600 px-4 py-1.5 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {finding ? "Finding..." : "Find"}
        </button>
        <button
          onClick={handleNewEntry}
          className="rounded bg-slate-700 px-4 py-1.5 text-sm text-white hover:bg-slate-600"
        >
          New Entry
        </button>
        <button
          onClick={() => router.back()}
          className="rounded bg-slate-700 px-4 py-1.5 text-sm text-white hover:bg-slate-600"
        >
          Close
        </button>
      </div>

      {shownError && <p className="text-sm text-red-400">{shownError}</p>}
      {message && !shownError && <p className="text-sm text-green-400">{message}</p>}

      {/* Personal detail + photo */}
      <div className="flex flex-wrap items-start gap-4">
        <fieldset className="min-w-[640px] flex-1 rounded-lg border border-slate-700 bg-slate-900/60 p-4">
          <legend className="px-2 text-sm text-slate-300">Personal Detail</legend>
          <div className="grid gap-3 md:grid-cols-2">
            <ReadField label="College Name :" value={staff?.collegeName ?? ""} />
            <ReadField label="ID No. :" value={staff?.idNo ?? ""} />
            <ReadField label="Name :" value={staff?.name ?? ""} />
            <ReadField label="Father Name :" value={staff?.fatherName ?? ""} />
            <ReadField label="Department :" value={staff?.department ?? ""} />
            <ReadField label="Designation :" value={staff?.designation ?? ""} />
          </div>
        </fieldset>

        <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded border border-slate-700 bg-slate-800">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Staff" className="h-full w-full object-cover" />
          ) : (
            <svg viewBox="0 0 24 24" className="h-14 w-14 text-slate-600" fill="currentColor">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" />
            </svg>
          )}
        </div>
      </div>

      {/* Assign colleges */}
      <fieldset
        disabled={!found}
        className="max-w-3xl rounded-lg border border-slate-700 bg-slate-900/60 p-4 disabled:opacity-50"
      >
        <legend className="px-2 text-sm text-slate-300">Assign College to</legend>
        <div className="flex gap-6">
          <label className="flex h-fit items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={allChecked}
              onChange={(e) => toggleAll(e.target.checked)}
            />
            All Colleges
          </label>
          <div className="h-40 w-full max-w-md overflow-auto rounded border border-slate-700 bg-slate-800 p-2">
            {colleges.map((c) => (
              <label key={c} className="flex items-center gap-2 py-0.5 text-sm text-slate-200">
                <input
                  type="checkbox"
                  checked={selected.includes(c)}
                  onChange={() => toggleOne(c)}
                />
                {c}
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      {/* Generate password */}
      <fieldset
        disabled={!found}
        className="max-w-3xl rounded-lg border border-slate-700 bg-slate-900/60 p-4 disabled:opacity-50"
      >
        <legend className="px-2 text-sm text-slate-300">Generate Password</legend>
        <div className="flex justify-center">
          <button
            onClick={handleGenerate}
            disabled={!found || generating}
            className="rounded bg-blue-600 px-6 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate New Password"}
          </button>
        </div>
      </fieldset>

      {/* User grid */}
      <div className="max-w-5xl">
        <div className="overflow-auto rounded border border-slate-700 bg-slate-900/60">
          <table className="w-full text-left text-sm text-slate-200">
            <thead className="bg-slate-800 text-slate-300">
              <tr>
                {["UserName", "Password", "LoginType", "ApplicationType", "ApplicationName", "CollegeName"].map(
                  (h) => (
                    <th key={h} className="whitespace-nowrap px-3 py-2 font-medium">
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-10 text-center text-slate-500">
                    No records
                  </td>
                </tr>
              ) : (
                users.map((u, i) => (
                  <tr key={`${u.CollegeName}-${u.LoginType}-${i}`} className="border-t border-slate-800">
                    <td className="px-3 py-2">{u.UserName}</td>
                    <td className="px-3 py-2 font-mono">{u.Password}</td>
                    <td className="px-3 py-2">{u.LoginType}</td>
                    <td className="px-3 py-2">{u.ApplicationType}</td>
                    <td className="px-3 py-2">{u.ApplicationName}</td>
                    <td className="px-3 py-2">{u.CollegeName}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {users.length > 0 && (
          <p className="mt-2 text-sm text-slate-300">Total Records : {users.length}</p>
        )}
      </div>
    </div>
  );
}