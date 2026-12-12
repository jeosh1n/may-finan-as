# Mayfinanças — versão 3.0

Aplicativo web instalável (PWA), em português do Brasil, com a pandinha escolhida pela usuária. O pacote está pronto para hospedagem estática em GitHub Pages. Não é necessário instalar Node.js, compilar arquivos nem contratar hospedagem.

## 1. Publicar gratuitamente pelo GitHub Pages

1. Faça um backup da versão antiga, se já tiver lançamentos: Configurações > Baixar backup. Guarde o JSON fora do GitHub.
2. Extraia o ZIP no computador (botão direito > Extrair tudo). Abra a pasta extraída.
3. Acesse https://github.com/signup e crie uma conta gratuita, caso ainda não possua.
4. Acesse https://github.com/new. Nome do repositório: `mayfinancas`. Selecione **Public** (necessário no GitHub Free) e crie o repositório. Se já publicou a versão antiga, pode usar o mesmo repositório e endereço, em vez de criar outro.
5. No repositório, clique em **Add file > Upload files**. Em um repositório vazio, procure o link **uploading an existing file**.
6. Envie o conteúdo extraído, mantendo `index.html`, `style.css`, `app.js`, `app.ts`, `manifest.webmanifest`, `sw.js`, `.nojekyll` e a pasta `icons/` na raiz. Não envie o ZIP fechado. O `README.md` pode ser enviado junto. Se `.nojekyll` estiver oculto, o aplicativo estático também pode ser publicado sem ele; os outros arquivos e a pasta de ícones são necessários. Se substituir uma versão anterior, use os novos arquivos com os mesmos nomes.
7. Clique em **Commit changes** para salvar os arquivos no branch `main`.
8. Abra **Settings > Pages**. Em **Build and deployment**, selecione **Deploy from a branch**. Em **Branch**, selecione `main` e `/ (root)`, e clique em **Save**.
9. Depois que o GitHub concluir a publicação, volte a **Settings > Pages** e copie o endereço que aparece em **Your site is live at**. Exemplo (não é um link real do aplicativo): `https://SEU-USUARIO.github.io/mayfinancas/`.
10. Abra o link no navegador e teste com valores fictícios antes de cadastrar despesas reais. Envie o link pelo WhatsApp quando o teste estiver concluído.

Documentação oficial: https://docs.github.com/pt/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

O caminho acima usa GitHub Free, repositório público e endereço github.io, sem cobrança de hospedagem dentro dos limites do serviço. Não é necessário comprar domínio.

## 2. Instalar no celular

**Android:** abra o endereço HTTPS publicado no Chrome > menu de três pontos > Instalar e criar atalho / Instalar aplicativo (o nome pode variar). Confirme. Documentação: https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=pt-BR

**iPhone:** abra o endereço publicado no Safari > Compartilhar > Adicionar à Tela de Início > ative Abrir como App da Web se aparecer > Adicionar. O aplicativo web abre a partir do ícone da pandinha. Em versões antigas do sistema, opções e recursos podem variar. Use uma versão atualizada do navegador e do sistema.

O Mayfinanças é um PWA, não um arquivo APK nem um aplicativo nativo da App Store. O mesmo endereço serve para Android e iOS.

## 3. Recursos

- Mês e ano selecionáveis, data de cada lançamento, entradas e saídas únicas, mensais e parceladas, observações.
- Painel 1: total de entradas, total de saídas e saldo previsto (entradas menos todas as saídas, inclusive pendentes).
- Painel 2: total pago e total a pagar. Deslize lateralmente ou toque nas abas/bolinhas. Não há total movimentado, total recebido ou total a receber.
- Marque ou desmarque pagamentos individualmente por mês. Entradas também podem ser marcadas como recebidas sem acrescentar totais ao painel.
- Edite/exclua somente o mês selecionado por padrão. Para séries mensais e parcelas, também há opções explícitas para este mês e os próximos ou todos os meses. Alterar o valor de uma parcela não redistribui as demais. O status de pagamento de cada ocorrência não é alterado pela edição de outros meses.
- Maiores duas despesas em negrito; filtro por entrada, saída e pagamentos pendentes. Contas não pagas com data anterior a hoje são identificadas como vencidas.
- Modo claro/escuro salvo; navegação Início, Lançamentos e Configurações.
- Backup JSON, restauração e compartilhamento via recursos do aparelho. O envio por e-mail é manual: se o compartilhamento de arquivos não estiver disponível, baixe o backup e anexe-o em seu aplicativo de e-mail. Nenhum e-mail é enviado automaticamente.
- Manifesto e service worker para instalação e funcionamento offline após carregamento e cache bem-sucedidos em HTTPS.

## 4. Dados e privacidade

Esta versão não cria contas por e-mail, não sincroniza dados entre aparelhos e não tem servidor de autenticação. Cada navegador/perfil/aparelho mantém seus próprios dados locais (localStorage). Pessoas que usam o mesmo perfil do mesmo navegador podem acessar os mesmos dados. A hospedagem pública contém apenas os arquivos do aplicativo, não as despesas cadastradas localmente. Nunca envie backups, credenciais ou dados reais ao repositório público.

A versão mantém a chave e o formato básico da versão 2 recuperada do Ursinho Financeiro, e aceita backups JSON compatíveis com esse formato. Novas regras de edição por período são acrescentadas; não volte à versão antiga após usar essas regras. Backups de versões anteriores com outro formato podem ser incompatíveis. Exporte o backup antes da atualização, mesmo se usar o mesmo endereço. Se mudar domínio, navegador ou instalação, os dados podem não aparecer automaticamente. Importe um backup compatível pelo menu Configurações. A restauração substitui os dados atuais, após confirmação.

O armazenamento local pode ser apagado pelo navegador, pelo sistema, pela desinstalação ou pela limpeza de dados. Não use como única cópia de suas finanças. Guarde backups regulares em local seguro. O arquivo JSON não é criptografado.

A imagem da pandinha é a fornecida pela usuária, sem redesenho, com ícones redimensionados. Confirme que a licença permite a distribuição pública e uso em aplicativo antes de publicar; o fato de uma imagem estar disponível na internet não garante essa autorização.

## 5. Teste de aceitação antes de usar dados reais

- Cadastre uma entrada mensal de R$ 5.000,00 e saídas mensais de R$ 1.500,00 e R$ 500,00. Cadastre uma compra parcelada de R$ 7.200,00 em 6 parcelas. Verifique total de entradas R$ 5.000,00; saídas R$ 3.200,00; saldo R$ 1.800,00.
- Marque as despesas de R$ 1.500,00 e R$ 500,00 como pagas. No painel 2, confira R$ 2.000,00 pagos e R$ 1.200,00 a pagar. Passe ao mês seguinte: as despesas recorrentes devem estar pendentes e a parcela deve avançar.
- Edite uma despesa escolhendo Somente este mês. Confira que os demais meses não mudaram. Exclua uma parcela somente deste mês e confira a numeração e o valor das próximas.
- Alterne tema, feche e reabra o app. Confira que os dados e o tema foram mantidos.
- Baixe um backup e teste a restauração com dados fictícios. Após abrir o app online, desligue a internet e teste a abertura novamente.
- Realize estes testes no Android e no iPhone antes de compartilhar.

## 6. Validação e tecnologia

TypeScript compilado para JavaScript, HTML, CSS e PWA sem bibliotecas externas. O arquivo `app.js` já está compilado. O código TypeScript acompanha o pacote para futuras alterações. Foi usada uma interface sem React para facilitar a publicação estática sem dependências ou compilação pelo usuário.

O TypeScript compilou sem erros. Testes do JavaScript compilado com DOM e armazenamento simulados passaram para cálculos, pagamentos independentes, edição/exclusão por período, persistência simulada, validação do formato de backup, arredondamento e datas. O ambiente bloqueou a navegação local real no Chromium, portanto o visual final, a interação em navegador real, restauração via interface, service worker/instalação e funcionamento offline ainda precisam de teste em aparelhos reais. O aplicativo ainda não está publicado.
