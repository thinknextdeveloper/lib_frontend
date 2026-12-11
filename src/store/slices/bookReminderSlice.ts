import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface ReminderRow {
  idNo: string;
  studentName: string;
  mobileNo: string;
  accessionNo: string;
  title: string;
  author: string;
}

export interface ReminderList {
  returnDate: string;
  rows: ReminderRow[];
}

export interface SendResult {
  message: string;
  total: number;
  sent: number;
  failed: number;
  skipped: number;
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

const unwrap = (res: any) => {
  const body = res?.data ?? res;
  return body?.data ?? body;
};

export const fetchReminderInit = createAsyncThunk(
  "bookReminder/init",
  async (_: void, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/book-reminder/init"));
      return {
        colleges: (d?.colleges ?? []) as string[],
        routes: (d?.routes ?? []) as string[],
      };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchReminderList = createAsyncThunk(
  "bookReminder/list",
  async (college: string, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/book-reminder/list", { college }));
      return {
        returnDate: String(d?.returnDate ?? ""),
        rows: (d?.rows ?? []) as ReminderRow[],
      } as ReminderList;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const sendReminders = createAsyncThunk(
  "bookReminder/send",
  async (p: { college: string; route: string }, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.post("/book-reminder/send", p);
      const body = res?.data ?? res;
      const d = body?.data ?? {};
      return {
        message: (body?.message as string) || "SMS has been sent successfully",
        total: Number(d.total ?? 0),
        sent: Number(d.sent ?? 0),
        failed: Number(d.failed ?? 0),
        skipped: Number(d.skipped ?? 0),
      } as SendResult;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  colleges: string[];
  routes: string[];
  loading: boolean;
  sending: boolean;
}

const initialState: State = { colleges: [], routes: [], loading: false, sending: false };

const slice = createSlice({
  name: "bookReminder",
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchReminderInit.fulfilled, (s, a) => {
      s.colleges = a.payload.colleges;
      s.routes = a.payload.routes;
    });

    b.addCase(fetchReminderList.pending, (s) => {
      s.loading = true;
    });
    b.addCase(fetchReminderList.fulfilled, (s) => {
      s.loading = false;
    });
    b.addCase(fetchReminderList.rejected, (s) => {
      s.loading = false;
    });

    b.addCase(sendReminders.pending, (s) => {
      s.sending = true;
    });
    b.addCase(sendReminders.fulfilled, (s) => {
      s.sending = false;
    });
    b.addCase(sendReminders.rejected, (s) => {
      s.sending = false;
    });
  },
});

export default slice.reducer;