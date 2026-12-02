"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../../store/index";
import { fetchLoginTypes } from "@/store/slices/userManagementSlice";
import {
  findRights,
  removeRights,
  submitRights,
  addSelected,
  addAll,
  resetRights,
  clearMessages,
  type MenuItem,
} from "@/store/slices/assignRightsSlice";

const inputCls =
  "w-full rounded border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-sm text-slate-200";

function ReadField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <label className="w-28 shrink-0 text-sm text-slate-300">{label}</label>
      <input readOnly value={value} className={inputCls} />
    </div>
  );
}

function RightsList({
  title,
  items,
  selected,
  onToggle,
}: {
  title: string;
  items: MenuItem[];
  selected: number[];
  onToggle: (id: number) => void;
}) {
  return (
    <div className="w-72">
      <p className="mb-1 text-xs text-slate-400">{title}</p>
      <div className="h-72 overflow-auto rounded border border-slate-700 bg-slate-900">
        <table className="w-full text-left text-sm text-slate-200">
          <thead className="sticky top-0 bg-slate-800 text-slate-300">
            <tr>
              <th className="w-14 px-2 py-1.5 font-medium">ID</th>
              <th className="px-2 py-1.5 font-medium">Menu Text</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const on = selected.includes(it.id);
              return (
                <tr
                  key={it.id}
                  onClick={() => onToggle(it.id)}
                  className={`cursor-pointer border-t border-slate-800 ${
                    on ? "bg-blue-600/40" : "hover:bg-slate-800/70"
                  }`}
                >
                  <td className="px-2 py-1">{it.id}</td>
                  <td className="px-2 py-1">{it.text}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AssignRightsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const loginTypes = useSelector((s: RootState) => s.userMgmt.loginTypes);
  const { staff, photo, hasPassword, menu, assigned, submitted, finding, saving, message, error } =
    useSelector((s: RootState) => s.assignRights);

  const [idNo, setIdNo] = useState("");
  const [loginType, setLoginType] = useState("");
  const [leftSel, setLeftSel] = useState<number[]>([]);
  const [rightSel, setRightSel] = useState<number[]>([]);
  const [localErr, setLocalErr] = useState("");

  const canWork = !!staff && hasPassword;

  useEffect(() => {
    dispatch(fetchLoginTypes());
  }, [dispatch]);

  // legacy: login type starts on the first item
  useEffect(() => {
    if (!loginType && loginTypes.length) setLoginType(loginTypes[0]);
  }, [loginTypes, loginType]);

  const toggle = (setter: React.Dispatch<React.SetStateAction<number[]>>) => (id: number) =>
    setter((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const handleFind = async () => {
    setLocalErr("");
    dispatch(clearMessages());
    setLeftSel([]);
    setRightSel([]);
    const id = idNo.trim();
    if (!id) return setLocalErr("Please specify ID No.");
    if (!/^\d{6}$/.test(id)) return setLocalErr("Please specify valid ID No.");
    if (!loginType) return setLocalErr("Please specify Login Type");
    const r = await dispatch(findRights({ idNo: id, loginType }));
    if (findRights.rejected.match(r)) setIdNo("");
  };

  const handleForward = () => {
    if (!leftSel.length) return;
    dispatch(addSelected(leftSel));
    setLeftSel([]);
  };

  const handleForwardAll = () => {
    dispatch(addAll());
    setLeftSel([]);
  };

  // legacy "<" deletes the selected rights from the DB immediately
  const handleBack = async () => {
    if (!staff || !rightSel.length) return;
    await dispatch(removeRights({ idNo: staff.idNo, loginType, itemIds: rightSel }));
    setRightSel([]);
  };

  // legacy "<<" deletes all of the user's rights from the DB immediately
  const handleBackAll = async () => {
    if (!staff) return;
    await dispatch(removeRights({ idNo: staff.idNo, loginType, all: true }));
    setRightSel([]);
  };

  const handleSubmit = () => {
    setLocalErr("");
    if (!staff) return setLocalErr("Please specify ID No.");
    if (!/^\d{6}$/.test(staff.idNo)) return setLocalErr("Please specify valid ID No.");
    if (!loginType) return setLocalErr("Please specify Login Type");
    if (!assigned.length) return setLocalErr("No Rights found to assigned.");
    dispatch(
      submitRights({ idNo: staff.idNo, loginType, itemIds: assigned.map((a) => a.id) })
    );
  };

  const handleNewEntry = () => {
    setIdNo("");
    setLoginType(loginTypes[0] ?? "");
    setLeftSel([]);
    setRightSel([]);
    setLocalErr("");
    dispatch(resetRights());
  };

  const shownError = localErr || error;
  const arrowBtn =
    "w-10 rounded bg-slate-700 py-1.5 text-sm text-white hover:bg-slate-600 disabled:opacity-40";

  return (
    <div className="p-6">
      <fieldset className="max-w-5xl space-y-5 rounded-lg border border-slate-700 bg-slate-900/60 p-6">
        <legend className="px-2 text-sm font-medium text-slate-300">Assign Right&apos;s</legend>

        {/* ID + login type */}
        <div className="mx-auto max-w-md space-y-3">
          <div className="flex items-center gap-3">
            <label className="w-28 text-right text-sm text-slate-300">Enter ID No. :</label>
            <input
              value={idNo}
              onChange={(e) => setIdNo(e.target.value.replace(/\D/g, "").slice(0, 6))}
              onKeyDown={(e) => e.key === "Enter" && handleFind()}
              inputMode="numeric"
              maxLength={6}
              className="w-full rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm text-slate-100 outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex items-center gap-3">
            <label className="w-28 text-right text-sm text-slate-300">Login Type :</label>
            <select
              value={loginType}
              onChange={(e) => setLoginType(e.target.value)}
              className="w-full rounded border border-slate-600 bg-slate-800 px-3 py-1.5 text-sm text-slate-100 outline-none focus:border-blue-500"
            >
              <option value="">Select</option>
              {loginTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 pl-[7.75rem]">
            <button
              onClick={handleFind}
              disabled={finding}
              className="rounded bg-blue-600 px-5 py-1.5 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {finding ? "Finding..." : "Find"}
            </button>
            <button
              onClick={() => router.back()}
              className="rounded bg-slate-700 px-5 py-1.5 text-sm text-white hover:bg-slate-600"
            >
              Close
            </button>
          </div>
        </div>

        {shownError && <p className="text-sm text-red-400">{shownError}</p>}
        {message && !shownError && <p className="text-sm text-green-400">{message}</p>}

        {/* Personal detail + photo */}
        <div className="flex flex-wrap items-start gap-4">
          <fieldset className="min-w-[620px] flex-1 rounded-lg border border-slate-700 p-4">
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

        {/* Lists + arrows + actions */}
        <div className="flex flex-wrap items-center gap-6">
          <RightsList
            title="All menu items"
            items={menu}
            selected={leftSel}
            onToggle={toggle(setLeftSel)}
          />

          <div className="flex flex-col gap-3">
            <button onClick={handleForward} disabled={!canWork} className={arrowBtn} title="Add selected">
              &gt;
            </button>
            <button onClick={handleForwardAll} disabled={!canWork} className={arrowBtn} title="Add all">
              &gt;&gt;
            </button>
            <button
              onClick={handleBack}
              disabled={!canWork || saving}
              className={arrowBtn}
              title="Remove selected (saved immediately)"
            >
              &lt;
            </button>
            <button
              onClick={handleBackAll}
              disabled={!canWork || saving}
              className={arrowBtn}
              title="Remove all (saved immediately)"
            >
              &lt;&lt;
            </button>
          </div>

          <RightsList
            title="Assigned rights"
            items={assigned}
            selected={rightSel}
            onToggle={toggle(setRightSel)}
          />

          <div className="flex flex-col gap-3">
            <button
              onClick={handleSubmit}
              disabled={!canWork || submitted || saving}
              className="w-28 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Submit"}
            </button>
            <button
              onClick={handleNewEntry}
              className="w-28 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
            >
              New Entry
            </button>
          </div>
        </div>
      </fieldset>
    </div>
  );
}