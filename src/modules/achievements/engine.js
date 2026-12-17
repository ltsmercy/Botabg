const Achievement=require("../../models/Achievement");
const Level=require("../../models/Level");
const Wallet=require("../../models/Wallet");
const DEFINITIONS=[
 {key:"first_message",name:"¡Hola, comunidad!",description:"Envía tu primer mensaje.",test:({level})=>(level?.messages||0)>=1},
 {key:"chat_100",name:"Conversador",description:"Alcanza 100 mensajes.",test:({level})=>(level?.messages||0)>=100},
 {key:"chat_1000",name:"Leyenda del chat",description:"Alcanza 1.000 mensajes.",test:({level})=>(level?.messages||0)>=1000},
 {key:"level_5",name:"En ascenso",description:"Alcanza el nivel 5.",test:({level})=>(level?.level||0)>=5},
 {key:"level_10",name:"Veterano",description:"Alcanza el nivel 10.",test:({level})=>(level?.level||0)>=10},
 {key:"first_purchase",name:"Primer comprador",description:"Compra tu primer artículo.",test:({wallet})=>(wallet?.inventory||[]).length>=1},
 {key:"wealth_5000",name:"Ahorrador",description:"Acumula 5.000 monedas entre cartera y banco.",test:({wallet})=>(wallet?.balance||0)+(wallet?.bank||0)>=5000},
 {key:"wealth_25000",name:"Magnate",description:"Acumula 25.000 monedas entre cartera y banco.",test:({wallet})=>(wallet?.balance||0)+(wallet?.bank||0)>=25000}
];
async function evaluate(guildId,userId){
 const [level,wallet,owned]=await Promise.all([
  Level.findOne({guildId,userId}).lean(),Wallet.findOne({guildId,userId}).lean(),
  Achievement.find({guildId,userId}).distinct("key")
 ]);
 const known=new Set(owned),newOnes=DEFINITIONS.filter(d=>!known.has(d.key)&&d.test({level,wallet}));
 if(newOnes.length){
  try{await Achievement.insertMany(newOnes.map(d=>({guildId,userId,key:d.key})),{ordered:false});}
  catch(e){if(e.code!==11000&&e.name!=="BulkWriteError")throw e;}
 }
 return newOnes;
}
async function list(guildId,userId){
 const rows=await Achievement.find({guildId,userId}).sort({unlockedAt:1}).lean();
 const unlocked=new Set(rows.map(x=>x.key));
 return {definitions:DEFINITIONS,rows,unlocked,progress:{
  messages:(await Level.findOne({guildId,userId}).select("messages level").lean())||{messages:0,level:0},
  wallet:(await Wallet.findOne({guildId,userId}).select("balance bank inventory").lean())||{balance:0,bank:0,inventory:[]}
 }};
}
module.exports={evaluate,list,DEFINITIONS};
