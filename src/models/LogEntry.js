const mongoose = require("mongoose");

const logEntrySchema = new mongoose.Schema({
  guildId: { type: String, required: true, index: true },
  event: { type: String, required: true },
  userId: { type: String, default: null },
  details: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now, index: true }
});

module.exports = mongoose.model("LogEntry", logEntrySchema);
