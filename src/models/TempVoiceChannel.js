const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},channelId:{type:String,required:true,unique:true},
 ownerId:{type:String,required:true,index:true},locked:{type:Boolean,default:false}
},{timestamps:true});
schema.index({guildId:1,ownerId:1});
module.exports=mongoose.models.TempVoiceChannel||mongoose.model("TempVoiceChannel",schema);
