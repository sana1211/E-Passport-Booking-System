import { get, post } from "./client";
export const createApplication = (payload) => post("/api/applications", payload);
export const listApplications  = () => get("/api/applications");
export const getApplication    = (id) => get(`/api/applications/${id}`);
