import {Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, PermissionFlagsBits as P, ChannelType as T, ActionRowBuilder, ButtonBuilder, ButtonStyle as B, EmbedBuilder, OverwriteType} from 'discord.js';
const {DISCORD_TOKEN:TOKEN,CLIENT_ID,GUILD_ID,STAFF_ROLE_ID,MEDIATOR_ROLE_ID,LOG_CHANNEL_ID}=process.env;
if(!TOKEN||!CLIENT_ID||!GUILD_ID||!STAFF_ROLE_ID||!MEDIATOR_ROLE_ID) throw Error('Configure as variáveis do .env.example no ambiente.');
const client=new Client({intents:[GatewayIntentBits.Guilds]});
const cmd=(name,desc)=>new SlashCommandBuilder().setName(name).setDescription(desc);
const commands=[cmd('painel','Publicar painel de filas e tickets').setDefaultMemberPermissions(P.ManageGuild),cmd('aviso','Enviar aviso da equipe').addStringOption(o=>o.setName('texto').setDescription('Mensagem').setRequired(true)).setDefaultMemberPermissions(P.ManageMessages),cmd('limpar','Limpar mensagens recentes').addIntegerOption(o=>o.setName('quantidade').setDescription('De 1 a 100').setMinValue(1).setMaxValue(100).setRequired(true)).setDefaultMemberPermissions(P.ManageMessages)].map(c=>c.toJSON());
const row=(...buttons)=>new ActionRowBuilder().addComponents(...buttons);
const btn=(id,label,style=B.Secondary)=>new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
const modes=['1x1','2x2','3x3','4x4'];
const queues=new Map(); const locks=new Set();
const has=(i,role)=>i.member?.roles?.cache?.has(role)||i.memberPermissions?.has(P.Administrator);
const staff=i=>has(i,STAFF_ROLE_ID); const mediator=i=>has(i,MEDIATOR_ROLE_ID)||staff(i);
async function log(g,msg){try{const c=await g.channels.fetch(LOG_CHANNEL_ID);if(c?.isTextBased())await c.send({content:msg,allowedMentions:{parse:[]}})}catch{}}
function overwrites(g,users=[],role=STAFF_ROLE_ID){return [{id:g.id,deny:[P.ViewChannel]},{id:STAFF_ROLE_ID,allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory]},...(role!==STAFF_ROLE_ID?[{id:role,allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory]}]:[]),...users.map(id=>({id,allow:[P.ViewChannel,P.SendMessages,P.ReadMessageHistory]}))];}
async function respond(i,msg){if(i.deferred||i.replied)return i.followUp({content:msg,ephemeral:true});return i.reply({content:msg,ephemeral:true});}
client.once('ready',async()=>{console.log('Online:',client.user.tag);await new REST({version:'10'}).setToken(TOKEN).put(Routes.applicationGuildCommands(CLIENT_ID,GUILD_ID),{body:commands});console.log('Comandos registrados');});
client.on('interactionCreate',async i=>{if(!i.guild||i.guildId!==GUILD_ID)return;try{
if(i.isChatInputCommand()){
 if(i.commandName==='painel'){if(!i.memberPermissions.has(P.ManageGuild))return respond(i,'Sem permissão.');await i.channel.send({embeds:[new EmbedBuilder().setTitle('REIZ | Central').setDescription('Entre em uma fila gratuita ou abra um ticket.').setColor(0x5865f2)],components:[row(...modes.map(m=>btn('q:'+m,m,B.Primary))),row(btn('ticket','Abrir ticket',B.Success))]});return respond(i,'Painel publicado.');}
 if(i.commandName==='aviso'){if(!i.memberPermissions.has(P.ManageMessages))return respond(i,'Sem permissão.');await i.channel.send({content:i.options.getString('texto'),allowedMentions:{parse:[]}});return respond(i,'Aviso enviado.');}
 if(i.commandName==='limpar'){if(!i.memberPermissions.has(P.ManageMessages))return respond(i,'Sem permissão.');const n=i.options.getInteger('quantidade');const deleted=await i.channel.bulkDelete(n,true);return respond(i,`Apagadas: ${deleted.size}. Mensagens antigas não são apagadas.`);}
}
if(!i.isButton())return;
const id=i.customId;
if(id.startsWith('q:')){const mode=id.slice(2);if(!modes.includes(mode))return;const key=i.guildId+':'+i.channelId+':'+mode;const q=queues.get(key)||[];const pos=q.indexOf(i.user.id);if(pos>=0){q.splice(pos,1);return respond(i,'Você saiu da fila.');}q.push(i.user.id);queues.set(key,q);const [a,b]=mode.split('x').map(Number);if(q.length<a+b)return respond(i,`Na fila ${mode}: ${q.length}/${a+b}. Clique novamente para sair.`);
 const players=q.splice(0,a+b);await i.deferReply({ephemeral:true});try{const ch=await i.guild.channels.create({name:`partida-${mode}-${Date.now().toString().slice(-5)}`,type:T.GuildText,permissionOverwrites:overwrites(i.guild,players,MEDIATOR_ROLE_ID)});await ch.send({content:`Partida ${mode}\nTime A: ${players.slice(0,a).map(x=>`<@${x}>`).join(' ')}\nTime B: ${players.slice(a).map(x=>`<@${x}>`).join(' ')}\n<@&${MEDIATOR_ROLE_ID}>`,components:[row(btn('claim','Assumir mediação',B.Primary),btn('close','Encerrar',B.Danger))],allowedMentions:{users:players,roles:[MEDIATOR_ROLE_ID]}});await log(i.guild,`Partida criada: ${ch.name}`);return i.editReply(`Partida criada: ${ch}`);}catch(e){q.unshift(...players);throw e;}}
if(id==='ticket'){const key='ticket:'+i.guildId+':'+i.user.id;if(locks.has(key))return respond(i,'Aguarde.');locks.add(key);try{await i.deferReply({ephemeral:true});const name='ticket-'+i.user.id;const channels=await i.guild.channels.fetch();const existing=channels.find(c=>c?.name===name);if(existing)return i.editReply(`Seu ticket já está aberto: ${existing}`);const ch=await i.guild.channels.create({name,type:T.GuildText,permissionOverwrites:overwrites(i.guild,[i.user.id])});await ch.send({content:`<@${i.user.id}> descreva seu problema.`,components:[row(btn('claim','Assumir ticket',B.Primary),btn('close','Fechar ticket',B.Danger))]});await log(i.guild,`Ticket aberto: ${ch.name}`);return i.editReply(`Ticket criado: ${ch}`);}finally{locks.delete(key);}}
if(id==='claim'){if(!mediator(i))return respond(i,'Só a equipe pode assumir.');await i.channel.send({content:`<@${i.user.id}> assumiu o atendimento.`,allowedMentions:{parse:[]}});return respond(i,'Atendimento assumido.');}
if(id==='close'){if(!mediator(i))return respond(i,'Só a equipe pode encerrar.');if(!/^(ticket-|partida-)/.test(i.channel.name))return;await i.deferReply({ephemeral:true});await log(i.guild,`Canal encerrado: ${i.channel.name} por ${i.user.tag}`);await i.editReply('Encerrando canal.');await i.channel.delete();}
}catch(e){console.error(e);try{await respond(i,'Não foi possível concluir. Confira as permissões do bot e os IDs configurados.');}catch{}}});
client.login(TOKEN);
