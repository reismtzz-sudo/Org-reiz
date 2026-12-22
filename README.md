# REIZ Bot
Bot Discord para filas gratuitas 1x1 a 4x4, tickets privados, mediação, avisos, limpeza e logs. Sem apostas ou pagamentos.

## Instalação
1. Crie uma aplicação e bot em https://discord.com/developers/applications . Copie o Application ID e gere o token do bot. Nunca compartilhe o token.
2. No OAuth2 URL Generator, selecione bot e applications.commands. Permissões: Gerenciar canais, Ver canais, Enviar mensagens, Ler histórico, Gerenciar mensagens, Gerenciar cargos (para permissões de canais). Convide ao servidor.
3. Ative modo desenvolvedor no Discord para copiar IDs do servidor, cargos e canal de logs. Crie cargos Equipe e Mediador e um canal de logs privado. O bot precisa ter acesso a ele.
4. Hospede este projeto em um serviço que execute Node.js 22 continuamente. Configure as variáveis de ambiente listadas em .env.example no painel da hospedagem (não publique o token). Comando de instalação: npm install. Comando de inicialização: npm start. Em computador local, exporte as variáveis antes de iniciar; o programa não carrega .env automaticamente.
5. No Discord, use /painel no canal desejado. /aviso e /limpar são comandos de equipe com permissões do Discord.

## Funcionamento
Clique no modo para entrar na fila, clique de novo para sair. Quando lotar, o bot cria canal privado de partida e separa os times. Ticket cria canal privado. Equipe ou mediador podem assumir e encerrar; equipe pode encerrar tickets. O cargo de mediador tem acesso às partidas, mas não aos tickets. Filas ficam em memória e são zeradas quando o bot reinicia. Não há sistema de pagamentos, antispam automático, distribuição automática de mediadores ou salas dentro do jogo. O botão de mediação é manual. Use hospedagem com suporte a processo contínuo; planos gratuitos podem suspender o bot.
