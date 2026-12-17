const Wallet=require("../../models/Wallet");
const DAILY=500;
const {evaluate}=require("../achievements/engine");
async function wallet(guildId,userId){return Wallet.findOneAndUpdate({guildId,userId},{$setOnInsert:{guildId,userId,balance:100,bank:0,inventory:[]}},{upsert:true,new:true,setDefaultsOnInsert:true});}
function remaining(date,ms){return Math.max(0,ms-(Date.now()-new Date(date).getTime()));}
function fmt(ms){const h=Math.floor(ms/3600000),m=Math.ceil((ms%3600000)/60000);return h?`${h}h ${m}m`:`${m} min`;}
async function daily(g,u){const w=await wallet(g,u);const wait=86400000;if(w.lastDaily&&remaining(w.lastDaily,wait)>0)return {ok:false,wait:fmt(remaining(w.lastDaily,wait)),w};w.balance+=DAILY;w.lastDaily=new Date();await w.save();await evaluate(g,u).catch(e=>console.error("[Achievements]",e));return {ok:true,amount:DAILY,w};}
async function work(g,u){const w=await wallet(g,u);const wait=3600000;if(w.lastWork&&remaining(w.lastWork,wait)>0)return {ok:false,wait:fmt(remaining(w.lastWork,wait)),w};const amount=Math.floor(Math.random()*151)+100;w.balance+=amount;w.lastWork=new Date();await w.save();await evaluate(g,u).catch(e=>console.error("[Achievements]",e));return {ok:true,amount,w};}
module.exports={wallet,daily,work,fmt};
