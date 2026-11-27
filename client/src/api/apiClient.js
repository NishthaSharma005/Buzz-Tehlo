import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

/**
 * Queries the backend health-check endpoint.
 */
export const fetchHealthStatus = async () => {
  const { data } = await apiClient.get("/health");
  return data;
};

export default apiClient;
