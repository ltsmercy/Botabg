const mongoose=require('mongoose');
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},ownerId:{type:String,required:true,index:true},
 title:{type:String,default:''},description:{type:String,required:true},color:{type:String,default:'#5865F2'},imageUrl:{type:String,default:''},footer:{type:String,default:''},
 expiresAt:{type:Date,required:true,index:{expires:0}}
},{timestamps:true});
module.exports=mongoose.models.EmbedDraft||mongoose.model('EmbedDraft',schema);
