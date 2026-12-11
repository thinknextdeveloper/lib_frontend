"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/index";
import { fetchSmsInit, sendSingleSms } from "@/store/slices/sendSmsSlice";

const inputCls =
  "w-full rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500 disabled:opacity-50";
const labelCls = "w-28 shrink-0 text-sm text-slate-300";

export default function SendSingleSmsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { colleges, routes, sending } = useSelector(
    (s: RootState) => (s as any).sendSms
  ) as { colleges: string[]; routes: string[]; sending: boolean };

  const [college, setCollege] = useState("");
  const [mobile, setMobile] = useState("");
  const [message, setMessage] = useState("");
  const [route, setRoute] = useState("");
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    dispatch(fetchSmsInit());
  }, [dispatch]);

  const handleSend = async () => {
    setMsg(null);
    if (!college) return setMsg({ text: "Select College Name", error: true });
    if (!/^\d{10}$/.test(mobile)) {
      return setMsg({ text: "Enter valid 10 digit Mobile No.", error: true });
    }
    if (!message.trim()) {
      return setMsg({ text: "Please write some messsage to send", error: true });
    }
    if (!route) return setMsg({ text: "Select Route value", error: true });

    const r = await dispatch(sendSingleSms({ college, mobile, message, route }));
    if (sendSingleSms.fulfilled.match(r)) {
      setMsg({ text: r.payload.message, error: false });
    } else {
      setMsg({ text: String(r.payload || "Message could not be Sent Successfully"), error: true });
    }
  };

  return (
    <div className="p-6">
      <fieldset className="max-w-3xl rounded-lg border border-slate-700 bg-slate-900/60 p-6">
        <legend className="px-2 text-sm font-medium text-slate-300">Send Single SMS</legend>

        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <label className={labelCls}>College Name</label>
            <select
              value={college}
              onChange={(e) => {
                setCollege(e.target.value);
                setMsg(null);
              }}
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

          <div className="flex items-center gap-4">
            <label className={labelCls}>To</label>
            <input
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              maxLength={10}
              placeholder="10 digit mobile no."
              className={inputCls}
            />
          </div>

          <div className="flex items-start gap-4">
            <label className={`${labelCls} pt-2`}>Message</label>
            <div className="w-full">
              <textarea
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setMsg(null);
                }}
                rows={3}
                className={inputCls}
              />
              <p className="mt-1 text-xs text-slate-400">Character count : {message.length}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className={labelCls}>Route</label>
            <select
              value={route}
              onChange={(e) => setRoute(e.target.value)}
              disabled={!college}
              className={inputCls}
            >
              <option value="">Select</option>
              {routes.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        {msg && (
          <p className={`mt-4 text-sm ${msg.error ? "text-red-400" : "text-green-400"}`}>{msg.text}</p>
        )}
      </fieldset>

      <div className="mt-6 flex gap-3 pl-6">
        <button
          onClick={handleSend}
          disabled={sending}
          className="w-28 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {sending ? "Sending..." : "Send"}
        </button>
        <button
          onClick={() => router.back()}
          className="w-28 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
        >
          Close
        </button>
      </div>
    </div>
  );
}