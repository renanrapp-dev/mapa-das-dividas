# Mapa das Dívidas

Finanças pessoais no celular: gastos, recebimentos por ciclo, orçamento, importação de extrato (CSV/OFX), dívidas em atraso com plano de quitação, acordos parcelados, estratégias de pagamento, progresso mês a mês, metas, patrimônio e trilha de investimento. PWA de arquivo único, funciona offline, **dados só no aparelho**.

## Como usar

Abra o app publicado (GitHub Pages) e adicione à tela inicial. Atalhos do ícone: **Lançar gasto** e **Dívidas**.

- **Início** — sobra do mês, próximo passo, vencimentos, fluxo projetado de 30/60/90 dias e resumo compartilhável do mês.
- **Gastos** — lançamentos por mês, recebimentos (o que cada entrada paga, incluindo parcelas de acordo), orçamento por categoria, onde cortar e importação de extrato com conferência.
- **Dívidas** — em atraso (oferta, economia, idade, juros correndo quando informado), parceladas (alerta se a parcela não cobre os juros, simulador de adiantamento), plano com estratégias comparáveis (bola de neve, maior desconto, maior juro), acordos parcelados, quitadas com checklist de baixa.
- **Investir** — reserva de emergência, dívidas caras, simulador de renda fixa (IR regressivo), gráfico de progresso, metas e patrimônio.

## Dados e backup

Tudo fica no `localStorage` do navegador, nas chaves `mapa-dividas-v1` (dados) e `mapa-dividas-ui-v2` (tema, ocultar valores, PIN). Nada é enviado para servidor.

- **Backup**: Ajustes → Exportar (compartilha o arquivo quando o aparelho suporta, senão baixa). O app mostra há quantos dias foi o último e lembra discretamente depois de 30 dias.
- **Importar** restaura um backup; antes de importar, o app guarda uma cópia do estado atual, recuperável em Ajustes.
- Dados corrompidos são preservados numa chave separada em vez de apagados.
- **PIN opcional** (Ajustes): 4–6 dígitos, guardado só como hash SHA-256 com salt. Esquecer o PIN = só restaurando backup ou apagando os dados locais. Biometria (WebAuthn) ficou de fora: sem servidor, o cadastro de credencial é frágil entre aparelhos; o PIN cobre o uso pessoal.
- **Lembretes**: exportação `.ics` para o calendário (com aviso 1 dia antes) e notificação local opcional ao abrir o app. Sem servidor não há push garantido com o app fechado.

## Desenvolvimento

Fontes: `index.tpl.html` (estrutura), `style.css`, `core.js` (regras puras de cálculo, sem DOM), `app.js` (interface). O `index.html` publicado é gerado pelo build — não edite à mão.

```bash
npm run check   # sintaxe + testes (node:test) + build
npm test        # só os testes do núcleo
npm run build   # regenera o index.html
```

Valores internos em centavos nos cálculos. Ao publicar, suba a versão do cache em `sw.js` (`CACHE`); a navegação é rede-primeiro para não abrir versão antiga.

## Sincronização (futuro, opcional)

Hoje não há sincronização entre aparelhos. O arquivo `regras-firestore.txt` já traz as regras de segurança por usuário para um eventual Firebase. Para ligar um dia, o dono precisaria:

1. Criar um projeto no [Firebase Console](https://console.firebase.google.com) (plano gratuito Spark basta).
2. Ativar **Authentication** (ex.: login com Google) e **Firestore Database**.
3. Colar o conteúdo de `regras-firestore.txt` nas regras do Firestore (cada usuário só lê/escreve `users/{seu-uid}/...`).
4. Registrar um app Web no projeto e passar a configuração pública (`apiKey`, `authDomain`, `projectId` — são identificadores públicos, a segurança vem das regras + login).

Aí a sincronização pode ser implementada com login e resolução de conflitos por `updatedAt`, mantendo o funcionamento offline. Sem esses passos, nenhum dado sai do aparelho.
