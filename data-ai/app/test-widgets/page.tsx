'use client';

import React from 'react';
import { WidgetFactory } from '@/components/widgets';
import { WidgetThemeProvider } from '@/components/widgets/widget-theme-provider';
import { WidgetThemeToggle, WidgetThemeCustomizer } from '@/components/widgets/widget-theme-toggle';
import { LineChartData, BarChartData, PieChartData, KPIData, TableData, TextData, StatsCardData, ProgressData, GaugeData } from '@/lib/widgets/types';

// Sample data for testing
const sampleLineChart: LineChartData = {
  title: 'Sales Trend',
  xAxis: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
  series: [
    { name: 'Revenue', data: [120, 132, 101, 134, 90, 230] },
    { name: 'Profit', data: [220, 182, 191, 234, 290, 330] },
  ],
};

const sampleBarChart: BarChartData = {
  title: 'Monthly Performance',
  categories: ['Q1', 'Q2', 'Q3', 'Q4'],
  series: [
    { name: 'Sales', data: [150, 230, 224, 218] },
    { name: 'Marketing', data: [120, 132, 101, 134] },
  ],
};

const samplePieChart: PieChartData = {
  title: 'Market Share',
  labels: ['Product A', 'Product B', 'Product C', 'Product D'],
  values: [35, 25, 20, 20],
};

const sampleKPI: KPIData = {
  title: 'Total Revenue',
  value: 1250000,
  trend: 12.5,
};

const sampleTable: TableData = {
  title: 'Customer Data',
  columns: ['Name', 'Email', 'Status', 'Revenue'],
  rows: [
    { Name: 'John Doe', Email: 'john@example.com', Status: 'Active', Revenue: 1200 },
    { Name: 'Jane Smith', Email: 'jane@example.com', Status: 'Inactive', Revenue: 800 },
    { Name: 'Bob Johnson', Email: 'bob@example.com', Status: 'Active', Revenue: 1500 },
  ],
};

const sampleText: TextData = {
  title: 'Analysis Summary',
  content: `# Key Findings

## Revenue Growth
Our revenue has increased by 15% this quarter, driven by:
- Strong performance in Product A
- Improved customer retention
- Successful marketing campaigns

## Recommendations
1. Continue investing in Product A
2. Focus on customer retention strategies
3. Expand marketing reach

This analysis shows positive trends across all key metrics.`,
};

const sampleStatsCard: StatsCardData = {
  title: 'Total Users',
  value: 12500,
  icon: 'users',
};

const sampleProgress: ProgressData = {
  title: 'Project Completion',
  value: 75,
  label: 'On Track',
};

const sampleGauge: GaugeData = {
  title: 'Performance Score',
  value: 85,
  min: 0,
  max: 100,
};

export default function TestWidgetsPage() {
  return (
    <WidgetThemeProvider>
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Widget System Test</h1>
          <div className="flex items-center space-x-4">
            <WidgetThemeToggle />
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          <div className="lg:col-span-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* LineChart Widget */}
        <div className="h-80">
          <WidgetFactory
            type="LineChart"
            data={sampleLineChart}
            id="test-line-1"
            onEdit={() => console.log('Edit line chart')}
            onDelete={() => console.log('Delete line chart')}
            onReference={(id) => console.log('Reference:', id)}
          />
        </div>

        {/* BarChart Widget */}
        <div className="h-80">
          <WidgetFactory
            type="BarChart"
            data={sampleBarChart}
            id="test-bar-1"
            onEdit={() => console.log('Edit bar chart')}
            onDelete={() => console.log('Delete bar chart')}
          />
        </div>

        {/* PieChart Widget */}
        <div className="h-80">
          <WidgetFactory
            type="PieChart"
            data={samplePieChart}
            id="test-pie-1"
            readonly={true}
          />
        </div>

        {/* KPI Widget */}
        <div className="h-40">
          <WidgetFactory
            type="KPI"
            data={sampleKPI}
            id="test-kpi-1"
            onEdit={() => console.log('Edit KPI')}
          />
        </div>

        {/* Table Widget */}
        <div className="h-80 md:col-span-2">
          <WidgetFactory
            type="Table"
            data={sampleTable}
            id="test-table-1"
            onEdit={() => console.log('Edit table')}
            onDelete={() => console.log('Delete table')}
          />
        </div>

              {/* StatsCard Widget */}
              <div className="h-40">
                <WidgetFactory
                  type="StatsCard"
                  data={sampleStatsCard}
                  id="test-stats-1"
                  onEdit={() => console.log('Edit stats card')}
                />
              </div>

              {/* Progress Widget */}
              <div className="h-40">
                <WidgetFactory
                  type="Progress"
                  data={sampleProgress}
                  id="test-progress-1"
                  onEdit={() => console.log('Edit progress')}
                />
              </div>

              {/* Gauge Widget */}
              <div className="h-60">
                <WidgetFactory
                  type="Gauge"
                  data={sampleGauge}
                  id="test-gauge-1"
                  onEdit={() => console.log('Edit gauge')}
                />
              </div>

              {/* Text Widget */}
              <div className="h-80 md:col-span-2 lg:col-span-3">
                <WidgetFactory
                  type="Text"
                  data={sampleText}
                  id="test-text-1"
                  onEdit={() => console.log('Edit text')}
                  onDelete={() => console.log('Delete text')}
                />
              </div>
            </div>
          </div>
          
          {/* Theme customizer sidebar */}
          <div className="lg:col-span-1">
            <WidgetThemeCustomizer />
          </div>
        </div>
      </div>
    </WidgetThemeProvider>
  );
}