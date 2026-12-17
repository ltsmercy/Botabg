const mongoose=require("mongoose");
const schema=new mongoose.Schema({guildId:{type:String,required:true,unique:true},value:{type:Number,default:0}});
module.exports=mongoose.models.ModCaseCounter||mongoose.model("ModCaseCounter",schema);
