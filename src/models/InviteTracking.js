const mongoose=require("mongoose");
const inviteSchema=new mongoose.Schema({
 guildId:{type:String,required:true},code:{type:String,required:true},
 inviterId:{type:String,default:null},uses:{type:Number,default:0},
 maxUses:{type:Number,default:0},expiresAt:{type:Date,default:null}
},{timestamps:true});
inviteSchema.index({guildId:1,code:1},{unique:true});
const referralSchema=new mongoose.Schema({
 guildId:{type:String,required:true},inviterId:{type:String,required:true},
 inviteeId:{type:String,required:true},code:{type:String,default:null},
 joinedAt:{type:Date,default:Date.now}
},{timestamps:true});
referralSchema.index({guildId:1,inviteeId:1},{unique:true});
referralSchema.index({guildId:1,inviterId:1});
module.exports={
 Invite:mongoose.models.TrackedInvite||mongoose.model("TrackedInvite",inviteSchema),
 Referral:mongoose.models.InviteReferral||mongoose.model("InviteReferral",referralSchema)
};
