const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},channelId:{type:String,required:true},
 creatorId:{type:String,required:true,index:true},content:{type:String,required:true,maxlength:1900},
 nextRunAt:{type:Date,required:true,index:true},recurrence:{type:String,enum:["none","daily","weekly"],default:"none"},
 status:{type:String,enum:["active","paused","cancelled","completed"],default:"active",index:true},
 lastSentAt:{type:Date,default:null},sentCount:{type:Number,default:0}
},{timestamps:true});
schema.index({status:1,nextRunAt:1});
module.exports=mongoose.models.ScheduledMessage||mongoose.model("ScheduledMessage",schema);
