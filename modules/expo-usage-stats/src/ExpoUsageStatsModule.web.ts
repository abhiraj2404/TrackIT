import { registerWebModule, NativeModule } from 'expo';

import { ChangeEventPayload } from './ExpoUsageStats.types';

type ExpoUsageStatsModuleEvents = {
  onChange: (params: ChangeEventPayload) => void;
}

class ExpoUsageStatsModule extends NativeModule<ExpoUsageStatsModuleEvents> {
  PI = Math.PI;
  async setValueAsync(value: string): Promise<void> {
    this.emit('onChange', { value });
  }
  hello() {
    return 'Hello world! 👋';
  }
};

export default registerWebModule(ExpoUsageStatsModule, 'ExpoUsageStatsModule');
