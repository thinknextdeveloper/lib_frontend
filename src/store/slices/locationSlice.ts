import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface LocationRow {
  Location: string | null;
  Title: string | null;
  Author: string | null;
  Edition: string | null;
}

export const fetchLocations = createAsyncThunk(
  "location/fetch",
  async (college: string, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/settings/location", { college });
      const data = res?.data ?? res;
      if (!data || !Array.isArray(data.rows)) {
        return rejectWithValue(data?.message || res?.error || "Request failed");
      }
      return data.rows as LocationRow[];
    } catch (e: any) {
      return rejectWithValue(e?.response?.data?.message || e?.message || "Something went wrong");
    }
  }
);

interface State {
  loading: boolean;
  rows: LocationRow[];
  loaded: boolean; // true once a Display has completed
  error: string | null;
}

const initialState: State = { loading: false, rows: [], loaded: false, error: null };

const slice = createSlice({
  name: "locationReport",
  initialState,
  reducers: {
    clearLocations(s) {
      s.rows = [];
      s.loaded = false;
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchLocations.pending, (s) => {
      s.loading = true;
      s.error = null;
    });
    b.addCase(fetchLocations.fulfilled, (s, a) => {
      s.loading = false;
      s.rows = a.payload;
      s.loaded = true;
    });
    b.addCase(fetchLocations.rejected, (s, a) => {
      s.loading = false;
      s.rows = [];
      s.loaded = false;
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { clearLocations } = slice.actions;
export default slice.reducer;