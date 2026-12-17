const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder,MessageFlags} = require("discord.js");

const descriptions = {
  es: { command: "Añade o retira un rol a un miembro", add: "Añade un rol al miembro", remove: "Retira un rol del miembro", user: "Miembro objetivo", role: "Rol que se administrará", reason: "Motivo de la modificación" },
  "en-US": { command: "Add or remove a role from a member", add: "Add a role to the member", remove: "Remove a role from the member", user: "Target member", role: "Role to manage", reason: "Reason for the change" },
  it: { command: "Aggiunge o rimuove un ruolo da un membro", add: "Aggiunge un ruolo al membro", remove: "Rimuove un ruolo dal membro", user: "Membro interessato", role: "Ruolo da gestire", reason: "Motivo della modifica" }
};
const d = descriptions.es;
const data = new SlashCommandBuilder()
  .setName("role")
  .setDescription(d.command)
  .setDescriptionLocalizations({ "en-US": descriptions["en-US"].command, it: descriptions.it.command })
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  .addSubcommand(s => s.setName("add").setDescription(d.add).setDescriptionLocalizations({"en-US":descriptions["en-US"].add,it:descriptions.it.add})
    .addUserOption(o=>o.setName("usuario").setDescription(d.user).setDescriptionLocalizations({"en-US":descriptions["en-US"].user,it:descriptions.it.user}).setRequired(true))
    .addRoleOption(o=>o.setName("rol").setDescription(d.role).setDescriptionLocalizations({"en-US":descriptions["en-US"].role,it:descriptions.it.role}).setRequired(true))
    .addStringOption(o=>o.setName("motivo").setDescription(d.reason).setDescriptionLocalizations({"en-US":descriptions["en-US"].reason,it:descriptions.it.reason})))
  .addSubcommand(s => s.setName("remove").setDescription(d.remove).setDescriptionLocalizations({"en-US":descriptions["en-US"].remove,it:descriptions.it.remove})
    .addUserOption(o=>o.setName("usuario").setDescription(d.user).setDescriptionLocalizations({"en-US":descriptions["en-US"].user,it:descriptions.it.user}).setRequired(true))
    .addRoleOption(o=>o.setName("rol").setDescription(d.role).setDescriptionLocalizations({"en-US":descriptions["en-US"].role,it:descriptions.it.role}).setRequired(true))
    .addStringOption(o=>o.setName("motivo").setDescription(d.reason).setDescriptionLocalizations({"en-US":descriptions["en-US"].reason,it:descriptions.it.reason})));

module.exports = { data, async execute(i) {
  if (!i.inGuild()) return i.reply({content:"Este comando solo se puede usar en un servidor.",flags:MessageFlags.Ephemeral});
  if (!i.memberPermissions?.has(PermissionFlagsBits.ManageRoles)) return i.reply({content:"No tienes permiso para administrar roles.",flags:MessageFlags.Ephemeral});
  const sub=i.options.getSubcommand(), targetUser=i.options.getUser("usuario"), role=i.options.getRole("rol");
  const target=await i.guild.members.fetch(targetUser.id).catch(()=>null);
  if(!target) return i.reply({content:"No encontré al miembro en este servidor.",flags:MessageFlags.Ephemeral});
  const bot=await i.guild.members.fetchMe();
  if(role.id===i.guild.id || role.managed) return i.reply({content:"No puedes administrar @everyone ni roles administrados por integraciones.",flags:MessageFlags.Ephemeral});
  if(role.position>=bot.roles.highest.position) return i.reply({content:"Mi rol más alto debe estar por encima del rol seleccionado.",flags:MessageFlags.Ephemeral});
  const actor=await i.guild.members.fetch(i.user.id).catch(()=>null);
  if(i.guild.ownerId!==i.user.id && actor && role.position>=actor.roles.highest.position) return i.reply({content:"No puedes administrar un rol igual o superior a tu rol más alto.",flags:MessageFlags.Ephemeral});
  if(i.guild.ownerId!==i.user.id && target.id!==i.user.id && actor && target.roles.highest.position>=actor.roles.highest.position) return i.reply({content:"No puedes modificar a un miembro con un rol igual o superior al tuyo.",flags:MessageFlags.Ephemeral});
  const reason=(i.options.getString("motivo")||`Acción ejecutada por ${i.user.tag}`).slice(0,480);
  const has=target.roles.cache.has(role.id);
  if(sub==="add" && has) return i.reply({content:`${target.user.tag} ya tiene el rol ${role.name}.`,flags:MessageFlags.Ephemeral});
  if(sub==="remove" && !has) return i.reply({content:`${target.user.tag} no tiene el rol ${role.name}.`,flags:MessageFlags.Ephemeral});
  try {
    if(sub==="add") await target.roles.add(role,reason); else await target.roles.remove(role,reason);
    const embed=new EmbedBuilder().setColor(sub==="add"?0x2ecc71:0xe67e22).setTitle(sub==="add"?"Rol añadido":"Rol retirado")
      .setDescription(`**Miembro:** ${target}\n**Rol:** ${role}\n**Responsable:** ${i.user}\n**Motivo:** ${reason}`)
      .setTimestamp();
    return i.reply({embeds:[embed]});
  } catch(error) { console.error("[role]",error); return i.reply({content:"No pude modificar el rol. Revisa mis permisos y la jerarquía de roles.",flags:MessageFlags.Ephemeral}); }
}};
