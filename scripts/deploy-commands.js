require("dotenv").config();
const fs=require("node:fs");
const path=require("node:path");
const {REST,Routes}=require("discord.js");
function walk(dir){let files=[];for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,entry.name);if(entry.isDirectory())files=files.concat(walk(full));else if(entry.isFile()&&entry.name.endsWith(".js"))files.push(full);}return files;}
async function main(){
 const token=process.env.DISCORD_TOKEN,clientId=process.env.DISCORD_CLIENT_ID;
 if(!token||!clientId)throw new Error("Faltan DISCORD_TOKEN o DISCORD_CLIENT_ID en las variables de entorno.");
 const dir=path.join(__dirname,"..","src","commands");
 const files=walk(dir);
 const commands=files.map(file=>{const mod=require(file);if(!mod.data||typeof mod.data.toJSON!=="function")throw new Error(`Comando inválido: ${path.relative(dir,file)}`);return mod.data.toJSON();});
 const names=commands.map(c=>c.name);const duplicates=names.filter((n,i)=>names.indexOf(n)!==i);
 if(duplicates.length)throw new Error(`Comandos duplicados: ${[...new Set(duplicates)].join(", ")}`);
 if(!names.includes("help"))throw new Error("No se encontró src/commands/general/help.js o no exporta data con nombre help.");
 if(commands.length>100)throw new Error(`Discord permite hasta 100 comandos Slash globales; encontrados: ${commands.length}.`);
 console.log(`Preparando ${commands.length} comandos Slash. /help incluido: sí.`);
 const rest=new REST({version:"10"}).setToken(token);
 await rest.put(Routes.applicationCommands(clientId),{body:commands});
 console.log(`✅ ${commands.length} comandos registrados correctamente. /help ya fue enviado a Discord.`);
}
main().catch(error=>{console.error("❌ Error al registrar comandos:",error);process.exitCode=1;});
