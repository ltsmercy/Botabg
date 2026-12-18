const express = require("express");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const path = require("path");
const GuildConfig = require("../models/GuildConfig");
const LogEntry = require("../models/LogEntry");
const OAuthState = require("../models/OAuthState");
const { t } = require("../config/i18n");
const { discordAuthUrl, exchangeCode, discordApi } = require("./auth");

function createApp(client) {
  const app = express();
  app.set("view engine", "ejs");
  app.set("views", path.join(__dirname, "views"));
  app.use(express.urlencoded({ extended: false, limit: "32kb" }));
  app.use(express.static(path.join(__dirname, "public")));
  app.set("trust proxy", 1);
  app.use(session({
    name: "discord_dashboard.sid",
    secret: process.env.SESSION_SECRET,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      collectionName: "dashboard_sessions",
      ttl: 24 * 60 * 60,
      autoRemove: "native"
    }),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: 24 * 60 * 60 * 1000
    }
  }));

  // Preserve the working MongoDB-backed, one-time OAuth state flow from 0.1.5.
  const allowedRedirectUris = (process.env.DISCORD_CALLBACK_URLS || process.env.DISCORD_CALLBACK_URL || "")
    .split(",").map(value => value.trim()).filter(Boolean);

  function getAllowedRedirectUri(req) {
    const host = req.get("host");
    if (!host) return null;
    const candidate = `${req.protocol}://${host}/auth/discord/callback`;
    return allowedRedirectUris.includes(candidate) ? candidate : null;
  }

  const requireAuth = (req, res, next) => req.session.user ? next() : res.redirect("/");
  const canManage = (guild) => {
    const permissions = BigInt(guild.permissions || "0");
    return (permissions & 0x20n) === 0x20n || (permissions & 0x8n) === 0x8n;
  };
  const asArray = (value) => value == null ? [] : Array.isArray(value) ? value : [value];

  async function getUserGuilds(req) {
    // Discord OAuth2 guild list includes every server the signed-in user belongs to.
    // Authorization is evaluated per guild below, including configured role access.
    return discordApi("/users/@me/guilds", req.session.user.accessToken);
  }

  // Server-side authorization: never trust role selections submitted by the browser.
  async function getGuildAccess(guild, userId) {
    const botGuild = await client.guilds.fetch(guild.id).catch(() => null);
    if (!botGuild) return { botGuild: null, isAdmin: false, isModerator: false };
    const config = await GuildConfig.findOne({ guildId: guild.id }).lean();
    const nativeAdmin = canManage(guild);
    const member = await botGuild.members.fetch(userId).catch(() => null);
    const roleIds = new Set(member ? [...member.roles.cache.keys()] : []);
    const configuredAdmin = (config?.adminRoleIds || []).some(id => roleIds.has(id));
    const configuredModerator = (config?.moderatorRoleIds || []).some(id => roleIds.has(id));
    return {
      botGuild,
      isAdmin: nativeAdmin || configuredAdmin,
      isModerator: nativeAdmin || configuredAdmin || configuredModerator
    };
  }

  async function writeAudit(guildId, userId, event, details) {
    await LogEntry.create({ guildId, userId, event, details });
  }

  function makeBotInvite(guildId) {
    const params = new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID,
      scope: "bot applications.commands",
      permissions: "0",
      guild_id: guildId,
      disable_guild_select: "true"
    });
    return `https://discord.com/oauth2/authorize?${params.toString()}`;
  }

  app.get("/", async (req, res) => {
    const redirectUri = getAllowedRedirectUri(req);
    if (!redirectUri) {
      return res.status(400).send("Esta dirección local no está autorizada para OAuth2. Añádela a DISCORD_CALLBACK_URLS y a Redirects en Discord Developer Portal.");
    }
    const auth = discordAuthUrl(redirectUri);
    try {
      await OAuthState.create({ state: auth.state, redirectUri });
      console.log("[OAuth2] Estado creado y guardado en MongoDB.");
      res.render("index", { user: req.session.user, loginUrl: auth.url });
    } catch (error) {
      console.error("[OAuth2] No se pudo guardar el estado:", error);
      res.status(503).send("No se pudo iniciar OAuth2 porque MongoDB no guardó el estado. Revisa la conexión y vuelve a intentarlo.");
    }
  });

  app.get("/auth/discord/callback", async (req, res, next) => {
    try {
      const state = String(req.query.state || "");
      if (!req.query.code || !state) {
        console.warn("[OAuth2] Callback sin code o state.", {
          hasCode: Boolean(req.query.code), hasState: Boolean(state), host: req.get("host")
        });
        return res.status(400).send("La respuesta de Discord no contiene los datos necesarios. Vuelve a iniciar sesión.");
      }
      const pending = await OAuthState.findOneAndDelete({ state }).lean();
      if (!pending) {
        console.warn("[OAuth2] Estado no encontrado, expirado o ya utilizado en MongoDB.", {
          hasCode: true, hasState: true, host: req.get("host")
        });
        return res.status(400).send("La solicitud OAuth2 expiró o ya fue utilizada. Vuelve al dashboard e inicia sesión nuevamente.");
      }
      const redirectUri = pending.redirectUri;
      if (!redirectUri || !allowedRedirectUris.includes(redirectUri)) {
        return res.status(400).send("La dirección de retorno OAuth2 no está autorizada. Vuelve a iniciar sesión.");
      }
      const token = await exchangeCode(req.query.code, redirectUri);
      const user = await discordApi("/users/@me", token.access_token);
      req.session.user = { id: user.id, username: user.username, avatar: user.avatar, accessToken: token.access_token };
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        res.redirect("/dashboard");
      });
    } catch (error) { next(error); }
  });

  app.post("/logout", (req, res) => req.session.destroy(() => res.redirect("/")));

  app.get("/dashboard", requireAuth, async (req, res, next) => {
    try {
      const guilds = await getUserGuilds(req);
      const enrichedGuilds = await Promise.all(guilds.map(async guild => {
        const botGuild = await client.guilds.fetch(guild.id).catch(() => null);
        if (!botGuild) {
          return canManage(guild) ? { ...guild, botPresent: false, inviteUrl: makeBotInvite(guild.id) } : null;
        }
        const access = await getGuildAccess(guild, req.session.user.id);
        return access.isModerator ? { ...guild, botPresent: true, isAdmin: access.isAdmin, inviteUrl: makeBotInvite(guild.id) } : null;
      }));
      const language = req.session.language || "es";
      res.render("dashboard", { user: req.session.user, guilds: enrichedGuilds.filter(Boolean), language, tr: key => t(language, key) });
    } catch (error) { next(error); }
  });

  app.get("/dashboard/:guildId", requireAuth, async (req, res, next) => {
    try {
      const guilds = await getUserGuilds(req);
      const guild = guilds.find(item => item.id === req.params.guildId);
      if (!guild) return res.status(403).send("No perteneces a este servidor o no tienes acceso.");
      const access = await getGuildAccess(guild, req.session.user.id);
      const botGuild = access.botGuild;
      if (!botGuild) return res.status(409).send("Primero debes invitar el bot a este servidor. Vuelve al panel y utiliza el enlace de invitación.");
      if (!access.isModerator) return res.status(403).send("No tienes un rol administrador o moderador configurado para este servidor.");
      const config = await GuildConfig.findOneAndUpdate(
        { guildId: guild.id }, { $setOnInsert: { guildId: guild.id } }, { upsert: true, new: true }
      );
      const channels = await botGuild.channels.fetch();
      const roles = await botGuild.roles.fetch();
      const logs = await LogEntry.find({ guildId: guild.id }).sort({ createdAt: -1 }).limit(20).lean();
      const language = config.language || "es";
      res.render("guild", {
        user: req.session.user, guild, config, logs,
        isAdmin: access.isAdmin, isModerator: access.isModerator,
        channels: [...channels.values()].filter(c => c && c.isTextBased() && c.guild),
        roles: [...roles.values()].filter(r => r && !r.managed && r.id !== guild.id),
        language, tr: key => t(language, key)
      });
    } catch (error) { next(error); }
  });

  app.post("/dashboard/:guildId/settings", requireAuth, async (req, res, next) => {
    try {
      const guilds = await getUserGuilds(req);
      const guild = guilds.find(item => item.id === req.params.guildId);
      if (!guild) return res.status(403).send("No perteneces a este servidor o no tienes acceso.");
      const access = await getGuildAccess(guild, req.session.user.id);
      const botGuild = access.botGuild;
      if (!botGuild) return res.status(409).send("El bot no está en este servidor.");
      if (!access.isAdmin) return res.status(403).send("Solo los administradores del servidor o los roles administradores configurados pueden guardar cambios.");
      const language = ["es", "en", "it"].includes(req.body.language) ? req.body.language : "es";
      const logChannelId = req.body.logChannelId || null;
      if (logChannelId) {
        const channel = await botGuild.channels.fetch(logChannelId).catch(() => null);
        if (!channel || !channel.isTextBased() || channel.guildId !== guild.id) {
          return res.status(400).send("Canal de logs no válido para este servidor.");
        }
      }

      const roles = await botGuild.roles.fetch();
      const validRoleIds = new Set([...roles.values()]
        .filter(role => role && !role.managed && role.id !== guild.id).map(role => role.id));
      const cleanRoleIds = value => [...new Set(asArray(value).filter(id => validRoleIds.has(id)))];
      const channels = await botGuild.channels.fetch();
      const validChannelIds = new Set([...channels.values()]
        .filter(channel => channel && channel.isTextBased() && channel.guildId === guild.id).map(channel => channel.id));
      const cleanChannelIds = value => [...new Set(asArray(value).filter(id => validChannelIds.has(id)))];

      const adminRoleIds = cleanRoleIds(req.body.adminRoleIds);
      const moderatorRoleIds = cleanRoleIds(req.body.moderatorRoleIds);
      await GuildConfig.findOneAndUpdate({ guildId: guild.id }, {
        language,
        logChannelId,
        adminRoleIds,
        moderatorRoleIds,
        selectedRoleIds: cleanRoleIds(req.body.roleIds),
        selectedChannelIds: cleanChannelIds(req.body.channelIds),
        updatedBy: req.session.user.id
      }, { upsert: true, new: true, runValidators: true });
      await writeAudit(guild.id, req.session.user.id, "dashboard_settings_updated",
        `Configuración actualizada por ${req.session.user.username}. Idioma: ${language}; canal de logs: ${logChannelId || "desactivado"}; roles administradores: ${adminRoleIds.length}; roles moderadores: ${moderatorRoleIds.length}; otros roles: ${cleanRoleIds(req.body.roleIds).length}; canales: ${cleanChannelIds(req.body.channelIds).length}.`);
      res.redirect(`/dashboard/${guild.id}?saved=1`);
    } catch (error) { next(error); }
  });

  app.use((error, req, res, next) => {
    console.error("[Dashboard]", error);
    res.status(500).send("Ocurrió un error interno. Revisa los registros del servidor.");
  });
  return app;
}
module.exports = { createApp };
