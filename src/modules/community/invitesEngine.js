const {Invite,Referral}=require("../../models/InviteTracking");
const GuildConfig=require("../../models/GuildConfig");
const Wallet=require("../../models/Wallet");

const caches=new Map();
async function fetchSnapshot(guild){
 try{
  const invites=await guild.invites.fetch();
  const snapshot=new Map();
  for(const inv of invites.values()){
   snapshot.set(inv.code,{uses:inv.uses||0,inviterId:inv.inviter?.id||null,maxUses:inv.maxUses||0,expiresAt:inv.expiresAt||null});
  }
  caches.set(guild.id,snapshot);
  const ops=[...snapshot].map(([code,v])=>({updateOne:{filter:{guildId:guild.id,code},update:{$set:{...v,guildId:guild.id,code}},upsert:true}}));
  if(ops.length)await Invite.bulkWrite(ops,{ordered:false});
  return snapshot;
 }catch(e){
  console.warn(`[Invites] No se pudieron leer invitaciones de ${guild.id}: ${e.message}`);
  return null;
 }
}
async function refreshOne(invite){
 const snapshot=caches.get(invite.guild.id)||new Map();
 snapshot.set(invite.code,{uses:invite.uses||0,inviterId:invite.inviter?.id||null,maxUses:invite.maxUses||0,expiresAt:invite.expiresAt||null});
 caches.set(invite.guild.id,snapshot);
 await Invite.findOneAndUpdate({guildId:invite.guild.id,code:invite.code},{$set:{guildId:invite.guild.id,code:invite.code,uses:invite.uses||0,inviterId:invite.inviter?.id||null,maxUses:invite.maxUses||0,expiresAt:invite.expiresAt||null}},{upsert:true}).catch(()=>{});
}
async function handleJoin(member){
 const guild=member.guild;
 const before=caches.get(guild.id);
 // Sin snapshot previo no se puede atribuir con seguridad.
 if(!before){await fetchSnapshot(guild);return null;}
 const after=await fetchSnapshot(guild);
 if(!after)return null;
 const changed=[];
 for(const [code,inv] of after){
  const old=before.get(code);
  if((inv.uses||0)>(old?.uses||0))changed.push({code,...inv});
 }
 // Si hubo varias invitaciones incrementadas simultáneamente, no adivinar.
 if(changed.length!==1)return null;
 const used=changed[0];
 if(!used.inviterId||used.inviterId===member.id)return null;
 const cfg=await GuildConfig.findOne({guildId:guild.id});
 if(!cfg?.invites?.enabled)return null;
 try{
  const created=await Referral.create({guildId:guild.id,inviterId:used.inviterId,inviteeId:member.id,code:used.code});
  const reward=Math.max(0,Math.min(1000000,Number(cfg.invites.rewardCoins)||0));
  if(reward>0){
   await Wallet.findOneAndUpdate({guildId:guild.id,userId:used.inviterId},
    {$setOnInsert:{guildId:guild.id,userId:used.inviterId,balance:100,bank:0},$inc:{balance:reward}},
    {upsert:true,new:true});
  }
  if(cfg.invites.channelId){
   const channel=await guild.channels.fetch(cfg.invites.channelId).catch(()=>null);
   if(channel?.isTextBased()){
    const rewardText=reward>0?` Recompensa: **${reward.toLocaleString("es-CL")} monedas**.`:"";
    await channel.send({content:`🎉 <@${member.id}> se unió con la invitación de <@${used.inviterId}>.${rewardText}`,allowedMentions:{users:[member.id,used.inviterId]} }).catch(()=>{});
   }
  }
  return created;
 }catch(e){
  if(e.code!==11000)console.error("[Invites] Error al registrar referido:",e);
  return null;
 }
}
function registerInvites(client){
 client.once("clientReady",async()=>{
  for(const guild of client.guilds.cache.values())await fetchSnapshot(guild);
 });
 client.on("inviteCreate",refreshOne);
 client.on("inviteDelete",async inv=>{
  const s=caches.get(inv.guild.id);if(s)s.delete(inv.code);
 });
 client.on("guildMemberAdd",member=>handleJoin(member).catch(e=>console.error("[Invites] join:",e)));
}
module.exports={registerInvites,fetchSnapshot,handleJoin};
