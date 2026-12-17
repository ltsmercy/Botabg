const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,unique:true,index:true},
 triggerChannelId:{type:String,required:true},categoryId:{type:String,default:null},
 nameTemplate:{type:String,default:"🔊・{username}"},
 userLimit:{type:Number,default:0,min:0,max:99},enabled:{type:Boolean,default:true}
},{timestamps:true});
module.exports=mongoose.models.TempVoiceConfig||mongoose.model("TempVoiceConfig",schema);
