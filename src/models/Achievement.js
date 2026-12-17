const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},userId:{type:String,required:true,index:true},
 key:{type:String,required:true},unlockedAt:{type:Date,default:Date.now}
},{timestamps:true});
schema.index({guildId:1,userId:1,key:1},{unique:true});
module.exports=mongoose.models.Achievement||mongoose.model("Achievement",schema);
