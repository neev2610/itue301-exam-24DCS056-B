const NodeCache = require("node-cache");

// Cache hubs for 60 seconds using a single shared in-memory instance
const hubCache = new NodeCache({ stdTTL: 60 });

module.exports = hubCache;
