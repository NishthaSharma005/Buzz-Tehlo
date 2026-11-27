/**
 * Health check controller for verifying API availability.
 */
export const getHealthStatus = (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "buzzTehlo-server",
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
