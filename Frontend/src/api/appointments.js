import { get, post } from "./client";
export const bookAppointment = (payload) => post("/api/appointments", payload);
export const listAppointments = (userId) => get(`/api/appointments?userId=${userId||""}`);
