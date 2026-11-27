import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface LocationPrintRow {
  Location: string | null;
  Author: string | null;
  Title: string | null;
  Edition: string | null;
}

export interface LocationPrintReport {
  college: string;
  address1: string;
  address2: string;
  rows: LocationPrintRow[];
}

export const fetchLocationReport = createAsyncThunk(
  "locationPrint/fetch",
  async (college: string, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/reports/location-report", { college });
      const data = res?.data ?? res;
      if (!data || !Array.isArray(data.rows)) {
        return rejectWithValue(data?.message || res?.error || "Request failed");
      }
      return data as LocationPrintReport;
    } catch (e: any) {
      return rejectWithValue(e?.response?.data?.message || e?.message || "Something went wrong");
    }
  }
);

interface State {
  loading: boolean;
  report: LocationPrintReport | null;
  error: string | null;
}

const initialState: State = { loading: false, report: null, error: null };

const slice = createSlice({
  name: "locationPrint",
  initialState,
  reducers: {
    clearReport(s) {
      s.report = null;
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchLocationReport.pending, (s) => {
      s.loading = true;
      s.error = null;
      s.report = null;
    });
    b.addCase(fetchLocationReport.fulfilled, (s, a) => {
      s.loading = false;
      s.report = a.payload;
    });
    b.addCase(fetchLocationReport.rejected, (s, a) => {
      s.loading = false;
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { clearReport } = slice.actions;
export default slice.reducer;