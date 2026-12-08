// Optional catalogue API for this build. Leave STREAMWISE_API_URL unset for an offline-first app that needs no server.
// Android emulator -> host machine: STREAMWISE_API_URL=http://10.0.2.2:8787
module.exports = ({ config }) => ({ ...config, extra: { ...(config.extra ?? {}), apiBaseUrl: process.env.STREAMWISE_API_URL ?? "" } });
