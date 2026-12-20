import customConfig from './eslint-rules/custom/custom.config.mjs';
import onlyOneConfig from './eslint-rules/only-one-rule/only-one.config.mjs';

export default [...onlyOneConfig, ...customConfig];
