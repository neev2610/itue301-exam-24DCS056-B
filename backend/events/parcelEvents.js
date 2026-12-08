const EventEmitter = require("events");

class ParcelEventEmitter extends EventEmitter {}

// Export one shared instance so emitters and listeners share the same event bus
module.exports = new ParcelEventEmitter();
