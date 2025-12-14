import * as React from 'react';

import { ExpoUsageStatsViewProps } from './ExpoUsageStats.types';

export default function ExpoUsageStatsView(props: ExpoUsageStatsViewProps) {
  return (
    <div>
      <iframe
        style={{ flex: 1 }}
        src={props.url}
        onLoad={() => props.onLoad({ nativeEvent: { url: props.url } })}
      />
    </div>
  );
}
