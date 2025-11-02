import axios from "axios";

const client = axios.create({
  baseURL: "/api",
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    console.error("API error:", err.response?.data || err.message);
    return Promise.reject(err);
  }
);

export default client;
