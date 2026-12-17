const {
  ActionRowBuilder, RoleSelectMenuBuilder, StringSelectMenuBuilder,
  EmbedBuilder, PermissionFlagsBits,MessageFlags}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");

async function getConfig(guildId){
  return await GuildConfig.findOne({guildId}) || await GuildConfig.create({guildId});
}
function manageable(role,bot){
  return role && role.id!==role.guild.id && !role.managed &&
    role.position<bot.roles.highest.position;
}
async function setup(i){
  if(!i.memberPermissions.has(PermissionFlagsBits.ManageRoles))
    return i.reply({content:"Necesitas el permiso **Gestionar roles**.",flags:MessageFlags.Ephemeral});
  const menu=new RoleSelectMenuBuilder().setCustomId("roles:save")
    .setPlaceholder("Elige los roles que los miembros podrán obtener")
    .setMinValues(0).setMaxValues(10);
  return i.reply({content:"**Configuración de autoroles**\nSelecciona hasta 10 roles. Los miembros podrán obtenerlos o quitárselos desde el panel público.\n\nEl bot debe tener su rol por encima de cada rol seleccionado.",components:[new ActionRowBuilder().addComponents(menu)],flags:MessageFlags.Ephemeral});
}
async function setupJoin(i){
  if(!i.memberPermissions.has(PermissionFlagsBits.ManageRoles))
    return i.reply({content:"Necesitas el permiso **Gestionar roles**.",flags:MessageFlags.Ephemeral});
  const menu=new RoleSelectMenuBuilder().setCustomId("roles:join-save")
    .setPlaceholder("Elige los roles automáticos al entrar")
    .setMinValues(0).setMaxValues(10);
  return i.reply({content:"**Roles automáticos de ingreso**\nSelecciona hasta 10 roles que se asignarán automáticamente a cada nuevo miembro.",components:[new ActionRowBuilder().addComponents(menu)],flags:MessageFlags.Ephemeral});
}
async function publish(i){
  const c=await GuildConfig.findOne({guildId:i.guild.id});
  const roles=(c?.selfRoles||[]).map(id=>i.guild.roles.cache.get(id)).filter(Boolean);
  const bot=await i.guild.members.fetchMe();
  const valid=roles.filter(r=>manageable(r,bot));
  if(!valid.length)return i.reply({content:"No hay roles autorrole válidos. Configúralos con `/autoroles`.",flags:MessageFlags.Ephemeral});
  const options=valid.slice(0,25).map(r=>({label:r.name.slice(0,100),value:r.id,description:`${r.members.size} miembros · ${r.id}`.slice(0,100)}));
  const menu=new StringSelectMenuBuilder().setCustomId("roles:select")
    .setPlaceholder("Selecciona uno o varios roles").setMinValues(0).setMaxValues(options.length)
    .addOptions(options);
  const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("🎭 Centro de roles")
    .setDescription("Selecciona los roles que quieras tener. Puedes elegir varios a la vez; vuelve a enviar tu selección para actualizar tus roles.")
    .setFooter({text:`${valid.length} roles disponibles`});
  return i.reply({embeds:[embed],components:[new ActionRowBuilder().addComponents(menu)]});
}
async function saveRoles(i,field){
  if(!i.memberPermissions.has(PermissionFlagsBits.ManageRoles))
    return i.reply({content:"No tienes permiso para configurar estos roles.",flags:MessageFlags.Ephemeral});
  const bot=await i.guild.members.fetchMe();
  const ids=[...new Set(i.values)].filter(id=>manageable(i.guild.roles.cache.get(id),bot));
  const c=await getConfig(i.guild.id);c[field]=ids;await c.save();
  return i.update({content:`✅ Se guardaron **${ids.length}** roles.`,components:[],embeds:[]});
}
async function handleComponent(i,client,action){
  if(action==="save")return saveRoles(i,"selfRoles");
  if(action==="join-save")return saveRoles(i,"joinRoleIds");
  if(action==="select"){
    const c=await GuildConfig.findOne({guildId:i.guild.id});
    const allowed=new Set(c?.selfRoles||[]);
    const bot=await i.guild.members.fetchMe();
    const selected=[...new Set(i.values)].filter(id=>allowed.has(id)&&manageable(i.guild.roles.cache.get(id),bot));
    const member=await i.guild.members.fetch(i.user.id);
    const current=(c?.selfRoles||[]).filter(id=>member.roles.cache.has(id));
    const add=selected.filter(id=>!member.roles.cache.has(id));
    const remove=current.filter(id=>!selected.includes(id));
    if(add.length)await member.roles.add(add);
    if(remove.length)await member.roles.remove(remove);
    const names=selected.map(id=>i.guild.roles.cache.get(id)?.name).filter(Boolean);
    return i.reply({content:`✅ Tus roles fueron actualizados.\n${names.length?`**Activos:** ${names.join(", ")}`:"No tienes roles autorrole activos."}`,flags:MessageFlags.Ephemeral});
  }
}
function registerAutoRoles(client){
  client.on("guildMemberAdd",async member=>{
    try{
      const c=await GuildConfig.findOne({guildId:member.guild.id});
      if(!c?.joinRoleIds?.length)return;
      const bot=await member.guild.members.fetchMe();
      const roles=c.joinRoleIds.map(id=>member.guild.roles.cache.get(id)).filter(r=>manageable(r,bot));
      if(roles.length)await member.roles.add(roles,"ABG: roles automáticos de ingreso");
    }catch(e){console.error("[Autoroles] No se pudieron asignar roles de ingreso:",e.message);}
  });
}
module.exports={setup,setupJoin,publish,handleComponent,registerAutoRoles};
