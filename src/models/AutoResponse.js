const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},name:{type:String,required:true,lowercase:true,trim:true},
 trigger:{type:String,required:true,trim:true,maxlength:100},matchType:{type:String,enum:["contains","exact","starts"],default:"contains"},
 response:{type:String,required:true,maxlength:1800},channelIds:{type:[String],default:[]},
 cooldownSeconds:{type:Number,default:10,min:0,max:3600},enabled:{type:Boolean,default:true},
 createdBy:{type:String,required:true}
},{timestamps:true});
schema.index({guildId:1,name:1},{unique:true});
module.exports=mongoose.models.AutoResponse||mongoose.model("AutoResponse",schema);
