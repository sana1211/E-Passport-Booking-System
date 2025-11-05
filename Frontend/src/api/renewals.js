import { get, post } from "./client";
export const createRenewal = (payload) => post("/api/renewals", payload);
export const listRenewals  = () => get("/api/renewals");
