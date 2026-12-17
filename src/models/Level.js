const mongoose=require('mongoose');
const schema=new mongoose.Schema({
 guildId:{type:String,required:true},userId:{type:String,required:true},xp:{type:Number,default:0,min:0},messages:{type:Number,default:0},level:{type:Number,default:0},lastMessageAt:{type:Date,default:null}
},{timestamps:true});
schema.index({guildId:1,userId:1},{unique:true});
schema.index({guildId:1,xp:-1});
module.exports=mongoose.models.Level||mongoose.model('Level',schema);
