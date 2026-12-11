import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface GateEntry {
  dateEntry: string;
  time: string;
  idNo: string;
  personName: string;
  accessionNo: string;
  purpose: string;
  gateEntry: string;
}

export interface GateBook {
  college: string;
  accessionNo: string;
  title: string;
  author: string;
  category: string;
  location: string;
}

export interface GateIssue {
  idNo: string;
  name: string;
  course: string;
  issueDate: string;
  lastReturnDate: string;
}

export interface ScanResult {
  found: boolean;
  issued?: boolean;
  saved?: boolean;
  book?: GateBook;
  issue?: GateIssue;
  photo?: string | null;
  entries?: GateEntry[];
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

const unwrap = (res: any) => {
  const body = res?.data ?? res;
  return body?.data ?? body;
};

export const scanAccession = createAsyncThunk(
  "libGateAdmin/scan",
  async (accessionNo: string, { rejectWithValue }) => {
    try {
      return unwrap(await reduxApiClient.post("/lib-gate-admin/scan", { accessionNo })) as ScanResult;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const searchGateEntries = createAsyncThunk(
  "libGateAdmin/search",
  async (
    p: { from: string; to: string; idNo: string; accessionNo: string },
    { rejectWithValue }
  ) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/lib-gate-admin/search", p));
      return (Array.isArray(d) ? d : []) as GateEntry[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  scanning: boolean;
  searching: boolean;
}

const initialState: State = { scanning: false, searching: false };

const slice = createSlice({
  name: "libGateAdmin",
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(scanAccession.pending, (s) => {
      s.scanning = true;
    });
    b.addCase(scanAccession.fulfilled, (s) => {
      s.scanning = false;
    });
    b.addCase(scanAccession.rejected, (s) => {
      s.scanning = false;
    });

    b.addCase(searchGateEntries.pending, (s) => {
      s.searching = true;
    });
    b.addCase(searchGateEntries.fulfilled, (s) => {
      s.searching = false;
    });
    b.addCase(searchGateEntries.rejected, (s) => {
      s.searching = false;
    });
  },
});

export default slice.reducer;