import type { DataEstimate } from "./types.js";
export function estimateData(durationMinutes: number, bitrateKbps: number, reservePercent = 10): DataEstimate {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0 || durationMinutes > 100000)
    throw new RangeError("Duration must be greater than 0 and at most 100000 minutes.");
  if (!Number.isFinite(bitrateKbps) || bitrateKbps <= 0 || bitrateKbps > 1000000)
    throw new RangeError("Bitrate must be greater than 0 and at most 1000000 kbps.");
  if (!Number.isFinite(reservePercent) || reservePercent < 0 || reservePercent > 100)
    throw new RangeError("Reserve must be between 0 and 100 percent.");
  const durationSeconds = durationMinutes * 60;
  const baseMB = durationSeconds * bitrateKbps / 8 / 1000;
  const estimatedMB = baseMB * (1 + reservePercent / 100);
  return { baseMB, estimatedMB, estimatedGB: estimatedMB / 1000, durationSeconds, bitrateKbps, reservePercent };
}
