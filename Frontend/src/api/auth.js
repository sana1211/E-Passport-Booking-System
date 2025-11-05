import { post } from "./client";

export const register = (payload) => post("/api/auth/register", payload, { auth: false });
export const login    = (payload) => post("/api/auth/login", payload, { auth: false })
  .then(res => {
    localStorage.setItem("token", res.token);
    localStorage.setItem("user", JSON.stringify(res.user));
    return res;
  });
export const logout   = () => { localStorage.removeItem("token"); localStorage.removeItem("user"); };
