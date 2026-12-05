# Seven TV — integração do painel

## O que funciona hoje (sem API, sem login)

O bot envia ao cliente o **link de teste do ChatBot** gerado pelo painel:

`https://seventvpainel.top/api/chatbot/QELode5Dgr/VpKDaJWRAa`

É o TESTE COMPLETO IPTV 6H, genérico, sem conteúdo adulto.
Criar teste no painel é manual: Adicionar Cliente > Servidor P2P >
Plano Teste 6h > Salvar. Usuário e senha são gerados automaticamente
e o teste não consome créditos.

## API de Revenda — pendente de descoberta

Nas Integrações do painel há uma "API de Revenda", ainda não ativada.
Não há documentação pública clara neste projeto, então o módulo
`panel/client.js` **não adivinha endpoint nem autenticação**.

Para ativar, no painel, abrir Integrações > API de Revenda e anotar:
1. URL base da API (ex.: `https://seventvpainel.top/api/...`)
2. Como autenticar (header? Bearer? App Key? Auth Key?)
3. Endpoint para criar teste 6h + campos obrigatórios
4. Endpoint para criar cliente pago + campos obrigatórios
5. Endpoint para renovar cliente + campos obrigatórios
6. Um exemplo de resposta de sucesso e de erro

Depois, configurar no host (nunca no código):
```
SEVENTV_API_URL=https://seventvpainel.top
SEVENTV_API_KEY=...
SEVENTV_API_TEST_ENDPOINT=/api/...
SEVENTV_API_CUSTOMER_ENDPOINT=/api/...
SEVENTV_API_RENEW_ENDPOINT=/api/...
SEVENTV_DRY_RUN=false
```

Enquanto isso, `panel/client.js` só faz dry-run: mostra o payload
que seria enviado, sem criar nada. E o fallback manual é
`notifyMiguelForManualTest()` — um texto para encaminhar ao Miguel
com telefone, aparelho e hora do pedido, para ele criar no painel.

## Custos no painel (para referência, não são o preço de venda)

- 1 mês: R$ 20 | 3 meses: R$ 50 | 6 meses: R$ 90 | 12 meses: R$ 150
- SEVENTV Completo 12 meses: R$ 99,99
- Preço de venda Vortex: 1 mês R$ 35, 3 meses R$ 90, 6 meses R$ 180, 12 meses R$ 360
