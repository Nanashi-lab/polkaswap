"use client";

interface DriftBadgeProps {
  drift: number;
  hasTargets: boolean;
}

/**
 * Inline badge showing portfolio drift direction and magnitude.
 * - Overweight (>5%): red/orange badge
 * - Underweight (<-5%): blue badge
 * - On target (within +/-5%): green badge
 * Only renders when user has allocation targets set.
 */
export default function DriftBadge({ drift, hasTargets }: DriftBadgeProps) {
  if (!hasTargets) return null;

  const absDrift = Math.abs(drift);

  if (drift > 5) {
    return (
      <span className="inline-flex items-center rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-semibold text-red-400">
        Overweight +{Math.round(absDrift)}%
      </span>
    );
  }

  if (drift < -5) {
    return (
      <span className="inline-flex items-center rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-400">
        Underweight -{Math.round(absDrift)}%
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
      On target
    </span>
  );
}
