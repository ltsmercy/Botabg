const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},name:{type:String,required:true,lowercase:true,trim:true},
 response:{type:String,required:true,maxlength:1900},embed:{type:Boolean,default:false},
 enabled:{type:Boolean,default:true},createdBy:{type:String,required:true},updatedBy:{type:String,default:null}
},{timestamps:true});
schema.index({guildId:1,name:1},{unique:true});
module.exports=mongoose.models.CustomCommand||mongoose.model("CustomCommand",schema);
