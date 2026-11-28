import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  headers: { "Content-Type": "application/json" },
  timeout: 12000,
});

// --- Request interceptor: attach JWT from localStorage synchronously ---
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("bt_token");
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Response interceptor: surface error messages cleanly ---
apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err?.response?.data?.message || err?.message || "An unexpected error occurred.";
    return Promise.reject(new Error(message));
  }
);

// --- Named helpers ---
export const fetchHealthStatus = () =>
  apiClient.get("/health").then(({ data }) => data);

export const getDestinations = (params) =>
  apiClient.get("/destinations", { params }).then(({ data }) => data);

export const getDestinationBySlug = (slug) =>
  apiClient.get(`/destinations/${slug}`).then(({ data }) => data);

export const getHotels = (params) =>
  apiClient.get("/hotels", { params }).then(({ data }) => data);

export const getHotelById = (id) =>
  apiClient.get(`/hotels/${id}`).then(({ data }) => data);

export const getTransport = (params) =>
  apiClient.get("/transport", { params }).then(({ data }) => data);

export const getDeals = () =>
  apiClient.get("/deals").then(({ data }) => data);

export const getDealBySlug = (slug) =>
  apiClient.get(`/deals/${slug}`).then(({ data }) => data);

export const getStories = () =>
  apiClient.get("/stories").then(({ data }) => data);

export const submitStory = (payload) =>
  apiClient.post("/stories", payload).then(({ data }) => data);

export const createBooking = (payload) =>
  apiClient.post("/bookings", payload).then(({ data }) => data);

export const getMyBookings = () =>
  apiClient.get("/bookings/my").then(({ data }) => data);

export const cancelBooking = (id) =>
  apiClient.patch(`/bookings/${id}/cancel`).then(({ data }) => data);

export const submitContact = (payload) =>
  apiClient.post("/contact", payload).then(({ data }) => data);

export default apiClient;
