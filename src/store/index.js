import { configureStore } from "@reduxjs/toolkit";
import { configureClient } from "../api/client";
import authReducer, { sessionExpired } from "./authSlice";
import dbReducer from "./dbSlice";

const store = configureStore({
  reducer: {
    auth: authReducer,
    db: dbReducer,
  },
});

configureClient({
  tokenGetter: () => store.getState().auth.token,
  unauthorizedHandler: () => {
    if (store.getState().auth.token) store.dispatch(sessionExpired());
  },
});

export default store;
