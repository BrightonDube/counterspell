// Temporary verification config: use an already running counterspell-testserver.
import baseConfig from './playwright.config.js';

export default {
  ...baseConfig,
  webServer: undefined
};
