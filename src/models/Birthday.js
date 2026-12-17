const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true},
 userId:{type:String,required:true},
 month:{type:Number,required:true,min:1,max:12},
 day:{type:Number,required:true,min:1,max:31},
 publicAnnouncement:{type:Boolean,default:false},
 lastAnnouncedYear:{type:Number,default:null},
 lastRewardYear:{type:Number,default:null}
},{timestamps:true});
schema.index({guildId:1,userId:1},{unique:true});
module.exports=mongoose.models.Birthday||mongoose.model("Birthday",schema);
