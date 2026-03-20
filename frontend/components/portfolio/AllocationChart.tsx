"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { PortfolioItem } from "@/types";
import { TOKENS } from "@/config/tokens";

interface AllocationChartProps {
  data: PortfolioItem[];
  targetAllocations?: Record<string, number>;
  hasTargets?: boolean;
}

interface ChartItem {
  name: string;
  allocation: number;
  target: number;
  color: string;
  usdValue: number;
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ChartItem; dataKey: string; value: number }>;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="glass-card rounded-xl px-4 py-3 shadow-2xl">
      <p className="font-display text-sm font-bold text-white">{item.name}</p>
      <p className="font-mono mt-1 text-sm text-gray-300">
        Current: {item.allocation}%
      </p>
      {item.target > 0 && (
        <p className="font-mono text-sm text-gray-400">
          Target: {item.target}%
        </p>
      )}
      <p className="font-mono mt-1 text-xs text-gray-500">
        $
        {item.usdValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}
      </p>
    </div>
  );
}

export default function AllocationChart({
  data,
  targetAllocations = {},
  hasTargets = false,
}: AllocationChartProps) {
  const chartData: ChartItem[] = data.map((item) => ({
    name: item.symbol,
    allocation: item.allocation,
    target: targetAllocations[item.symbol] ?? 0,
    color: TOKENS[item.symbol]?.color ?? "#888888",
    usdValue: item.usdValue,
  }));

  return (
    <ResponsiveContainer width="100%" height={hasTargets ? 320 : 280}>
      <BarChart
        data={chartData}
        layout="vertical"
        margin={{ left: 8, right: 8, top: 4, bottom: 4 }}
        barCategoryGap="24%"
      >
        <XAxis
          type="number"
          domain={[0, 100]}
          tick={{
            fill: "#6b7280",
            fontSize: 11,
            fontFamily: "var(--font-mono)",
          }}
          tickFormatter={(value: number) => `${value}%`}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          tick={{
            fill: "#d1d5db",
            fontSize: 13,
            fontWeight: 600,
            fontFamily: "var(--font-mono)",
          }}
          axisLine={false}
          tickLine={false}
          width={52}
        />
        <Tooltip
          content={<CustomTooltip />}
          cursor={{ fill: "rgba(255,255,255,0.03)", radius: 8 }}
        />
        {hasTargets && (
          <Legend
            verticalAlign="top"
            height={28}
            formatter={(value: string) => (
              <span className="text-xs text-gray-400">{value}</span>
            )}
          />
        )}
        <Bar
          dataKey="allocation"
          name="Current"
          radius={[0, 10, 10, 0]}
          animationDuration={1000}
          animationBegin={100}
          barSize={hasTargets ? 16 : 24}
        >
          {chartData.map((entry, index) => (
            <Cell
              key={index}
              fill={entry.color}
              style={{ filter: `drop-shadow(0 0 8px ${entry.color}40)` }}
            />
          ))}
        </Bar>
        {hasTargets && (
          <Bar
            dataKey="target"
            name="Target"
            radius={[0, 10, 10, 0]}
            animationDuration={1000}
            animationBegin={200}
            barSize={16}
          >
            {chartData.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.color}
                fillOpacity={0.3}
                stroke={entry.color}
                strokeWidth={1}
                strokeDasharray="4 2"
              />
            ))}
          </Bar>
        )}
      </BarChart>
    </ResponsiveContainer>
  );
}
