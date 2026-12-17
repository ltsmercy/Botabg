const mongoose=require('mongoose');
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},
 name:{type:String,required:true,trim:true,lowercase:true,maxlength:32},
 trigger:{type:String,required:true,trim:true,maxlength:100},
 matchType:{type:String,enum:['contains','exact','starts'],default:'contains'},
 response:{type:String,required:true,maxlength:1800},
 channelId:{type:String,default:null},
 cooldownSeconds:{type:Number,default:10,min:0,max:3600},
 enabled:{type:Boolean,default:true},
 createdBy:{type:String,required:true}
},{timestamps:true});
schema.index({guildId:1,name:1},{unique:true});
module.exports=mongoose.models.AutomationRule||mongoose.model('AutomationRule',schema);
