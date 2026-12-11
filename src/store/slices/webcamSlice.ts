import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface Person {
  kind: "staff" | "student";
  idNo: string;
  collegeName: string;
  name: string;
  fatherName: string;
  course?: string;
  batch?: string;
  semester?: string;
  designation?: string;
  department?: string;
  hasPhoto: boolean;
  photo: string | null;
}

export interface IdCard {
  collegeName: string;
  address: string;
  studentName: string;
  idNo: string;
  course: string;
  batch: string;
  mobile: string;
  fatherName: string;
  permanentAddress: string;
  photo: string | null;
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

const unwrap = (res: any) => {
  const body = res?.data ?? res;
  return body?.data ?? body;
};

export const lookupPerson = createAsyncThunk(
  "webcam/lookup",
  async (idNo: string, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get(`/webcam/lookup/${idNo}`));
      if (!d?.idNo) return rejectWithValue("ID No does not exists");
      return d as Person;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const savePhoto = createAsyncThunk(
  "webcam/savePhoto",
  async (p: { idNo: string; image: string }, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.post("/webcam/photo", p);
      const body = res?.data ?? res;
      return { message: (body?.message as string) || "Saved Successfully", image: p.image };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchCard = createAsyncThunk(
  "webcam/card",
  async (idNo: string, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get(`/webcam/card/${idNo}`));
      if (!d?.idNo) return rejectWithValue("No Record Found");
      return d as IdCard;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  person: Person | null;
  card: IdCard | null;
  loading: boolean;
  saving: boolean;
  message: string | null;
  error: string | null;
}

const initialState: State = {
  person: null,
  card: null,
  loading: false,
  saving: false,
  message: null,
  error: null,
};

const slice = createSlice({
  name: "webcam",
  initialState,
  reducers: {
    resetWebcam(s) {
      Object.assign(s, initialState);
    },
    clearMessages(s) {
      s.message = null;
      s.error = null;
    },
    clearCard(s) {
      s.card = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(lookupPerson.pending, (s) => {
      s.loading = true;
      s.person = null;
      s.message = null;
      s.error = null;
    });
    b.addCase(lookupPerson.fulfilled, (s, a) => {
      s.loading = false;
      s.person = a.payload;
    });
    b.addCase(lookupPerson.rejected, (s, a) => {
      s.loading = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(savePhoto.pending, (s) => {
      s.saving = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(savePhoto.fulfilled, (s, a) => {
      s.saving = false;
      s.message = a.payload.message;
      if (s.person) {
        s.person.hasPhoto = true;
        s.person.photo = a.payload.image;
      }
    });
    b.addCase(savePhoto.rejected, (s, a) => {
      s.saving = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(fetchCard.pending, (s) => {
      s.card = null;
      s.error = null;
    });
    b.addCase(fetchCard.fulfilled, (s, a) => {
      s.card = a.payload;
    });
    b.addCase(fetchCard.rejected, (s, a) => {
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { resetWebcam, clearMessages, clearCard } = slice.actions;
export default slice.reducer;