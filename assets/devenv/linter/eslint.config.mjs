import customConfig from './eslint-rules/custom/index.mjs';
import onlyOneConfig from './eslint-rules/only-one.config.mjs';

export default [...onlyOneConfig, ...customConfig];
