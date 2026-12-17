const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 guildId:{type:String,required:true,index:true},
 channelId:{type:String,required:true},
 messageId:{type:String,required:true},
 authorId:{type:String,required:true,index:true},
 content:{type:String,required:true,maxlength:1800},
 status:{type:String,enum:["pending","approved","rejected","implemented"],default:"pending",index:true},
 upvotes:{type:[String],default:[]},
 downvotes:{type:[String],default:[]},
 reviewedBy:{type:String,default:null},
 reviewReason:{type:String,default:null}
},{timestamps:true});
schema.index({guildId:1,messageId:1},{unique:true});
schema.index({guildId:1,status:1,createdAt:-1});
module.exports=mongoose.models.Suggestion||mongoose.model("Suggestion",schema);
