const {Events,MessageFlags}=require("discord.js");
function registerInteractionHandler(client){client.on(Events.InteractionCreate,async i=>{try{
 if(i.isChatInputCommand()){const c=client.commands.get(i.commandName);if(c)await c.execute(i,client);return;}
 if(i.isStringSelectMenu()||i.isRoleSelectMenu()||i.isChannelSelectMenu()||i.isButton()||i.isModalSubmit()){
  const [ns,action,...rest]=i.customId.split(":");
  if(ns==="verify"&&action==="claim")return require("../modules/community/verification").handleComponent(i);
  if(ns==="help")return require("../modules/general/help").handleHelpComponent(i,client);
  if(ns==="embed"){if(i.isModalSubmit())return require("../modules/tools/embedBuilder").handleModal(i,action,rest[0]);return require("../modules/tools/embedBuilder").handleComponent(i,action,rest[0]);}
  if(ns==="suggest")return require("../modules/community/suggestions").handleComponent(i);
  if(ns==="giveaway"&&action==="join")return require("../modules/giveaways/engine").joinGiveaway(i,rest[0]);
  if(ns==="poll"&&action==="vote")return require("../modules/polls/engine").vote(i,rest[0],Number(rest[1]));
  if(ns==="poll"&&action==="results")return require("../modules/polls/engine").showResults(i,rest[0]);
  if(ns==="reminder"&&(action==="done"||action==="cancel"))return require("../modules/reminders/engine").handleComponent(i,action,rest[0]);
  if(ns==="schedule"&&["pause","resume","cancel"].includes(action))return require("../modules/scheduledMessages/engine").handleComponent(i,action,rest[0]);
  if(ns==="eco")return require("../modules/economy/components").handle(i);
  if(ns==="mod")return require("../modules/moderation/panel").handleComponent(i,client,action,rest);
  if(ns==="auto")return require("../modules/automod/panel").handleComponent(i,client,action,rest);
  if(ns==="welcome")return require("../modules/community/welcomePanel").handleComponent(i,client,action,rest);
  if(ns==="roles")return require("../modules/community/selfRoles").handleComponent(i,client,action,rest);
  if(ns==="invite"){const cmd=require("../commands/community/invitaciones");if(action==="refresh"||action==="panel")return cmd.executeComponent(i,"panel");if(action==="ranking")return cmd.executeComponent(i,"ranking");}
  if(ns==="ticket")return require("../modules/support/tickets").handleComponent(i,client);
  if(ns==="achievements")return require("../commands/community/logros").handleComponent(i);
  if(ns==="profile")return require("../commands/community/perfil").handleComponent(i);
  if(ns==="stats")return require("../commands/community/estadisticas").handleComponent(i);
  if(ns==="tempvoice"&&action!=="save")return require("../modules/community/tempVoice").handleComponent(i,action,rest[0]);
  if(ns==="tempvoice"&&action==="save")return require("../modules/community/tempVoice").handleModal(i,rest[0],rest[1]);
 }
 }catch(e){console.error(e);const p={content:"Ocurrió un error al ejecutar esta acción.",flags:MessageFlags.Ephemeral};if(i.deferred||i.replied)await i.followUp(p).catch(()=>{});else await i.reply(p).catch(()=>{});}});}
module.exports={registerInteractionHandler};
