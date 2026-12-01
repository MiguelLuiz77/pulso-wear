# Integração do Melhor Envio no checkout

O checkout consulta cotações reais usando OAuth 2.0. Os tokens ficam no servidor, criptografados com AES-256-GCM e armazenados em uma base Upstash Redis. O navegador não recebe tokens nem credenciais do aplicativo.

## Configurar a aplicação

1. Crie uma base Redis no Upstash e conecte-a ao projeto da Vercel. O código aceita `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` ou os nomes emitidos pela integração Vercel com o prefixo `UPSTASH_REDIS_REST`: `UPSTASH_REDIS_REST_KV_REST_API_URL` e `UPSTASH_REDIS_REST_KV_REST_API_TOKEN`.
2. Gere uma chave aleatória de 32 bytes em Base64 com `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"` e defina `MELHORENVIO_TOKEN_ENCRYPTION_KEY` na Vercel. Não reutilize uma chave de outra aplicação.
3. Cadastre no Melhor Envio o aplicativo `PULSO Checkout`, com site `https://pulsowear.com.br`, contato técnico da loja, ambiente de teste usando o mesmo endereço do callback e callback `https://pulsowear.com.br/api/shipping/melhorenvio/callback`.
4. Solicite somente o escopo `shipping-calculate` e grave `MELHORENVIO_CLIENT_ID` e `MELHORENVIO_CLIENT_SECRET` como variáveis privadas na Vercel.
5. Defina `MELHORENVIO_FROM_POSTAL_CODE=12225133`, `MELHORENVIO_CONTACT_EMAIL` e um `CRON_SECRET` aleatório nas variáveis privadas. Ative Production e faça um novo deploy.
6. Abra `https://pulsowear.com.br/api/shipping/melhorenvio/connect` e autorize o aplicativo na conta da loja. A página de retorno confirma a conexão sem exibir tokens.

O `vercel.json` executa `/api/cron/melhorenvio-refresh` diariamente. Essa rota exige `Authorization: Bearer <CRON_SECRET>` e renova os tokens quando necessário. O Melhor Envio emite access tokens com validade de 30 dias e refresh tokens de 45 dias; a renovação persiste o novo par antes da próxima cotação.

## Variáveis necessárias

`MELHORENVIO_CLIENT_ID`, `MELHORENVIO_CLIENT_SECRET`, `MELHORENVIO_REDIRECT_URI`, `MELHORENVIO_FROM_POSTAL_CODE`, `MELHORENVIO_CONTACT_EMAIL`, `MELHORENVIO_TOKEN_ENCRYPTION_KEY`, um dos pares de variáveis da Upstash acima e `CRON_SECRET`.

Não coloque esses valores em `NEXT_PUBLIC_*`, no Git ou em código do navegador. Se a chave de criptografia for perdida, será necessário autorizar o app novamente; não troque a chave enquanto houver tokens ativos na base.
