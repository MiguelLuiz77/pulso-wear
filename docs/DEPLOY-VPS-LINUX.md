# Executar a PULSO° em um VPS Linux

Este guia mantém o site e o agente no repositório atual. A Vercel não precisa ser removida nem alterada. O VPS executa uma instância Node.js persistente atrás de um proxy HTTPS.

## Limites atuais da memória

Não há banco de dados nem gravação de conversas em arquivo. Catálogo e regras comerciais ficam nos JSON versionados. O pedido em andamento e a deduplicação do webhook ficam na memória do processo: o pedido expira em 30 minutos e o identificador de evento em 24 horas. Com um único processo no VPS, as mensagens da conversa funcionam enquanto o processo está ativo; reiniciar ou atualizar o serviço limpa essa memória. O cliente precisará repetir os dados do pedido após uma reinicialização. Não configure múltiplas instâncias se quiser evitar sessões divergentes.

Na Vercel, funções atendem invocações e podem reutilizar ou encerrar instâncias; por isso, memória em processo também não é persistente ou compartilhada lá. Não use a Vercel como armazenamento de sessão.

## Requisitos

- VPS Ubuntu/Debian com Node.js 24 LTS, `git`, `curl`, `sudo` e acesso SSH.
- Um subdomínio (por exemplo, `agente.seudominio.com`) cujo registro A/AAAA aponte para o IP público do VPS; liberar as portas TCP 80 e 443. Use um subdomínio para deixar o domínio atual do site na Vercel.
- Um endereço de e-mail e conta Meta Developer/WhatsApp Cloud API para receber e responder mensagens reais.
- Para IA sem cobrança por chamada: Ollama instalado no mesmo VPS, com um modelo local baixado. O modelo precisa caber na memória/CPU disponíveis. O software/modelo pode ser gratuito; o VPS, energia, domínio e tráfego não são necessariamente gratuitos.

Node.js 24 é a linha LTS indicada para produção na data desta revisão. Confirme a versão instalada com `node --version` e `npm --version`.

## Instalação da aplicação

Os comandos abaixo partem de uma máquina Ubuntu/Debian recém-preparada e de um usuário com `sudo`. Ajuste o domínio e o endereço Git se o repositório mudar.

```bash
sudo apt update
sudo apt install -y git curl ca-certificates
curl -fsSL https://deb.nodesource.com/setup_24.x -o /tmp/nodesource_setup.sh
sudo -E bash /tmp/nodesource_setup.sh
sudo apt install -y nodejs
node --version   # confirme Node.js 24.x LTS
npm --version
sudo npm install --global pnpm@11.25.0
pnpm --version

sudo useradd --system --create-home --home-dir /srv/pulso --shell /usr/sbin/nologin pulso
sudo install -d -o pulso -g pulso /srv/pulso
sudo -u pulso git clone https://github.com/MiguelLuiz77/pulso-wear.git /srv/pulso/app
cd /srv/pulso/app
sudo -u pulso pnpm install --frozen-lockfile
```

Se `useradd` informar que o usuário já existe, confira-o com `id pulso` e prossiga sem recriá-lo. Use a mesma versão de `pnpm` mostrada por `pnpm --version` no computador usado para atualizar o repositório e mantenha `--frozen-lockfile`.

## Segredos do servidor

Crie o arquivo fora do repositório, com permissão restrita. Preencha os valores somente depois de obtê-los na Meta. O exemplo não contém credenciais reais.

```bash
sudo install -d -m 0750 -o root -g pulso /etc/pulso
sudo touch /etc/pulso/pulso.env
sudo chown root:pulso /etc/pulso/pulso.env
sudo chmod 0640 /etc/pulso/pulso.env
sudoedit /etc/pulso/pulso.env
```

Conteúdo esperado (substitua os campos entre `< >`; não inclua os sinais `< >`):

```dotenv
AI_API_KEY=ollama
AI_BASE_URL=http://127.0.0.1:11434/v1
AI_MODEL=<nome-exato-do-modelo-instalado-no-ollama>
WHATSAPP_ACCESS_TOKEN=<token-de-acesso-da-meta>
WHATSAPP_PHONE_NUMBER_ID=<id-do-numero-na-cloud-api>
WHATSAPP_VERIFY_TOKEN=<segredo-aleatorio-criado-por-voce>
WHATSAPP_APP_SECRET=<app-secret-da-meta>
WHATSAPP_GRAPH_API_VERSION=<versao-graph-suportada-como-vNN.0>
```

Para gerar o segredo de verificação, use `openssl rand -hex 32`. Ele é escolhido por você e precisa ser igual no cadastro do webhook da Meta. O App Secret e o token de acesso são valores diferentes.

Para usar um provedor de IA compatível diferente do Ollama, configure a chave, URL base e nome de modelo desse serviço. Pode haver cobrança do provedor. `AI_API_KEY=ollama` é apenas o valor exigido pelo formato compatível local; o Ollama ignora esse valor.

## Modelo local opcional (Ollama)

Instale o Ollama com o comando oficial para Linux, inicie o serviço, baixe um modelo que caiba no VPS e confira seu nome com `ollama list`:

```bash
curl -fsSL https://ollama.com/install.sh | sh
sudo systemctl enable --now ollama
ollama pull <nome-do-modelo>
ollama list
```

Use em `AI_MODEL` o nome exato exibido por `ollama list`. O aplicativo chama `http://127.0.0.1:11434/v1/chat/completions`; não exponha a porta 11434 publicamente. O código usa JSON mode compatível com o servidor local e valida os campos recebidos antes de usar a resposta. A chamada de IA tem timeout de 10 segundos; escolha um modelo que responda nesse intervalo. Um modelo grande em CPU pode ser lento demais. A instalação e os modelos têm licenças próprias; confira a licença antes de uso comercial.

## Build e serviço systemd

O build do Next.js deve ser feito no VPS, fora do OneDrive. O serviço systemd fornecido usa um único processo, reinicia em caso de falha e escreve stdout/stderr no journal do sistema.

```bash
sudo -u pulso bash -c 'cd /srv/pulso/app && pnpm build'
sudo install -m 0644 /srv/pulso/app/deploy/pulso-agent.service /etc/systemd/system/pulso-agent.service
sudo systemctl daemon-reload
sudo systemctl enable --now pulso-agent
sudo systemctl status pulso-agent --no-pager
sudo journalctl -u pulso-agent -n 100 --no-pager
```

Para acompanhar logs em tempo real: `sudo journalctl -u pulso-agent -f`. Os logs da aplicação registram códigos de erro do provedor, sem texto da conversa ou tokens. Restrinja o acesso ao journal aos administradores do VPS. Não copie `.env.local`, `pulso.env` ou tokens para Git.

Para atualizar: faça backup/configure separadamente qualquer arquivo de ambiente fora do repositório, depois rode `git pull --ff-only`, `pnpm install --frozen-lockfile`, `pnpm build` e `sudo systemctl restart pulso-agent` como usuário/administrador apropriado. Não rode `git clean` ou comandos de exclusão sobre `/srv` sem revisar o destino.

## HTTPS com Caddy

Instale Caddy pelo repositório oficial. Os comandos abaixo são os publicados pela documentação do Caddy para Debian/Ubuntu. Confirme que DNS aponta para o VPS e que as portas 80/443 estão liberadas:

```bash
sudo apt install --yes debian-keyring debian-archive-keyring apt-transport-https curl
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg
sudo chmod o+r /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install caddy
sudoedit /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
sudo systemctl status caddy --no-pager
```

No editor, acrescente o conteúdo de `deploy/Caddyfile.example`, trocando `agente.example.com` pelo seu subdomínio. Não substitua um Caddyfile que já tenha outros sites; acrescente somente este bloco. Caddy termina HTTPS e encaminha para `127.0.0.1:3000`. O certificado é emitido/renovado automaticamente quando DNS, portas e domínio estão válidos. A URL pública do webhook será `https://agente.seudominio.com/api/whatsapp/webhook`.

## Configuração da Meta

No app Meta com produto WhatsApp Cloud API, configure essa URL pública como callback, use o mesmo `WHATSAPP_VERIFY_TOKEN` do arquivo de ambiente e assine o campo `messages`. O endpoint valida o desafio GET e a assinatura HMAC `X-Hub-Signature-256` dos POSTs com `WHATSAPP_APP_SECRET`, e só aceita eventos para `WHATSAPP_PHONE_NUMBER_ID` configurado. O token de acesso e o ID do número vêm do painel/API Setup da Meta; o App Secret vem das configurações básicas do app; o verify token é aleatório e criado pela loja; a versão Graph deve ser escolhida entre as versões suportadas pela Meta. Uma conta de teste e token temporário ajudam a validar, mas não substituem as credenciais de produção. Não migre nem registre o número atual sem antes conferir a elegibilidade e os requisitos da conta. A coleção oficial da Meta lista os requisitos de portfolio empresarial, WABA e número comercial: [WhatsApp Cloud API no Postman da Meta](https://www.postman.com/meta/whatsapp-business-platform/documentation/wlk6lh4/whatsapp-cloud-api). Veja também as instruções oficiais do [Node.js 24 LTS](https://nodejs.org/en/about/previous-releases), do [NodeSource para Node.js 24](https://deb.nodesource.com/) e do [Caddy para Debian/Ubuntu](https://caddyserver.com/docs/install).

Não migre nem registre o número atual sem antes verificar a elegibilidade e o modo de uso permitido na conta Meta. Um número de teste da Meta serve para a validação inicial. O uso da Cloud API pode gerar cobranças conforme categoria/mercado; veja os preços vigentes antes de ativar tráfego real.

## Testar

1. Testes de regras sem Meta: `pnpm test`.
2. Build de produção: `pnpm build`.
3. No Windows, faça o teste em uma cópia fora do OneDrive para evitar que Next.js escreva no `.next` sincronizado. Instale dependências nessa cópia com `pnpm install --frozen-lockfile`. Em PowerShell, defina um token de teste e inicie `pnpm dev`:

   ```powershell
   $env:WHATSAPP_VERIFY_TOKEN = "token-local-de-teste"
   pnpm dev
   ```

   Abra `http://localhost:3000/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=token-local-de-teste&hub.challenge=teste`; deve retornar exatamente `teste` com HTTP 200. Token errado deve retornar HTTP 403. Sem token configurado, retorna HTTP 503.
4. No VPS, teste o mesmo desafio com a URL HTTPS pública. Um POST sem assinatura válida deve retornar 401; isso testa a rejeição, não uma mensagem recebida/enviada.
5. Para teste ponta a ponta, configure um número de teste Meta, envie mensagem a partir de um número permitido e confirme a resposta no WhatsApp e o evento/entrega na Meta. Só esse teste confirma a integração externa real.

## Custos e dependências externas

O código do projeto, Node.js, pnpm, systemd, Caddy e Ollama podem ser usados sem licença paga. Não há como garantir custo total de R$ 0 sem saber se você já tem VPS, domínio, energia e rede. A Cloud API tem cobrança por mensagem em categorias/mercados aplicáveis; mensagens de serviço e respostas utilitárias a mensagens do usuário aparecem como gratuitas na tabela da Meta consultada em 21/10/2026. Confira a tabela antes de uso real. Não é necessário contratar banco de dados.
