import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Chip,
  LinearProgress,
  Skeleton,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip as MuiTooltip,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import {
  AutoAwesome as SuggestIcon,
  Groups as GroupsIcon,
  StackedBarChart as TrendIcon,
  Schedule as ClockIcon,
  Inventory2 as ProductIcon,
  EventRepeat as PlanIcon,
  AccountBalanceWallet as WalletIcon,
  ArrowForward as ArrowIcon,
  PriorityHigh as HighIcon,
  ReportProblemOutlined as MediumIcon,
  LightbulbOutlined as TipIcon,
} from "@mui/icons-material";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import dayjs from "dayjs";
import type {
  CustomerSegment,
  InsightPriority,
  InsightsData,
} from "../../types/insights";
import { SectionCard } from "../common/SectionCard";
import { EmptyState } from "../common/EmptyState";
import {
  PAYMENT_METHOD_META,
  formatBDT,
  formatCompactBDT,
} from "../../utils/orderFormat";
import type { PaymentMethodType } from "../../types/order";

const NEW_COLOR = "#5b8def";
const RETURNING_COLOR = "#2e9e5b";

// ── Suggestions ───────────────────────────────────────────

const PRIORITY_META: Record<
  InsightPriority,
  { label: string; color: "error" | "warning" | "info"; icon: React.ReactNode }
> = {
  high: { label: "High", color: "error", icon: <HighIcon /> },
  medium: { label: "Medium", color: "warning", icon: <MediumIcon /> },
  tip: { label: "Tip", color: "info", icon: <TipIcon /> },
};

export const SuggestionsCard: React.FC<{
  data: InsightsData | null;
  loading: boolean;
}> = ({ data, loading }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const list = data?.suggestions ?? [];
  const count = (p: InsightPriority) =>
    list.filter((s) => s.priority === p).length;

  return (
    <SectionCard
      title="Suggestions"
      subtitle="What to do next, based on your sales in this period"
      icon={<SuggestIcon />}
      action={
        data && (
          <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap" }}>
            {(["high", "medium", "tip"] as const).map((p) =>
              count(p) ? (
                <Chip
                  key={p}
                  size="small"
                  color={PRIORITY_META[p].color}
                  variant="outlined"
                  label={`${count(p)} ${PRIORITY_META[p].label.toLowerCase()}${p === "tip" && count(p) > 1 ? "s" : ""}`}
                  sx={{ fontWeight: 700 }}
                />
              ) : null,
            )}
          </Box>
        )
      }
    >
      {loading && !data ? (
        [0, 1, 2].map((i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={84}
            sx={{ mb: 1.5, borderRadius: "6px" }}
          />
        ))
      ) : list.length === 0 ? (
        <EmptyState
          compact
          title="All good"
          description="Nothing needs your attention in this period."
        />
      ) : (
        <Box
          sx={{
            display: "grid",
            gap: 1.5,
            gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
          }}
        >
          {list.map((s) => {
            const meta = PRIORITY_META[s.priority];
            const color = theme.palette[meta.color].main;
            return (
              <Box
                key={s.id}
                sx={{
                  display: "flex",
                  gap: 1.5,
                  p: { xs: 1.5, sm: 2 },
                  borderRadius: "6px",
                  border: 1,
                  borderColor: alpha(color, 0.35),
                  borderLeft: `4px solid ${color}`,
                  bgcolor: alpha(
                    color,
                    theme.palette.mode === "dark" ? 0.08 : 0.04,
                  ),
                }}
              >
                <Box
                  sx={{
                    flexShrink: 0,
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color,
                    bgcolor: alpha(color, 0.15),
                    "& svg": { fontSize: 20 },
                  }}
                >
                  {meta.icon}
                </Box>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      flexWrap: "wrap",
                      mb: 0.5,
                    }}
                  >
                    <Typography sx={{ fontWeight: 700, lineHeight: 1.35 }}>
                      {s.title}
                    </Typography>
                    <Chip
                      size="small"
                      label={meta.label}
                      color={meta.color}
                      sx={{ height: 20, fontSize: "0.72rem", fontWeight: 700 }}
                    />
                  </Box>
                  <Typography variant="body2" sx={{ color: "text.secondary" }}>
                    {s.detail}
                  </Typography>
                  {s.action && (
                    <Button
                      size="small"
                      endIcon={<ArrowIcon />}
                      onClick={() => navigate(s.action!.href)}
                      sx={{ mt: 1, px: 1, ml: -1, fontWeight: 700, color }}
                    >
                      {s.action.label}
                    </Button>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
    </SectionCard>
  );
};

// ── New vs returning trend ────────────────────────────────

export const NewVsReturningChart: React.FC<{
  data: InsightsData | null;
  loading: boolean;
}> = ({ data, loading }) => {
  const theme = useTheme();
  const [metric, setMetric] = useState<"orders" | "revenue">("orders");
  const weekly = data?.trend.granularity === "week";
  const points =
    data?.trend.points.map((p) => ({
      label: weekly
        ? `Wk ${dayjs(p.date).format("DD MMM")}`
        : dayjs(p.date).format("DD MMM"),
      New: metric === "orders" ? p.newOrders : p.newRevenue,
      Returning: metric === "orders" ? p.returningOrders : p.returningRevenue,
    })) ?? [];
  const empty = points.every((p) => p.New === 0 && p.Returning === 0);
  const s = data?.summary;

  return (
    <SectionCard
      title="New vs returning customers"
      subtitle={
        s
          ? `${s.newBuyers} new · ${s.returningBuyers} returning · returning customers made ${formatBDT(s.returningRevenue)} (${s.revenue ? Math.round((s.returningRevenue / s.revenue) * 100) : 0}%)`
          : `Paid orders per ${weekly ? "week" : "day"}`
      }
      icon={<TrendIcon />}
      action={
        <ToggleButtonGroup
          size="small"
          exclusive
          value={metric}
          onChange={(_, v) => v && setMetric(v)}
        >
          <ToggleButton
            value="orders"
            sx={{ px: 1.5, textTransform: "none", fontWeight: 600 }}
          >
            Orders
          </ToggleButton>
          <ToggleButton
            value="revenue"
            sx={{ px: 1.5, textTransform: "none", fontWeight: 600 }}
          >
            Revenue
          </ToggleButton>
        </ToggleButtonGroup>
      }
      sx={{ height: "100%" }}
    >
      <Box sx={{ height: 300 }}>
        {loading && !data ? (
          <Skeleton
            variant="rounded"
            height="100%"
            sx={{ borderRadius: "6px" }}
          />
        ) : empty ? (
          <EmptyState
            compact
            title="No paid orders"
            description="Nothing to chart in this period."
          />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={points}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid vertical={false} stroke={theme.palette.divider} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: theme.palette.text.secondary }}
                tickLine={false}
                axisLine={false}
                minTickGap={16}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 12, fill: theme.palette.text.secondary }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) =>
                  metric === "revenue" ? formatCompactBDT(v) : String(v)
                }
              />
              <Tooltip
                cursor={{ fill: alpha(theme.palette.text.primary, 0.05) }}
                formatter={(v) =>
                  metric === "revenue" ? formatBDT(Number(v)) : String(v)
                }
                contentStyle={{
                  background: theme.palette.background.paper,
                  border: `1px solid ${theme.palette.divider}`,
                  borderRadius: 4,
                }}
              />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
              <Bar
                dataKey="New"
                stackId="a"
                maxBarSize={28}
                fill={NEW_COLOR}
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="Returning"
                stackId="a"
                maxBarSize={28}
                fill={RETURNING_COLOR}
                radius={[2, 2, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Box>
    </SectionCard>
  );
};

// ── Customer groups ───────────────────────────────────────

const SEGMENT_META: {
  key: CustomerSegment;
  label: string;
  hint: (d: InsightsData) => string;
  color: string;
}[] = [
  {
    key: "one_time",
    label: "One-time buyers",
    hint: () => "Ordered once",
    color: "#8a8f98",
  },
  {
    key: "repeat",
    label: "Repeat buyers",
    hint: (d) => `2–${Number(d.thresholds.loyalMinOrders) - 1} paid orders`,
    color: NEW_COLOR,
  },
  {
    key: "loyal",
    label: "Loyal",
    hint: (d) => `${d.thresholds.loyalMinOrders}+ paid orders`,
    color: RETURNING_COLOR,
  },
  {
    key: "top_spenders",
    label: "Top spenders",
    hint: (d) =>
      `Top ${Math.round(Number(d.thresholds.topSpenderShare) * 100)}% · ${formatBDT(d.segments.topSpenderMinSpend)}+ spent`,
    color: "#f6921e",
  },
  {
    key: "at_risk",
    label: "At risk",
    hint: (d) =>
      `Plan ended ${d.thresholds.lapsedAfterDays}–${d.thresholds.lapsedLookbackDays} days ago, no reorder`,
    color: "#e50914",
  },
];

export const CustomerGroupsCard: React.FC<{
  data: InsightsData | null;
  loading: boolean;
}> = ({ data, loading }) => {
  const navigate = useNavigate();
  const life = data?.lifetime;
  return (
    <SectionCard
      title="Customer groups"
      subtitle={
        life
          ? `${life.customers} paying customers · ${life.repeatRate}% came back${life.avgDaysBetweenOrders !== null ? ` · reorder every ~${life.avgDaysBetweenOrders} days` : ""}`
          : "All-time, based on paid orders"
      }
      icon={<GroupsIcon />}
      sx={{ height: "100%" }}
    >
      {loading && !data
        ? [0, 1, 2, 3, 4].map((i) => (
            <Skeleton
              key={i}
              variant="rounded"
              height={52}
              sx={{ mb: 1, borderRadius: "4px" }}
            />
          ))
        : data &&
          SEGMENT_META.map((s) => {
            const n = data.segments[s.key];
            return (
              <Box
                key={s.key}
                role="button"
                tabIndex={0}
                onClick={() =>
                  navigate(`/dashboard/customers?segment=${s.key}`)
                }
                onKeyDown={(e) =>
                  e.key === "Enter" &&
                  navigate(`/dashboard/customers?segment=${s.key}`)
                }
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  px: 1.25,
                  py: 1,
                  mb: 0.5,
                  borderRadius: "4px",
                  cursor: "pointer",
                  "&:hover": { bgcolor: "action.hover" },
                }}
              >
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: s.color,
                    flexShrink: 0,
                  }}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {s.label}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "text.secondary" }}
                  >
                    {s.hint(data)}
                  </Typography>
                </Box>
                <Typography sx={{ fontWeight: 800, fontSize: "1.1rem" }}>
                  {n}
                </Typography>
                <ArrowIcon sx={{ fontSize: 16, color: "text.secondary" }} />
              </Box>
            );
          })}
    </SectionCard>
  );
};

// ── Order time heatmap ────────────────────────────────────

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hourLabel = (h: number) =>
  `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? "a" : "p"}`;

export const OrderTimeHeatmap: React.FC<{
  data: InsightsData | null;
  loading: boolean;
}> = ({ data, loading }) => {
  const theme = useTheme();
  const grid = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
  data?.heatmap.forEach((c) => (grid[c.dow][c.hour] = c.orders));
  const max = Math.max(1, ...grid.flat());
  // Saturday-first week (Bangladesh weekend is Fri–Sat), shown Sat → Fri
  const order = [6, 0, 1, 2, 3, 4, 5];

  return (
    <SectionCard
      title="When customers order"
      subtitle="Paid orders by day and hour (Dhaka time)"
      icon={<ClockIcon />}
      sx={{ height: "100%" }}
    >
      {loading && !data ? (
        <Skeleton variant="rounded" height={230} sx={{ borderRadius: "6px" }} />
      ) : (
        <Box sx={{ overflowX: "auto", pb: 0.5 }}>
          <Box sx={{ minWidth: 560 }}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "36px repeat(24, 1fr)",
                gap: "3px",
                mb: "3px",
              }}
            >
              <span />
              {Array.from({ length: 24 }, (_, h) => (
                <Typography
                  key={h}
                  variant="caption"
                  sx={{
                    textAlign: "center",
                    color: "text.secondary",
                    fontSize: "0.66rem",
                  }}
                >
                  {h % 3 === 0 ? hourLabel(h) : ""}
                </Typography>
              ))}
            </Box>
            {order.map((d) => (
              <Box
                key={d}
                sx={{
                  display: "grid",
                  gridTemplateColumns: "36px repeat(24, 1fr)",
                  gap: "3px",
                  mb: "3px",
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: "text.secondary",
                    fontWeight: 600,
                    alignSelf: "center",
                  }}
                >
                  {DAY_LABELS[d]}
                </Typography>
                {grid[d].map((n, h) => (
                  <MuiTooltip
                    key={h}
                    title={`${DAY_LABELS[d]} ${hourLabel(h)}m: ${n} order${n === 1 ? "" : "s"}`}
                    arrow
                  >
                    <Box
                      sx={{
                        height: 24,
                        borderRadius: "3px",
                        bgcolor: n
                          ? alpha(
                              theme.palette.primary.main,
                              0.15 + 0.85 * (n / max),
                            )
                          : alpha(theme.palette.text.primary, 0.05),
                      }}
                    />
                  </MuiTooltip>
                ))}
              </Box>
            ))}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                mt: 1.5,
                justifyContent: "flex-end",
              }}
            >
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                Fewer
              </Typography>
              {[0.15, 0.4, 0.65, 1].map((a) => (
                <Box
                  key={a}
                  sx={{
                    width: 16,
                    height: 12,
                    borderRadius: "2px",
                    bgcolor: alpha(theme.palette.primary.main, a),
                  }}
                />
              ))}
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                More
              </Typography>
            </Box>
          </Box>
        </Box>
      )}
    </SectionCard>
  );
};

// ── Products ──────────────────────────────────────────────

export const ProductPerformanceCard: React.FC<{
  data: InsightsData | null;
  loading: boolean;
}> = ({ data, loading }) => {
  const theme = useTheme();
  const products = (data?.topProducts ?? [])
    .filter((p) => p.revenue > 0 || p.prevRevenue > 0)
    .slice(0, 6);
  const total = data?.summary.revenue || 0;

  return (
    <SectionCard
      title="Product performance"
      subtitle="Revenue this period vs the previous one"
      icon={<ProductIcon />}
      sx={{ height: "100%" }}
    >
      {loading && !data ? (
        [0, 1, 2, 3].map((i) => (
          <Skeleton
            key={i}
            variant="rounded"
            height={48}
            sx={{ mb: 1.25, borderRadius: "4px" }}
          />
        ))
      ) : products.length === 0 ? (
        <EmptyState
          compact
          title="No product sales"
          description="No paid orders in this period."
        />
      ) : (
        products.map((p) => {
          const share = total ? Math.round((p.revenue / total) * 100) : 0;
          const up = (p.change ?? 0) >= 0;
          return (
            <Box key={p.productId ?? p.name} sx={{ mb: 1.75 }}>
              <Box
                sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}
              >
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 700, flex: 1, minWidth: 0 }}
                  noWrap
                  title={p.name}
                >
                  {p.name}
                </Typography>
                {p.inStock === false && (
                  <Chip
                    size="small"
                    color="error"
                    label="Out of stock"
                    sx={{ height: 20, fontSize: "0.7rem", fontWeight: 700 }}
                  />
                )}
                <Typography variant="body2" sx={{ fontWeight: 800 }}>
                  {formatBDT(p.revenue)}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    minWidth: 52,
                    textAlign: "right",
                    fontWeight: 700,
                    color:
                      p.change === null
                        ? "text.secondary"
                        : up
                          ? "success.main"
                          : "error.main",
                  }}
                >
                  {p.change === null ? "new" : `${up ? "+" : ""}${p.change}%`}
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={share}
                sx={{
                  height: 6,
                  borderRadius: "2px",
                  bgcolor: alpha(theme.palette.text.primary, 0.06),
                  "& .MuiLinearProgress-bar": { borderRadius: "2px" },
                }}
              />
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                {p.orders} order{p.orders === 1 ? "" : "s"} · {share}% of
                revenue · {p.repeatShare}% from returning customers
              </Typography>
            </Box>
          );
        })
      )}
    </SectionCard>
  );
};

// ── Plan lengths ──────────────────────────────────────────

const PLAN_ORDER = [
  "1 month",
  "3 months",
  "6 months",
  "12 months",
  "No duration",
];

export const PlanMixCard: React.FC<{
  data: InsightsData | null;
  loading: boolean;
}> = ({ data, loading }) => {
  const theme = useTheme();
  const rows = [...(data?.planMix ?? [])].sort(
    (a, b) => PLAN_ORDER.indexOf(a.bucket) - PLAN_ORDER.indexOf(b.bucket),
  );
  const total = rows.reduce((s, r) => s + r.orders, 0);
  return (
    <SectionCard
      title="Plan lengths sold"
      subtitle="Which durations customers choose"
      icon={<PlanIcon />}
      sx={{ height: "100%" }}
    >
      {loading && !data ? (
        <Skeleton variant="rounded" height={150} sx={{ borderRadius: "6px" }} />
      ) : total === 0 ? (
        <EmptyState compact title="No plans sold" />
      ) : (
        rows.map((r) => {
          const share = Math.round((r.orders / total) * 100);
          return (
            <Box key={r.bucket} sx={{ mb: 1.5 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  mb: 0.5,
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {r.bucket}
                </Typography>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  {r.orders} · <b>{share}%</b>
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={share}
                color="secondary"
                sx={{
                  height: 6,
                  borderRadius: "2px",
                  bgcolor: alpha(theme.palette.text.primary, 0.06),
                  "& .MuiLinearProgress-bar": {
                    borderRadius: "2px",
                    bgcolor: NEW_COLOR,
                  },
                }}
              />
            </Box>
          );
        })
      )}
    </SectionCard>
  );
};

// ── Payments health ───────────────────────────────────────

const hours = (h: number | null) => {
  if (h === null) return "—";
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 48) return `${Math.round(h * 10) / 10} h`;
  return `${Math.round(h / 24)} days`;
};

export const PaymentsHealthCard: React.FC<{
  data: InsightsData | null;
  loading: boolean;
}> = ({ data, loading }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const p = data?.payments;
  const methods = data?.paymentMethods ?? [];
  const total = methods.reduce((s, m) => s + m.count, 0);

  const stat = (
    label: string,
    value: string,
    warn: boolean,
    onClick?: () => void,
  ) => (
    <Box
      onClick={onClick}
      sx={{
        flex: 1,
        minWidth: 120,
        p: 1.5,
        borderRadius: "4px",
        border: 1,
        borderColor: warn ? alpha(theme.palette.error.main, 0.4) : "divider",
        bgcolor: warn ? alpha(theme.palette.error.main, 0.06) : "transparent",
        cursor: onClick ? "pointer" : "default",
      }}
    >
      <Typography
        variant="caption"
        sx={{ color: "text.secondary", fontWeight: 600 }}
      >
        {label}
      </Typography>
      <Typography
        sx={{
          fontWeight: 800,
          fontSize: "1.15rem",
          color: warn ? "error.main" : "text.primary",
        }}
      >
        {value}
      </Typography>
    </Box>
  );

  return (
    <SectionCard
      title="Payments"
      subtitle="Verification speed and methods used"
      icon={<WalletIcon />}
      sx={{ height: "100%" }}
    >
      {loading && !data ? (
        <Skeleton variant="rounded" height={150} sx={{ borderRadius: "6px" }} />
      ) : (
        p && (
          <>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2 }}>
              {stat("Waiting now", String(p.pending), p.pending > 0, () =>
                navigate(
                  "/dashboard/orders?paymentStatus=PENDING_VERIFICATION",
                ),
              )}
              {stat(
                "Oldest waiting",
                hours(p.oldestPendingHours),
                (p.oldestPendingHours ?? 0) >= 1,
              )}
              {stat(
                "Avg. time to verify",
                hours(p.avgVerifyHours),
                (p.avgVerifyHours ?? 0) >
                  Number(data.thresholds.slowVerifyHours),
              )}
            </Box>
            {methods.map((m) => {
              const meta = PAYMENT_METHOD_META[m.method as PaymentMethodType];
              const share = total ? Math.round((m.count / total) * 100) : 0;
              return (
                <Box
                  key={m.method}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    mb: 1,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: 700, width: 64 }}
                  >
                    {meta?.label ?? m.method}
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={share}
                    sx={{
                      flex: 1,
                      height: 6,
                      borderRadius: "2px",
                      bgcolor: alpha(theme.palette.text.primary, 0.06),
                      "& .MuiLinearProgress-bar": {
                        borderRadius: "2px",
                        bgcolor: meta?.color,
                      },
                    }}
                  />
                  <Typography
                    variant="caption"
                    sx={{
                      color: "text.secondary",
                      minWidth: 92,
                      textAlign: "right",
                    }}
                  >
                    {m.count} · {share}% · {formatCompactBDT(m.amount)}
                  </Typography>
                </Box>
              );
            })}
          </>
        )
      )}
    </SectionCard>
  );
};
