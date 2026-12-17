const fs=require("node:fs"),path=require("node:path");
function walk(dir){let out=[];for(const item of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,item.name);if(item.isDirectory())out=out.concat(walk(full));else if(item.name.endsWith(".js"))out.push(full);}return out;}
function loadCommands(client){const base=path.join(__dirname,"..","commands");for(const file of walk(base)){const command=require(file);command.category=path.basename(path.dirname(file));client.commands.set(command.data.name,command);}console.log(`${client.commands.size} comandos cargados`);}
module.exports={loadCommands,walk};
