import { useEffect, useMemo, useRef, useState } from 'react';
import { Card, message } from 'antd';
import { Icon } from '@iconify/react';
import { observer } from 'mobx-react-lite';
import * as echarts from 'echarts/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
  type GridComponentOption,
  type LegendComponentOption,
  type TooltipComponentOption,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { BarSeriesOption, LineSeriesOption, PieSeriesOption } from 'echarts/charts';
import { fetchDashboard, type DashboardData, type DashboardDailyUsage, type DashboardMetricItem } from '../services/admin-api';
import { themeStore } from '../stores';
import './Dashboard.scss';

echarts.use([BarChart, LineChart, PieChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

type ECOption = echarts.ComposeOption<
  | BarSeriesOption
  | LineSeriesOption
  | PieSeriesOption
  | GridComponentOption
  | LegendComponentOption
  | TooltipComponentOption
>;

function formatNumber(value?: number) {
  if (!value || !Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString();
}

function formatDuration(ms?: number) {
  if (!ms || !Number.isFinite(ms)) return '-';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

function formatCny(value?: number) {
  if (!value || !Number.isFinite(value)) return '¥0.0000';
  if (value < 0.01) return `¥${value.toFixed(4)}`;
  return `¥${value.toFixed(2)}`;
}

function percent(value?: number) {
  if (!value || !Number.isFinite(value)) return '0%';
  return `${Math.round(value * 100)}%`;
}

function MetricCard({
  title,
  value,
  hint,
  icon,
  accent = 'green',
}: {
  title: string;
  value: string;
  hint?: string;
  icon: string;
  accent?: 'green' | 'blue' | 'purple' | 'orange';
}) {
  return (
    <Card className={`dashboard-card dashboard-card--${accent}`}>
      <div className="dashboard-card__top">
        <span>{title}</span>
        <Icon icon={icon} />
      </div>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </Card>
  );
}

function EChartCard({ title, option, className = '' }: { title: string; option: ECOption; className?: string }) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;
    const chart = echarts.init(chartRef.current);
    chartInstanceRef.current = chart;
    const resize = () => chart.resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      chart.dispose();
      chartInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    chartInstanceRef.current?.setOption(option, true);
  }, [option]);

  return (
    <Card className={`dashboard-panel ${className}`} title={title}>
      <div ref={chartRef} className="dashboard-chart" />
    </Card>
  );
}

function chartTheme(isLight: boolean) {
  return {
    secondary: isLight ? '#51584F' : '#B3B3B3',
    tertiary: isLight ? '#7A8376' : '#8F988D',
    axis: isLight ? '#AEB6A8' : '#3A3A3A',
    grid: isLight ? 'rgba(22,28,20,0.10)' : 'rgba(255,255,255,0.08)',
  };
}

function usageOption(data: DashboardDailyUsage[], isLight: boolean): ECOption {
  const colors = chartTheme(isLight);
  return {
    color: ['#1DB954', '#1677ff', '#8b5cf6'],
    tooltip: { trigger: 'axis' },
    legend: { top: 0, textStyle: { color: colors.tertiary } },
    grid: { top: 42, left: 36, right: 16, bottom: 30 },
    xAxis: {
      type: 'category',
      data: data.map(item => item.date),
      axisLine: { lineStyle: { color: colors.axis } },
      axisLabel: { color: colors.tertiary },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      splitLine: { lineStyle: { color: colors.grid } },
      axisLabel: { color: colors.tertiary },
    },
    series: [
      { name: '总生成', type: 'line', smooth: true, data: data.map(item => item.total), areaStyle: { opacity: 0.12 } },
      { name: '完整 Beat', type: 'line', smooth: true, data: data.map(item => item.beat) },
      { name: 'Beat 灵感', type: 'line', smooth: true, data: data.map(item => item.idea) },
    ],
  };
}

function barOption(items: DashboardMetricItem[], valueName = '次数', isLight = false): ECOption {
  const colors = chartTheme(isLight);
  const sorted = [...items].sort((a, b) => a.value - b.value);
  return {
    color: ['#1DB954'],
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { top: 12, left: 90, right: 28, bottom: 16 },
    xAxis: {
      type: 'value',
      minInterval: 1,
      splitLine: { lineStyle: { color: colors.grid } },
      axisLabel: { color: colors.tertiary },
    },
    yAxis: {
      type: 'category',
      data: sorted.map(item => item.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: colors.secondary, width: 84, overflow: 'truncate' },
    },
    series: [{
      name: valueName,
      type: 'bar',
      data: sorted.map(item => item.value),
      barMaxWidth: 14,
      itemStyle: { borderRadius: [0, 6, 6, 0] },
      label: { show: true, position: 'right', color: colors.secondary },
    }],
  };
}

function costBarOption(items: DashboardMetricItem[], isLight: boolean): ECOption {
  const colors = chartTheme(isLight);
  const sorted = [...items].sort((a, b) => a.value - b.value);
  return {
    color: ['#13c2c2'],
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      valueFormatter: value => formatCny(Number(value)),
    },
    grid: { top: 12, left: 90, right: 44, bottom: 16 },
    xAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: colors.grid } },
      axisLabel: { color: colors.tertiary, formatter: value => formatCny(Number(value)) },
    },
    yAxis: {
      type: 'category',
      data: sorted.map(item => item.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: colors.secondary, width: 84, overflow: 'truncate' },
    },
    series: [{
      name: 'CNY',
      type: 'bar',
      data: sorted.map(item => Number(item.value.toFixed(6))),
      barMaxWidth: 14,
      itemStyle: { borderRadius: [0, 6, 6, 0] },
      label: { show: true, position: 'right', color: colors.secondary, formatter: params => formatCny(Number(params.value)) },
    }],
  };
}

function pieOption(items: DashboardMetricItem[], isLight: boolean): ECOption {
  const colors = chartTheme(isLight);
  return {
    color: ['#1DB954', '#1677ff', '#8b5cf6', '#fa8c16', '#13c2c2', '#f759ab'],
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: colors.tertiary } },
    series: [{
      name: '星标',
      type: 'pie',
      radius: ['48%', '72%'],
      center: ['50%', '42%'],
      avoidLabelOverlap: true,
      label: { color: colors.secondary },
      data: items.map(item => ({ name: item.name, value: item.value })),
    }],
  };
}

const Dashboard = observer(function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const isLight = themeStore.isLight;

  const load = async () => {
    setLoading(true);
    try {
      setData(await fetchDashboard());
    } catch (error: any) {
      message.error(error.message || '看板数据加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const summary = data?.summary;
  const usageChartOption = useMemo(() => usageOption(data?.dailyUsage || [], isLight), [data?.dailyUsage, isLight]);
  const styleChartOption = useMemo(() => barOption(data?.topStyles || [], '次数', isLight), [data?.topStyles, isLight]);
  const subStyleChartOption = useMemo(() => barOption(data?.topSubStyles || [], '次数', isLight), [data?.topSubStyles, isLight]);
  const tokenChartOption = useMemo(() => barOption(data?.modelTokenUsage || [], 'Tokens', isLight), [data?.modelTokenUsage, isLight]);
  const costChartOption = useMemo(() => costBarOption(data?.modelCostUsage || [], isLight), [data?.modelCostUsage, isLight]);
  const starredChartOption = useMemo(() => pieOption(data?.starredSubStyles || [], isLight), [data?.starredSubStyles, isLight]);

  return (
    <div className="dashboard">
      <div className="admin-page-header">
        <div className="admin-page-header__heading">
          <h2 className="admin-page-header__title">运营看板</h2>
          <span className="admin-page-header__meta">快速观察用户增长、生成使用、成本消耗和内容偏好。</span>
        </div>
        <div className="admin-page-header__actions">
          <button type="button" className="dashboard__refresh" onClick={load} disabled={loading}>
            <Icon icon={loading ? 'mdi:loading' : 'mdi:refresh'} />
            刷新
          </button>
        </div>
      </div>

      <div className="dashboard__metrics">
        <MetricCard
          title="用户数"
          value={formatNumber(summary?.totalUsers)}
          hint={`今日新增 ${formatNumber(summary?.newUsersToday)}，启用 ${formatNumber(summary?.activeUsers)}`}
          icon="mdi:account-group-outline"
        />
        <MetricCard
          title="今日生成"
          value={formatNumber(summary?.todayGenerations)}
          hint={`Beat ${formatNumber(summary?.todayBeatGenerations)} / 灵感 ${formatNumber(summary?.todayIdeaGenerations)}`}
          icon="mdi:creation-outline"
          accent="blue"
        />
        <MetricCard
          title="Token 消耗"
          value={formatNumber(summary?.totalTokens)}
          hint="按生成批次聚合，Beat 灵感一批算一次"
          icon="mdi:counter"
          accent="purple"
        />
        <MetricCard
          title="金额消耗"
          value={formatCny(summary?.totalEstimatedCostCny)}
          hint={`今日 ${formatCny(summary?.todayEstimatedCostCny)}，按 DeepSeek usage 估算`}
          icon="mdi:cash-multiple"
        />
        <MetricCard
          title="平均耗时"
          value={formatDuration(summary?.averageGenerationTimeMs)}
          hint={`星标 ${formatNumber(summary?.starredGroups)}，星标率 ${percent(summary?.starRate)}`}
          icon="mdi:timer-outline"
          accent="orange"
        />
      </div>

      <div className="dashboard__grid">
        <EChartCard title="近 14 天生成趋势" option={usageChartOption} className="dashboard-panel--wide" />
        <EChartCard title="热门风格" option={styleChartOption} />
        <EChartCard title="热门子风格" option={subStyleChartOption} />
        <EChartCard title="模型 Token 消耗" option={tokenChartOption} />
        <EChartCard title="模型金额消耗" option={costChartOption} />
        <EChartCard title="星标偏好" option={starredChartOption} />
      </div>
    </div>
  );
});

export default Dashboard;
