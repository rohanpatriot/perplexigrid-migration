'use client';

import React, { useEffect, useMemo, useState } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { useTheme } from 'next-themes';
import { MapData } from '@/lib/widgets/types';

interface MapWidgetProps {
  data: MapData;
  id: string;
}

type RawGeoData = Record<string, any>;

const registeredMaps = new Set<string>();

async function ensureMapRegistration(mapName: string, geoData: RawGeoData) {
  if (registeredMaps.has(mapName)) {
    return;
  }

  const echarts = await import('echarts');

  const geoJSON =
    geoData?.geoJSON ??
    (Array.isArray(geoData?.features)
      ? { type: 'FeatureCollection', features: geoData.features }
      : undefined);

  if (geoJSON || geoData?.type === 'FeatureCollection' || geoData?.svg) {
    const payload =
      geoJSON ??
      (geoData?.type === 'FeatureCollection' ? geoData : undefined) ??
      (geoData?.svg ? { svg: geoData.svg } : undefined);

    if (payload) {
      echarts.registerMap(mapName, payload as any);
      registeredMaps.add(mapName);
      return;
    }
  }

  if (mapName === 'world') {
    const worldModule = await import('echarts/map/json/world.json');
    const world = (worldModule as any).default ?? worldModule;
    echarts.registerMap('world', { geoJSON: world });
    registeredMaps.add('world');
  }
}

function getResolvedMapName(geoData: RawGeoData): string {
  const name =
    typeof geoData?.mapName === 'string'
      ? geoData.mapName
      : typeof geoData?.map === 'string'
      ? geoData.map
      : undefined;

  if (name && name.trim().length > 0) {
    return name.trim();
  }

  return 'world';
}

function extractSeriesData(
  geoData: RawGeoData,
  mapName: string,
  defaultLabelColor: string
) {
  const rawSeries = geoData?.series;
  const regionData = geoData?.data;

  if (Array.isArray(rawSeries)) {
    return rawSeries.map((series) => ({
      type: 'map',
      map: mapName,
      roam:
        typeof series?.roam === 'boolean'
          ? series.roam
          : typeof geoData?.roam === 'boolean'
          ? geoData.roam
          : true,
      label: {
        show: false,
        color: defaultLabelColor,
        ...(series?.label ?? {}),
      },
      itemStyle: {
        borderColor: '#1f2937',
        borderWidth: 0.6,
        ...(series?.itemStyle ?? {}),
      },
      ...series,
    }));
  }

  if (Array.isArray(regionData)) {
    return [
      {
        name: 'Regions',
        type: 'map',
        map: mapName,
        data: regionData,
        label: { show: false, color: defaultLabelColor },
        itemStyle: {
          borderColor: '#1f2937',
          borderWidth: 0.6,
        },
      },
    ];
  }

  return [
    {
      name: 'Map',
      type: 'map',
      map: mapName,
      data: [],
      label: { show: false, color: defaultLabelColor },
      itemStyle: {
        borderColor: '#1f2937',
        borderWidth: 0.6,
      },
    },
  ];
}

export default function MapWidget({ data, id: _id }: MapWidgetProps) {
  const { theme } = useTheme();
  const [mapReady, setMapReady] = useState(false);
  const rawGeoData = (data?.geoData ?? {}) as RawGeoData;
  const resolvedMapName = useMemo(() => getResolvedMapName(rawGeoData), [rawGeoData]);

  useEffect(() => {
    let isMounted = true;
    setMapReady(false);

    ensureMapRegistration(resolvedMapName, rawGeoData)
      .catch((error) => {
        console.error('Failed to register map data', error);
      })
      .finally(() => {
        if (isMounted) {
          setMapReady(true);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [resolvedMapName, rawGeoData]);

  const option = useMemo<EChartsOption>(() => {
    const isDark = theme === 'dark';
    const {
      series,
      data: regionData,
      geoJSON,
      features,
      map,
      mapName,
      svg,
      visualMap,
      roam,
      itemStyle,
      label,
      emphasis,
      ...restGeoConfig
    } = rawGeoData;

    const defaultLabelColor = isDark ? '#e2e8f0' : '#1f2937';

    const mergedGeo = {
      map: resolvedMapName,
      roam: typeof roam === 'boolean' ? roam : true,
      zoom: restGeoConfig?.zoom ?? 1,
      label: {
        show: false,
        color: defaultLabelColor,
        ...(label ?? {}),
      },
      itemStyle: {
        areaColor: isDark ? '#0f172a' : '#bfdbfe',
        borderColor: isDark ? '#1e293b' : '#94a3b8',
        borderWidth: 0.6,
        ...(itemStyle ?? {}),
      },
      emphasis: {
        itemStyle: {
          areaColor: isDark ? '#0284c7' : '#2563eb',
          borderColor: isDark ? '#38bdf8' : '#1d4ed8',
          shadowBlur: 10,
          shadowColor: isDark
            ? 'rgba(14, 165, 233, 0.45)'
            : 'rgba(37, 99, 235, 0.35)',
          ...(emphasis?.itemStyle ?? {}),
        },
        ...(emphasis ?? {}),
      },
      ...restGeoConfig,
    };

    const computedSeries = extractSeriesData(
      { series, data: regionData, roam },
      resolvedMapName,
      defaultLabelColor
    );

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c}',
      },
      geo: mergedGeo,
      series: computedSeries,
      visualMap: visualMap
        ? {
            min: visualMap.min ?? 0,
            max: visualMap.max ?? 100,
            text: visualMap.text ?? ['High', 'Low'],
            realtime: true,
            calculable: true,
            inRange: visualMap.inRange ?? {
              color: isDark
                ? ['#0f172a', '#0ea5e9', '#38bdf8']
                : ['#f1f5f9', '#2563eb', '#1d4ed8'],
            },
            ...visualMap,
          }
        : undefined,
    };
  }, [rawGeoData, resolvedMapName, theme]);

  if (!mapReady) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
        Loading map…
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <ReactECharts
        option={option}
        style={{ height: '100%', width: '100%' }}
        notMerge
        lazyUpdate
      />
    </div>
  );
}
