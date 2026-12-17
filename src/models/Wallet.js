const mongoose=require("mongoose");
const schema=new mongoose.Schema({guildId:{type:String,required:true},userId:{type:String,required:true},balance:{type:Number,default:100,min:0},bank:{type:Number,default:0,min:0},lastDaily:{type:Date,default:null},lastWork:{type:Date,default:null},inventory:{type:[{itemId:String,name:String,price:Number,purchasedAt:{type:Date,default:Date.now}}],default:[]}}, {timestamps:true});
schema.index({guildId:1,userId:1},{unique:true});
module.exports=mongoose.models.Wallet||mongoose.model("Wallet",schema);
