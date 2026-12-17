const mongoose=require("mongoose");
const schema=new mongoose.Schema({guildId:{type:String,required:true,index:true},channelId:{type:String,required:true,unique:true},openerId:{type:String,required:true,index:true},claimedBy:{type:String,default:null},status:{type:String,enum:["open","closed"],default:"open"},subject:{type:String,default:"Sin motivo indicado"},createdAt:{type:Date,default:Date.now},closedAt:{type:Date,default:null}},{timestamps:true});
module.exports=mongoose.models.Ticket||mongoose.model("Ticket",schema);
