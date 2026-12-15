import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface SmsRow {
  idNo: string;
  name: string;
  mobileNo: string;
  designation: string;
  address: string;
  operation: string; // "" = not sent yet, "True" = sent, "False" = failed
  delivered: string; // message id, or the gateway response on failure
  dateTime: string | null;
}

interface SendResult {
  idNo: string;
  sent: boolean;
  detail: string;
  dateTime: string;
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

const unwrap = (res: any) => {
  const body = res?.data ?? res;
  return body?.data ?? body;
};

export const fetchSmsInit = createAsyncThunk(
  "staffSms/init",
  async (_: void, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/staff-sms/init"));
      return {
        colleges: (d?.colleges ?? []) as string[],
        names: (d?.names ?? []) as string[],
        defaultRoute: String(d?.defaultRoute ?? ""),
      };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchSmsStaff = createAsyncThunk(
  "staffSms/staff",
  async (college: string, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/staff-sms/staff", { college }));
      return (Array.isArray(d) ? d : []) as SmsRow[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const openSavedState = createAsyncThunk(
  "staffSms/open",
  async (name: string, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/staff-sms/saved", { name }));
      return { message: String(d?.message ?? ""), rows: (d?.rows ?? []) as SmsRow[] };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const saveSavedState = createAsyncThunk(
  "staffSms/save",
  async (
    p: { name: string; message: string; rows: SmsRow[]; overwrite?: boolean },
    { rejectWithValue }
  ) => {
    try {
      const res: any = await reduxApiClient.post("/staff-sms/saved", p);
      const body = res?.data ?? res;
      return {
        message: (body?.message as string) || "Saved Successfully",
        names: ((body?.data ?? body)?.names ?? []) as string[],
      };
    } catch (e: any) {
      const d = e?.response?.data;
      return rejectWithValue({
        message: d?.message || e?.message || "Something went wrong",
        exists: d?.code === "EXISTS",
      });
    }
  }
);

export const deleteSavedState = createAsyncThunk(
  "staffSms/delete",
  async (name: string, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.post("/staff-sms/saved/delete", { name });
      const body = res?.data ?? res;
      return {
        message: (body?.message as string) || "Removed Successfully",
        names: ((body?.data ?? body)?.names ?? []) as string[],
      };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const sendBatch = createAsyncThunk(
  "staffSms/send",
  async (
    p: { college: string; message: string; route: string; idNos: string[] },
    { rejectWithValue }
  ) => {
    try {
      const d: any = unwrap(await reduxApiClient.post("/staff-sms/send", p));
      return (Array.isArray(d) ? d : []) as SendResult[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  colleges: string[];
  names: string[];
  defaultRoute: string;
  rows: SmsRow[];
  loading: boolean;
  saving: boolean;
  message: string | null;
  error: string | null;
}

const initialState: State = {
  colleges: [],
  names: [],
  defaultRoute: "",
  rows: [],
  loading: false,
  saving: false,
  message: null,
  error: null,
};

const slice = createSlice({
  name: "staffSms",
  initialState,
  reducers: {
    clearRows(s) {
      s.rows = [];
    },
    clearMessages(s) {
      s.message = null;
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchSmsInit.fulfilled, (s, a) => {
      s.colleges = a.payload.colleges;
      s.names = a.payload.names;
      s.defaultRoute = a.payload.defaultRoute;
    });
    b.addCase(fetchSmsInit.rejected, (s, a) => {
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(fetchSmsStaff.pending, (s) => {
      s.loading = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(fetchSmsStaff.fulfilled, (s, a) => {
      s.loading = false;
      s.rows = a.payload;
    });
    b.addCase(fetchSmsStaff.rejected, (s, a) => {
      s.loading = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(openSavedState.pending, (s) => {
      s.loading = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(openSavedState.fulfilled, (s, a) => {
      s.loading = false;
      s.rows = a.payload.rows;
    });
    b.addCase(openSavedState.rejected, (s, a) => {
      s.loading = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(saveSavedState.pending, (s) => {
      s.saving = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(saveSavedState.fulfilled, (s, a) => {
      s.saving = false;
      s.message = a.payload.message;
      s.names = a.payload.names;
    });
    b.addCase(saveSavedState.rejected, (s, a) => {
      s.saving = false;
      const p = a.payload as { message: string; exists: boolean } | undefined;
      s.error = p?.message || "Request failed";
    });

    b.addCase(deleteSavedState.fulfilled, (s, a) => {
      s.message = a.payload.message;
      s.names = a.payload.names;
      s.rows = []; // legacy clears the grid after a delete
    });
    b.addCase(deleteSavedState.rejected, (s, a) => {
      s.error = (a.payload as string) || "Request failed";
    });

    // fill Sent / Message ID / Date Time as each batch comes back
    b.addCase(sendBatch.fulfilled, (s, a) => {
      const byId = new Map(a.payload.map((r) => [r.idNo, r]));
      s.rows = s.rows.map((row) => {
        const r = byId.get(row.idNo);
        if (!r) return row;
        return {
          ...row,
          operation: r.sent ? "True" : "False",
          delivered: r.detail,
          dateTime: r.dateTime,
        };
      });
    });
  },
});

export const { clearRows, clearMessages } = slice.actions;
export default slice.reducer;