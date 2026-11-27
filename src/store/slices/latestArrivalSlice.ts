import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface ArrivalRow {
  AccessionNo: string | number;
  DateEntry: string;
  Title: string | null;
  Author: string | null;
  Publisher: string | null;
  Edition: string | null;
  Year: string | number | null;
  Price: number | string | null;
}

export interface LatestArrivalReport {
  college: string;
  address1: string;
  address2: string;
  rows: ArrivalRow[];
  total: number;
}

type Args =
  | { college: string; mode: "month"; month: number }
  | { college: string; mode: "dates"; from: string; to: string };

export const fetchLatestArrivals = createAsyncThunk(
  "latestArrival/fetch",
  async (p: Args, { rejectWithValue }) => {
    try {
      // pass only the keys the chosen mode needs
      const query: Record<string, string | number> = { college: p.college, mode: p.mode };
      if (p.mode === "month") query.month = p.month;
      else {
        query.from = p.from;
        query.to = p.to;
      }

      const res: any = await reduxApiClient.get("/reports/latest-arrivals", query);
      const data = res?.data ?? res;
      if (!data || !Array.isArray(data.rows)) {
        return rejectWithValue(data?.message || res?.error || "Request failed");
      }
      return data as LatestArrivalReport;
    } catch (e: any) {
      return rejectWithValue(e?.response?.data?.message || e?.message || "Something went wrong");
    }
  }
);

interface State {
  loading: boolean;
  report: LatestArrivalReport | null;
  error: string | null;
}

const initialState: State = { loading: false, report: null, error: null };

const slice = createSlice({
  name: "latestArrival",
  initialState,
  reducers: {
    clearReport(s) {
      s.report = null;
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchLatestArrivals.pending, (s) => {
      s.loading = true;
      s.error = null;
      s.report = null;
    });
    b.addCase(fetchLatestArrivals.fulfilled, (s, a) => {
      s.loading = false;
      s.report = a.payload;
    });
    b.addCase(fetchLatestArrivals.rejected, (s, a) => {
      s.loading = false;
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { clearReport } = slice.actions;
export default slice.reducer;