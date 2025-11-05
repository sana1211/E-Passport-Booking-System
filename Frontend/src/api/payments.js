import { get, post } from "./client";
export const createPayment = (payload) => post("/api/payments", payload);
export const listPayments  = (applicationId) => get(`/api/payments?applicationId=${applicationId||""}`);
