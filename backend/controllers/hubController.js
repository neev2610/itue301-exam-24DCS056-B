const Hub = require("../models/Hub");
const hubCache = require("../cache/hubCache");

const HUBS_CACHE_KEY = "hubs:all";

// GET /api/v1/hubs - public, cached in node-cache for 60s
async function getHubs(req, res, next) {
  try {
    const cachedHubs = hubCache.get(HUBS_CACHE_KEY);

    if (cachedHubs) {
      res.set("X-Cache", "HIT");
      return res.status(200).json({
        success: true,
        hubs: cachedHubs
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    hubCache.set(HUBS_CACHE_KEY, hubs);

    res.set("X-Cache", "MISS");
    return res.status(200).json({
      success: true,
      hubs
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/v1/hubs/:id - agent only, toggles isOperational and invalidates cache
async function toggleHubStatus(req, res, next) {
  try {
    const hub = await Hub.findById(req.params.id);

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: "Hub not found"
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    // Invalidate cached hub list so the next GET /hubs fetches fresh data
    hubCache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      hub
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getHubs, toggleHubStatus };
