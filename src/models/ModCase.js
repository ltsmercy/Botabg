const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},caseId:{type:Number,required:true},
 userId:{type:String,required:true,index:true},moderatorId:{type:String,required:true},
 action:{type:String,required:true,enum:["ban","kick","timeout","untimeout","warn","warnings_clear"]},
 reason:{type:String,default:"Sin motivo especificado",maxlength:1000},
 durationMinutes:{type:Number,default:null},active:{type:Boolean,default:true},
 metadata:{type:mongoose.Schema.Types.Mixed,default:{}}
},{timestamps:true});
schema.index({guildId:1,caseId:1},{unique:true});
schema.index({guildId:1,userId:1,createdAt:-1});
module.exports=mongoose.models.ModCase||mongoose.model("ModCase",schema);
