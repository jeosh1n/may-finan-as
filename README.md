# Mayfinanças 4.0
Aplicativo estático PWA, gratuito, com dados locais. A versão 3.0.2 foi preservada no branch `backup-v3.0.2` (commit 504d1cb947250bd24be1184465b4e540eb98bc03). O site mantém o mesmo endereço, identificador PWA e chave local `ursinho.financeiro.v2`. A versão 4.0 mantém o formato version: 2 e acrescenta campos opcionais que a versão antiga ignora. A cópia local anterior é preservada em `ursinho.financeiro.v2.pre-v4` e pode ser baixada em Ajustes. Nunca publique backups financeiros neste repositório público.

## Recursos
Interface de banco digital, privacidade de valores exibidos, categorias e filtros, agenda, gráficos, metas, temas e cores, exportação CSV, avisos dentro do aplicativo, backup e restauração. As metas não movimentam dinheiro nem entram automaticamente no saldo. Os lançamentos antigos ficam em Sem categoria até serem editados. As parcelas continuam usando valor total da compra e divisão em centavos, como na 3.0.2.

## Compartilhamento de propostas
Ajustes > Despesas compartilhadas gera um link com uma proposta. O destinatário revisa e confirma antes de registrar uma despesa pendente. O fragmento do link contém a descrição, o nome informado e os valores, portanto compartilhe privadamente. Identidade não verificada; sem login, sincronização, notificações em segundo plano ou acesso a dados de terceiros. A confirmação evita duplicidade no mesmo armazenamento.

## Publicação
GitHub Actions publica os arquivos estáticos sem Jekyll. O código executado e mantido nesta versão é `app.js`; o arquivo `app.ts` é a fonte histórica da 3.0.2 (não é compilado no deploy). Para voltar ao visual antigo, restaure os arquivos do branch de backup em um novo commit na main, sem reescrever o histórico. Preserve o mesmo endereço e não limpe os dados do navegador. Campos novos podem não estar visíveis na versão antiga. Faça um backup dos dados antes de qualquer retorno.

## Instalação
Android: Chrome > menu > Instalar aplicativo/Adicionar à tela inicial. iOS: Safari > Compartilhar > Adicionar à Tela de Início. Para atualizar, feche e abra novamente com internet. Não desinstale nem limpe o armazenamento sem backup.
