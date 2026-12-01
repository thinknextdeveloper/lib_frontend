import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface ReceiveRow {
  serialNo: number;
  title: string;
  copiesToReceive: number;
  received: number;
}

export interface ReceiveList {
  mode: "save" | "update";
  rows: ReceiveRow[];
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

const unwrap = (res: any) => {
  const body = res?.data ?? res;
  return body?.data ?? body;
};

export const fetchReceiveInit = createAsyncThunk(
  "receiveNewspaper/init",
  async (_: void, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/receive-newspaper/init"));
      return { colleges: (d?.colleges ?? []) as string[] };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchReceiveList = createAsyncThunk(
  "receiveNewspaper/list",
  async (p: { college: string; date: string }, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/receive-newspaper/list", p));
      return {
        mode: d?.mode === "update" ? "update" : "save",
        rows: (d?.rows ?? []) as ReceiveRow[],
      } as ReceiveList;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const saveReceive = createAsyncThunk(
  "receiveNewspaper/save",
  async (
    p: { college: string; date: string; rows: { serialNo: number; received: string }[] },
    { rejectWithValue }
  ) => {
    try {
      const res: any = await reduxApiClient.post("/receive-newspaper/save", p);
      const body = res?.data ?? res;
      return { message: (body?.message as string) || "Record added successfully" };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  colleges: string[];
  loading: boolean;
  saving: boolean;
}

const initialState: State = { colleges: [], loading: false, saving: false };

const slice = createSlice({
  name: "receiveNewspaper",
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchReceiveInit.fulfilled, (s, a) => {
      s.colleges = a.payload.colleges;
    });

    b.addCase(fetchReceiveList.pending, (s) => {
      s.loading = true;
    });
    b.addCase(fetchReceiveList.fulfilled, (s) => {
      s.loading = false;
    });
    b.addCase(fetchReceiveList.rejected, (s) => {
      s.loading = false;
    });

    b.addCase(saveReceive.pending, (s) => {
      s.saving = true;
    });
    b.addCase(saveReceive.fulfilled, (s) => {
      s.saving = false;
    });
    b.addCase(saveReceive.rejected, (s) => {
      s.saving = false;
    });
  },
});

export default slice.reducer;