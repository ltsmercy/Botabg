const mongoose = require("mongoose");

const OAuthStateSchema = new mongoose.Schema({
  state: { type: String, required: true, unique: true, index: true },
  redirectUri: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 600 }
}, { versionKey: false });

module.exports = mongoose.models.OAuthState || mongoose.model("OAuthState", OAuthStateSchema);
