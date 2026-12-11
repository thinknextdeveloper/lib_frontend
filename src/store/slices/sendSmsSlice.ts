import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface SendSmsPayload {
  college: string;
  mobile: string;
  message: string;
  route: string;
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

const unwrap = (res: any) => {
  const body = res?.data ?? res;
  return body?.data ?? body;
};

export const fetchSmsInit = createAsyncThunk(
  "sendSms/init",
  async (_: void, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/send-sms/init"));
      return {
        colleges: (d?.colleges ?? []) as string[],
        routes: (d?.routes ?? []) as string[],
      };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const sendSingleSms = createAsyncThunk(
  "sendSms/send",
  async (p: SendSmsPayload, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.post("/send-sms/send", p);
      const body = res?.data ?? res;
      return { message: (body?.message as string) || "Message has been sent Successfully" };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  colleges: string[];
  routes: string[];
  sending: boolean;
}

const initialState: State = { colleges: [], routes: [], sending: false };

const slice = createSlice({
  name: "sendSms",
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchSmsInit.fulfilled, (s, a) => {
      s.colleges = a.payload.colleges;
      s.routes = a.payload.routes;
    });
    b.addCase(sendSingleSms.pending, (s) => {
      s.sending = true;
    });
    b.addCase(sendSingleSms.fulfilled, (s) => {
      s.sending = false;
    });
    b.addCase(sendSingleSms.rejected, (s) => {
      s.sending = false;
    });
  },
});

export default slice.reducer;