import React, { useCallback, useEffect, useState } from "react";
import { Alert, Box, Button, Grid, IconButton, Tooltip } from "@mui/material";
import {
  Payments as RevenueIcon,
  Verified as PaidIcon,
  Calculate as AovIcon,
  PersonAdd as NewIcon,
  Replay as ReturningIcon,
  Loop as RepeatIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import dayjs from "dayjs";
import { insightsService } from "../services/insightsService";
import { getErrorMessage } from "../services/apiClient";
import type { InsightsData } from "../types/insights";
import { PageHeader } from "../components/common/PageHeader";
import { DateRangeFilter } from "../components/common/DateRangeFilter";
import { presetRange } from "../utils/dateRange";
import type { DateRange } from "../utils/dateRange";
import { KpiCard } from "../components/dashboard/KpiCard";
import {
  CustomerGroupsCard,
  NewVsReturningChart,
  OrderTimeHeatmap,
  PaymentsHealthCard,
  PlanMixCard,
  ProductPerformanceCard,
  SuggestionsCard,
} from "../components/insights/InsightsCards";
import { formatBDT } from "../utils/orderFormat";

const STORAGE_KEY = "techflix_insights_range";

const loadRange = (): DateRange => {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "null",
    ) as DateRange | null;
    if (saved?.preset && saved.preset !== "custom" && saved.preset !== "all")
      return presetRange(saved.preset);
    if (saved?.preset === "custom" && saved.from && saved.to) return saved;
  } catch {
    // ignore
  }
  return presetRange("30d");
};

export const Insights: React.FC = () => {
  const [range, setRange] = useState<DateRange>(loadRange);
  const [data, setData] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await insightsService.get(range.from, range.to));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load insights"));
    } finally {
      setLoading(false);
    }
  }, [range.from, range.to]);

  useEffect(() => {
    load();
  }, [load]);

  const changeRange = (r: DateRange) => {
    setRange(r);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(r));
    } catch {
      // ignore
    }
  };

  const s = data?.summary;
  const c = data?.changes;
  const life = data?.lifetime;
  const prevCaption = data
    ? `vs ${dayjs(data.range.previous.from).format("DD MMM")} – ${dayjs(data.range.previous.to).format("DD MMM")}`
    : "";
  const share = (part = 0, whole = 0) =>
    whole ? Math.round((part / whole) * 100) : 0;
  const initialLoading = loading && !data;

  return (
    <Box>
      <PageHeader
        title="Insights"
        subtitle={
          data
            ? `Suggestions from your sales · ${dayjs(data.range.from).format("DD MMM YYYY")} – ${dayjs(data.range.to).format("DD MMM YYYY")}`
            : "Suggestions from your sales"
        }
        actions={
          <>
            <DateRangeFilter value={range} onChange={changeRange} />
            <Tooltip title="Refresh">
              <IconButton
                onClick={load}
                sx={{ border: 1, borderColor: "divider" }}
              >
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          </>
        }
      />

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: "6px" }}
          action={
            <Button color="inherit" onClick={load}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Revenue"
            value={formatBDT(s?.revenue)}
            icon={<RevenueIcon />}
            trend={c?.revenue}
            caption={prevCaption}
            loading={initialLoading}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Paid orders"
            value={String(s?.paidOrders ?? 0)}
            icon={<PaidIcon />}
            trend={c?.paidOrders}
            caption={prevCaption}
            loading={initialLoading}
            accent="#2e7d32"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Avg. order value"
            value={formatBDT(s?.averageOrderValue)}
            icon={<AovIcon />}
            trend={c?.averageOrderValue}
            caption={prevCaption}
            loading={initialLoading}
            accent="#f6921e"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="New customers"
            value={String(s?.newBuyers ?? 0)}
            icon={<NewIcon />}
            trend={c?.newBuyers}
            caption={`First order · ${share(s?.newRevenue, s?.revenue)}% of revenue`}
            loading={initialLoading}
            accent="#5b8def"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Returning customers"
            value={String(s?.returningBuyers ?? 0)}
            icon={<ReturningIcon />}
            trend={c?.returningBuyers}
            caption={`Ordered again · ${share(s?.returningRevenue, s?.revenue)}% of revenue`}
            loading={initialLoading}
            accent="#2e9e5b"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 4, lg: 2 }}>
          <KpiCard
            title="Repeat rate"
            value={`${life?.repeatRate ?? 0}%`}
            icon={<RepeatIcon />}
            caption={
              life
                ? `${life.repeatCustomers} of ${life.customers} customers (all time)${life.avgDaysBetweenOrders !== null ? ` · every ~${life.avgDaysBetweenOrders}d` : ""}`
                : ""
            }
            loading={initialLoading}
            accent="#9c27b0"
          />
        </Grid>
      </Grid>

      {(data || loading) && (
        <>
          <Box sx={{ mb: 3 }}>
            <SuggestionsCard data={data} loading={loading} />
          </Box>

          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <NewVsReturningChart data={data} loading={loading} />
            </Grid>
            <Grid size={{ xs: 12, lg: 4 }}>
              <CustomerGroupsCard data={data} loading={loading} />
            </Grid>
          </Grid>

          <Grid container spacing={2.5} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, lg: 7 }}>
              <OrderTimeHeatmap data={data} loading={loading} />
            </Grid>
            <Grid size={{ xs: 12, lg: 5 }}>
              <ProductPerformanceCard data={data} loading={loading} />
            </Grid>
          </Grid>

          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, md: 5 }}>
              <PlanMixCard data={data} loading={loading} />
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <PaymentsHealthCard data={data} loading={loading} />
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
};

export default Insights;
