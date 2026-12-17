require("dotenv").config();
module.exports={token:process.env.DISCORD_TOKEN,clientId:process.env.DISCORD_CLIENT_ID,mongoUri:process.env.MONGODB_URI,prefix:"!",defaultLocale:"es"};
