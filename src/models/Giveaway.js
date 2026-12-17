const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},channelId:{type:String,required:true},
 messageId:{type:String,required:true,unique:true},hostId:{type:String,required:true},
 prize:{type:String,required:true},winnersCount:{type:Number,default:1,min:1,max:20},
 endsAt:{type:Date,required:true,index:true},participants:{type:[String],default:[]},
 status:{type:String,enum:["active","ended"],default:"active",index:true},
 winners:{type:[String],default:[]},endedAt:{type:Date,default:null}
},{timestamps:true});
schema.index({status:1,endsAt:1});
module.exports=mongoose.models.Giveaway||mongoose.model("Giveaway",schema);
