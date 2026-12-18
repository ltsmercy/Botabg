const mongoose = require("mongoose");

const guildConfigSchema = new mongoose.Schema({
  guildId: { type: String, required: true, unique: true, index: true },
  language: { type: String, enum: ["es", "en", "it"], default: "es" },
  logChannelId: { type: String, default: null },
  // Roles configured by each server for future command-level authorization.
  adminRoleIds: { type: [String], default: [] },
  moderatorRoleIds: { type: [String], default: [] },
  selectedRoleIds: { type: [String], default: [] },
  selectedChannelIds: { type: [String], default: [] },
  updatedBy: { type: String, default: null }
}, { timestamps: true });

module.exports = mongoose.model("GuildConfig", guildConfigSchema);
