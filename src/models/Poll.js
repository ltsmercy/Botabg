const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},channelId:{type:String,required:true},
 messageId:{type:String,required:true,unique:true},creatorId:{type:String,required:true},
 question:{type:String,required:true},options:{type:[String],required:true},
 votes:{type:Map,of:String,default:{}},anonymous:{type:Boolean,default:false},allowChange:{type:Boolean,default:true},endsAt:{type:Date,default:null},
 status:{type:String,enum:["active","closed"],default:"active",index:true},closedAt:{type:Date,default:null}
},{timestamps:true});
module.exports=mongoose.models.Poll||mongoose.model("Poll",schema);
