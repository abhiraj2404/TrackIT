import { requireNativeView } from 'expo';
import * as React from 'react';

import { ExpoUsageStatsViewProps } from './ExpoUsageStats.types';

const NativeView: React.ComponentType<ExpoUsageStatsViewProps> =
  requireNativeView('ExpoUsageStats');

export default function ExpoUsageStatsView(props: ExpoUsageStatsViewProps) {
  return <NativeView {...props} />;
}
