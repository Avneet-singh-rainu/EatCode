import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { API_BASE } from "../utils/apiBase";

// Keep authentication across browser restarts. Migrate existing tab-scoped
// sessions once so users already signed in do not get logged out on upgrade.
function readStoredAuth(key) {
  try {
    const persistent = localStorage.getItem(key);
    if (persistent) return persistent;
    const session = sessionStorage.getItem(key);
    if (session) {
      localStorage.setItem(key, session);
      return session;
    }
    return null;
  } catch {
    try { return sessionStorage.getItem(key); } catch { return null; }
  }
}

function restoreSessionStorage() {
  const token = readStoredAuth("token");
  const user = readStoredAuth("user");
  try {
    if (token) sessionStorage.setItem("token", token);
    if (user) sessionStorage.setItem("user", user);
  } catch {
    // Persistent storage remains the source of truth when available.
  }
}

restoreSessionStorage();

function readUser() {
  try {
    const raw = readStoredAuth("user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    // normalize: old code sometimes stored [user], new stores user object
    if (Array.isArray(parsed)) return parsed[0] || null;
    return parsed;
  } catch {
    return null;
  }
}

export const signupUser = createAsyncThunk(
  "user/signup",
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const resp = await axios.post(`${API_BASE}/user/signup`, {
        name: email,
        password,
      });
      return resp.data; // { token, user }
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to sign up"
      );
    }
  }
);

export const loginUser = createAsyncThunk(
  "user/login",
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const resp = await axios.post(`${API_BASE}/user/login`, {
        name: email,
        password,
      });
      return resp.data; // { token, user }
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Invalid email or password"
      );
    }
  }
);

// Legacy: fetch by email without password (kept for old sessions, deprecated)
export const fetchUser = createAsyncThunk(
  "fetchUser",
  async ({ email }, { rejectWithValue }) => {
    try {
      const resp = await axios.get(`${API_BASE}/user/${email}`);
      const data = resp.data;
      const user = Array.isArray(data) ? data[0] : data;
      return { user, token: readStoredAuth("token") };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch user"
      );
    }
  }
);

const initialState = {
  isLoading: false,
  data: readUser(),
  token: readStoredAuth("token"),
  isError: false,
  errorMessage: null,
  isLoggedIn: !!readStoredAuth("token") && !!readUser(),
};

function setSession(token, user) {
  const serializedUser = user ? JSON.stringify(user) : null;
  try {
    if (token) localStorage.setItem("token", token);
    if (serializedUser) localStorage.setItem("user", serializedUser);
    localStorage.setItem("isLoggedIn", "true");
  } catch {
    // Fall back to the current tab if browser storage is restricted.
  }
  try {
    if (token) sessionStorage.setItem("token", token);
    if (serializedUser) sessionStorage.setItem("user", serializedUser);
    sessionStorage.setItem("isLoggedIn", "true");
  } catch {
    // The Redux session remains active for this tab.
  }
}

const userSlice = createSlice({
  name: "userSlice",
  initialState,
  reducers: {
    updateBookmarks: (state, action) => {
      if (state.data) {
        state.data.bookmarks = action.payload;
      }
    },
    logOut: (state) => {
      state.data = null;
      state.token = null;
      state.isLoggedIn = false;
      state.isError = false;
      state.errorMessage = null;
      try {
        for (const key of ["user", "token", "isLoggedIn"]) localStorage.removeItem(key);
      } catch {
        // Continue clearing the tab-scoped copy if persistent storage is blocked.
      }
      try {
        for (const key of ["user", "token", "isLoggedIn"]) sessionStorage.removeItem(key);
      } catch {
        // Redux state is still cleared for this tab.
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(signupUser.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.errorMessage = null;
      })
      .addCase(signupUser.fulfilled, (state) => {
        state.isLoading = false;
        // signup does not auto-login; user must login
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.errorMessage = action.payload;
      })
      .addCase(loginUser.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.errorMessage = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.data = action.payload.user;
        state.token = action.payload.token;
        state.isError = false;
        state.errorMessage = null;
        state.isLoggedIn = true;
        setSession(action.payload.token, action.payload.user);
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.errorMessage = action.payload || "Something went wrong";
      })
      .addCase(fetchUser.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.errorMessage = null;
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.isLoading = false;
        state.data = action.payload.user;
        state.isError = false;
        state.errorMessage = null;
        if (action.payload.user) {
          state.isLoggedIn = !!state.token;
          setSession(state.token, action.payload.user);
        }
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.errorMessage = action.payload || "Something went wrong";
      });
  },
});

export const { updateBookmarks, logOut } = userSlice.actions;
export const userReducer = userSlice.reducer;
