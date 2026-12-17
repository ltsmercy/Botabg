const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,default:null,index:true},creatorId:{type:String,required:true,index:true},
 channelId:{type:String,default:null},content:{type:String,required:true,maxlength:1500},
 dueAt:{type:Date,required:true,index:true},recurrence:{type:String,enum:["none","daily","weekly"],default:"none"},
 status:{type:String,enum:["active","cancelled","completed"],default:"active",index:true},
 lastSentAt:{type:Date,default:null},sentCount:{type:Number,default:0}
},{timestamps:true});
schema.index({status:1,dueAt:1});
module.exports=mongoose.models.Reminder||mongoose.model("Reminder",schema);
