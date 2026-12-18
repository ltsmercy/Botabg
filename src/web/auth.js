const crypto = require("crypto");

function discordAuthUrl() {
  const state = crypto.randomBytes(16).toString("hex");
  return { state, url: "https://discord.com/oauth2/authorize?" + new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID,
    redirect_uri: process.env.DISCORD_CALLBACK_URL,
    response_type: "code",
    scope: "identify guilds",
    state
  }).toString() };
}

async function exchangeCode(code) {
  const response = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID,
      client_secret: process.env.DISCORD_CLIENT_SECRET,
      grant_type: "authorization_code",
      code,
      redirect_uri: process.env.DISCORD_CALLBACK_URL
    })
  });
  if (!response.ok) throw new Error("Discord OAuth2 rechazó el código de autorización.");
  return response.json();
}

async function discordApi(path, token) {
  const response = await fetch(`https://discord.com/api${path}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) throw new Error("No se pudo consultar la API de Discord.");
  return response.json();
}

module.exports = { discordAuthUrl, exchangeCode, discordApi };
