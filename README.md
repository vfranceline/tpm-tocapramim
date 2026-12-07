# TPM-TocaPraMim

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/10c3a02b-7fda-42c6-8236-9962b8159489).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Como executar o projeto (Frontend + Backend de IA)

O módulo de **Nutrição Esportiva com IA** utiliza uma API em FastAPI (`backend/`) integrada ao modelo preditivo e ao Google Gemini.

### Execução rápida (Frontend + Backend)
Na raiz do repositório, execute:

```bash
chmod +x run.sh
./run.sh
```

### Integrar com o protótipo publicado no Lovable

O frontend hospedado não consegue acessar `localhost` no computador de quem o
abre. Publique a API FastAPI em um serviço com suporte a Python e configure:

- **Comando de inicialização:** `cd backend && uvicorn api_tpm:app --host 0.0.0.0 --port ${PORT:-8000}`
- **Dependências:** `backend/requirements.txt`
- **Arquivo do modelo:** mantenha `backend/modelo_tpm.joblib` junto de `api_tpm.py`.
- **Variável do backend:** `FRONTEND_ORIGINS=https://tpm-toca-pra-mim.lovable.app`
  (adicione outros domínios permitidos separados por vírgula).
- **Variável do frontend no Lovable:** `VITE_API_URL=https://URL-PUBLICA-DA-API`,
  sem barra no final. É uma URL pública, não um segredo. Configure-a nas
  configurações de ambiente do projeto (não em Secrets) e publique/reconstrua
  o frontend depois.
- **Segredo opcional do backend:** `GEMINI_API_KEY`, configurado somente no
  serviço da API. Nunca coloque essa chave nas variáveis `VITE_*`.

Antes de configurar o frontend, abra `https://URL-PUBLICA-DA-API/health` e
confirme que a resposta é `{"status":"ok"}`. O endpoint de aprovação utiliza o
ID numérico devolvido pela API em `/analisar-checkin`.

As alterações feitas localmente precisam ser enviadas para o branch GitHub
conectado ao projeto para aparecerem no Lovable. Também é possível aplicar as
mesmas mudanças pelo editor do Lovable. Depois de configurar `VITE_API_URL`,
gere uma nova publicação; variáveis `VITE_*` são incorporadas no build.
