const {Client,GatewayIntentBits,Partials,Collection,Events}=require("discord.js");
const http=require("node:http");
const health={status:"starting",mongo:false,discord:false,startedAt:new Date().toISOString()};
const healthServer=http.createServer((req,res)=>{
  if(req.url==="/health"||req.url==="/"||req.url==="/ready"){
    const ready=health.mongo&&health.discord;
    res.writeHead(200,{"content-type":"application/json; charset=utf-8","cache-control":"no-store"});
    res.end(JSON.stringify({service:"ABG Discord Bot",status:ready?"ready":health.status,mongo:health.mongo,discord:health.discord,startedAt:health.startedAt}));
    return;
  }
  res.writeHead(404,{"content-type":"application/json; charset=utf-8"});
  res.end(JSON.stringify({error:"Not found"}));
});
const healthPort=Number(process.env.PORT)||3000;
healthServer.listen(healthPort,"0.0.0.0",()=>console.log(`Health server escuchando en 0.0.0.0:${healthPort}`));
healthServer.on("error",err=>console.error("Error en health server:",err));
const config=require("./config"); const mongoose=require("mongoose");
const {loadCommands}=require("./handlers/commandHandler");
const {registerInteractionHandler}=require("./handlers/interactionHandler");
const {registerPrefixHandler}=require("./handlers/prefixHandler");
const {registerAutoMod}=require("./modules/automod/engine");
const {registerWelcome}=require("./modules/community/welcomeEngine");
const {registerLevels}=require("./modules/levels/engine");
const {registerGiveaways}=require("./modules/giveaways/engine");
const {registerPolls}=require("./modules/polls/engine");
const {registerReminders}=require("./modules/reminders/engine");
const {registerScheduledMessages}=require("./modules/scheduledMessages/engine");
const {registerBirthdays}=require("./modules/birthdays/engine");
const {registerInvites}=require("./modules/community/invitesEngine");
const {registerAutoRoles}=require("./modules/community/selfRoles");
const {registerTempVoice}=require("./modules/community/tempVoice");
const {registerAutoResponses}=require("./modules/community/autoResponses");
const {registerEventLogs}=require("./modules/admin/eventLogs");
const {registerAntiRaid}=require("./modules/admin/antiRaid");
const {registerAntiNuke}=require("./modules/admin/antiNuke");
const {registerAutomations}=require("./modules/automations/engine");
if(!config.token||!config.clientId||!config.mongoUri){console.error("Faltan DISCORD_TOKEN, DISCORD_CLIENT_ID o MONGODB_URI en .env");process.exit(1);}
const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers,GatewayIntentBits.GuildInvites,GatewayIntentBits.GuildMessages,GatewayIntentBits.GuildModeration,GatewayIntentBits.MessageContent],partials:[Partials.Channel,Partials.GuildMember,Partials.User]});
let shuttingDown=false;
async function shutdown(signal){
 if(shuttingDown)return;shuttingDown=true;
 console.log(`[ABG] ${signal} recibido; cerrando servicios de forma ordenada...`);
 health.status="stopping";health.discord=false;
 try{client.destroy();}catch(e){console.error("Error cerrando Discord:",e.message);}
 try{await mongoose.disconnect();}catch(e){console.error("Error cerrando MongoDB:",e.message);}
 await new Promise(resolve=>healthServer.close(()=>resolve()));
 console.log("[ABG] Cierre completado.");
}
process.once("SIGTERM",()=>shutdown("SIGTERM").finally(()=>process.exit(0)));
process.once("SIGINT",()=>shutdown("SIGINT").finally(()=>process.exit(0)));
process.on("unhandledRejection",error=>console.error("[ABG] Promesa rechazada sin gestionar:",error));
process.on("uncaughtException",error=>{console.error("[ABG] Excepción no capturada:",error);shutdown("uncaughtException").finally(()=>process.exit(1));});
client.commands=new Collection();client.prefix=config.prefix;
(async()=>{await mongoose.connect(config.mongoUri);health.mongo=true;console.log("MongoDB conectado");loadCommands(client);registerInteractionHandler(client);registerPrefixHandler(client);registerAutoMod(client);registerWelcome(client);registerLevels(client);registerGiveaways(client);registerPolls(client);registerReminders(client);registerScheduledMessages(client);registerBirthdays(client);registerInvites(client);registerAutoRoles(client);registerTempVoice(client);registerAutoResponses(client);registerAutomations(client);registerEventLogs(client);registerAntiRaid(client);registerAntiNuke(client);client.once(Events.ClientReady,c=>{health.discord=true;health.status="ready";console.log(`ABG conectado como ${c.user.tag}`);});await client.login(config.token);})().catch(e=>{health.status="error";console.error("Error al iniciar ABG:",e);process.exit(1);});
