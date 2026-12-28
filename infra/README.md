# Infraestrutura

Local: Quarkus Dev Services inicia PostgreSQL usando Docker.
Não usar esse banco como armazenamento de produção.

## Publicação pessoal: Render Free + Neon Free

O `Dockerfile` da raiz empacota React e Quarkus no mesmo serviço HTTPS.
Em desenvolvimento, o proxy do Vite continua encaminhando `/api` ao Quarkus.

1. No [Neon](https://console.neon.tech/), abra o projeto **Free** e selecione a branch que o Luna deve usar. Na tela **Connect**, obtenha o host, o nome do banco, o usuário e a senha.
2. Gere uma senha aleatória e exclusiva de pelo menos 24 caracteres no seu gerenciador de senhas. O usuário do Luna é `luna`. Para preencher `LUNA_LOGIN_HASH`, gere o SHA-512 hexadecimal de `luna:Luna:<senha>` no PowerShell:

   ```powershell
   $credential = Get-Credential -UserName luna -Message 'Informe a senha exclusiva do Luna'
   $sha = [System.Security.Cryptography.SHA512]::Create()
   try {
       $inputBytes = [Text.Encoding]::UTF8.GetBytes('luna:Luna:' + $credential.GetNetworkCredential().Password)
       [BitConverter]::ToString($sha.ComputeHash($inputBytes)).Replace('-', '').ToLowerInvariant()
   } finally {
       [Array]::Clear($inputBytes, 0, $inputBytes.Length)
       $sha.Dispose()
       Remove-Variable credential, inputBytes -ErrorAction SilentlyContinue
   }
   ```

   Cole o hash somente no painel do Render.
3. No [Render](https://dashboard.render.com/), conecte o repositório em **New → Blueprint**, selecione a branch que contém `render.yaml` e preencha os segredos:

   | Variável | Valor |
   |---|---|
   | `DATABASE_URL` | `jdbc:postgresql://<host>/<banco>?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory&channelBinding=require` |
   | `DATABASE_USERNAME` | Usuário da conexão Neon |
   | `DATABASE_PASSWORD` | Senha da conexão Neon |
   | `LUNA_LOGIN_HASH` | Hash gerado no passo 2 |

   Confirme a instância **Free** e mantenha a conta sem meio de pagamento. O serviço usa `/q/health/live` para o check do Render; as páginas e a API exigem autenticação. O deploy automático está desativado para que novas versões sejam publicadas manualmente.
4. Abra `https://<serviço>.onrender.com/preview` no Safari, autentique-se e abra O Louco. Verifique a retomada depois de fechar e reabrir a aula. Use **Compartilhar → Adicionar à Tela de Início**. O progresso do endereço local não é transferido automaticamente.
