"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../../store/index";
import {
  fetchLibSettingColleges,
  fetchLibSetting,
  saveLibSetting,
  clearMessages,
} from "@/store/slices/librarySettingsSlice";

type PersonType = "Student" | "Staff" | "";
type Choice = boolean | null; // true = Prompt, false = Never, null = not chosen

const inputCls =
  "w-full rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500 disabled:opacity-50";

function RadioGroup({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { label: string; value: boolean | string }[];
  value: boolean | string | null;
  onChange: (v: any) => void;
}) {
  return (
    <fieldset className="rounded border border-slate-700 px-4 pb-3 pt-1">
      <legend className="px-2 text-sm text-slate-300">{legend}</legend>
      <div className="flex justify-around">
        {options.map((o) => (
          <label key={o.label} className="flex items-center gap-2 text-sm text-slate-200">
            <input
              type="radio"
              checked={value === o.value}
              onChange={() => onChange(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function LibrarySettingsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { colleges, loading, saving, message, error } = useSelector(
    (s: RootState) => s.libSettings
  );

  const [college, setCollege] = useState("");
  const [personType, setPersonType] = useState<PersonType>("");
  const [fine, setFine] = useState("");
  const [issueLimit, setIssueLimit] = useState("");
  const [refPrompt, setRefPrompt] = useState<Choice>(null);
  const [issuePrompt, setIssuePrompt] = useState<Choice>(null);
  const [localErr, setLocalErr] = useState("");

  useEffect(() => {
    dispatch(fetchLibSettingColleges());
  }, [dispatch]);

  const clearAll = () => {
    setFine("");
    setIssueLimit("");
    setRefPrompt(null);
    setIssuePrompt(null);
  };

  // legacy ShowDetail(): load saved values, or clear when none exist
  const loadDetail = async (c: string, t: "Student" | "Staff") => {
    const r = await dispatch(fetchLibSetting({ college: c, personType: t }));
    if (!fetchLibSetting.fulfilled.match(r)) return;
    const d = r.payload;
    if (d.exists) {
      setFine(d.fine ?? "");
      setIssueLimit(d.issueLimit ?? "");
      setIssuePrompt(d.issuePrompt ?? null);
      setRefPrompt(d.referencePrompt ?? null);
    } else {
      clearAll();
    }
  };

  const onCollegeChange = (value: string) => {
    setCollege(value);
    setLocalErr("");
    dispatch(clearMessages());
    if (!value) {
      clearAll();
      return;
    }
    // keep the form in sync when a person type is already chosen
    if (personType) loadDetail(value, personType);
    else clearAll();
  };

  const onPersonTypeChange = (t: "Student" | "Staff") => {
    setLocalErr("");
    dispatch(clearMessages());
    if (!college) {
      setLocalErr("Select College Name.");
      return;
    }
    setPersonType(t);
    loadDetail(college, t);
  };

  const handleSave = async () => {
    setLocalErr("");
    dispatch(clearMessages());

    if (!college) return setLocalErr("Select College Name.");
    if (!fine) return setLocalErr("Enter Fine.");
    if (!issueLimit) return setLocalErr("Enter Issue Books Limit to Student/Staff.");
    if (refPrompt === null) return setLocalErr("Choose one option from Reference Book Message");
    if (issuePrompt === null) {
      return setLocalErr("Choose one option from Book Issue Limit Crosse Message");
    }
    if (!personType) return setLocalErr("Select Person Type");

    await dispatch(
      saveLibSetting({
        college,
        personType,
        fine,
        issueLimit,
        referencePrompt: refPrompt,
        issuePrompt,
      })
    );
  };

  const shownError = localErr || error;

  return (
    <div className="p-6">
      <fieldset className="max-w-2xl rounded-lg border border-slate-700 bg-slate-900/60 p-6">
        <legend className="px-2 text-sm font-medium text-slate-300">Library Settings</legend>

        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <label className="w-40 text-sm text-slate-300">College Name</label>
            <select
              value={college}
              onChange={(e) => onCollegeChange(e.target.value)}
              className={inputCls}
            >
              <option value="">Select</option>
              {colleges.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <RadioGroup
            legend="Person Type"
            options={[
              { label: "Student", value: "Student" },
              { label: "Staff", value: "Staff" },
            ]}
            value={personType}
            onChange={onPersonTypeChange}
          />

          <div className="flex items-center gap-4">
            <label className="w-40 text-sm text-slate-300">Fine (per day Rs.)</label>
            <input
              value={fine}
              onChange={(e) => setFine(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              disabled={loading}
              className={inputCls}
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="w-40 text-sm text-slate-300">Book Issue Limit</label>
            <input
              value={issueLimit}
              onChange={(e) => setIssueLimit(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              disabled={loading}
              className={inputCls}
            />
          </div>

          <RadioGroup
            legend="Reference Book Message"
            options={[
              { label: "Prompt", value: true },
              { label: "Never", value: false },
            ]}
            value={refPrompt}
            onChange={setRefPrompt}
          />

          <RadioGroup
            legend="Book Issue Limit Crosse Message"
            options={[
              { label: "Prompt", value: true },
              { label: "Never", value: false },
            ]}
            value={issuePrompt}
            onChange={setIssuePrompt}
          />
        </div>

        {shownError && <p className="mt-4 text-sm text-red-400">{shownError}</p>}
        {message && !shownError && <p className="mt-4 text-sm text-green-400">{message}</p>}

        <div className="mt-6 flex justify-center gap-4">
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="w-28 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            onClick={() => router.back()}
            className="w-28 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
          >
            Close
          </button>
        </div>
      </fieldset>
    </div>
  );
}