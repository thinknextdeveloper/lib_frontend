import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import menuReducer from "./slices/menuSlice" 
import renewReducer from "./slices/renewSlice"
import issueReducer from "./slices/issueSlice"
import stockReducer from "./slices/stockSlice";
import studentIssueReducer from "./slices/studentIssueSlice";
import gateReducer from "./slices/gateSlice";
import locationReducer from "./slices/locationSlice";
import latestArrivalReducer from "./slices/latestArrivalSlice";
import locationPrintReducer from "./slices/locationPrintSlice";
import finereducer from "./slices/fineSlice";
import userMgmtreducer from "./slices/userManagementSlice"
import issueLimitreducer from "./slices/issueLimitSlice";
import assignRightsreducer from "./slices/assignRightsSlice" ;
import changePasswordreducer from "./slices/changePasswordSlice";
import libSettingsreducer from "./slices/librarySettingsSlice";
import rememberPasswordreducer from "./slices/rememberPasswordSlice";
import stockCdreducer from "./slices/stockCdSlice";
import stockNewspaperreducer from "./slices/stockNewspaperSlice";
import receiveNewspaperreducer from "./slices/receiveNewspaperSlice";
import libGateAdminrecuder from "./slices/libGateAdminSlice";
import sendSmsreducer from "./slices/sendSmsSlice";
import bookReminderrecuder from "./slices/bookReminderSlice";
import webcamreducer from "./slices/webcamSlice";
import staffSmsreducer from "./slices/staffSmsSlice";
export const store = configureStore({
  reducer: {
    auth: authReducer,
    menu: menuReducer, 
    renew: renewReducer,
    issue: issueReducer,
    stock: stockReducer,
    studentIssue: studentIssueReducer ,
    gate: gateReducer,
    locationReport: locationReducer, 
    latestArrival: latestArrivalReducer,
locationPrint: locationPrintReducer,
fine:finereducer,
userMgmt:userMgmtreducer,
issueLimit:issueLimitreducer,
assignRights:assignRightsreducer,
    changePassword:changePasswordreducer,
    libSettings:libSettingsreducer,
    rememberPassword:rememberPasswordreducer,
    stockCd:stockCdreducer,
    stockNewspaper:stockNewspaperreducer,
    receiveNewspaper:receiveNewspaperreducer,
    libGateAdmin:libGateAdminrecuder,
sendSms:sendSmsreducer,
bookReminder:bookReminderrecuder,
webcam:webcamreducer,
staffSms:staffSmsreducer,
// reducer: { ..., }

  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;