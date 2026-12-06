# Comparação de VPS para o bot Vortex Play TV — dez/2026
# Critério do Miguel: tem que ser BOM e entregar resultado, não só o mais
# barato. Peso maior para: uptime/estabilidade, servidor em São Paulo (ou
# perto), suporte bom, SSD/NVMe, backup incluído e reputação — mesmo que
# custe um pouco mais. Provedor instável ou com reclamação de queda foi
# descartado.
# Preços conferidos em 05/12/2026 (sites oficiais e guias com leitura das
# páginas oficiais em out–nov/2026). Câmbio de referência: US$ 1 ≈ R$ 5,46
# (PTAX, nov/2026). Confirme o valor final no checkout antes de pagar.
# Latência de referência a partir de São Paulo: SP 5–25 ms; costa leste
# dos EUA 110–130 ms; Europa 180–220 ms. Para o bot, a latência até o
# WhatsApp pesa pouco (a mensagem passa pelos servidores do WhatsApp),
# mas SP ajuda no /pair, no /health e em qualquer painel futuro.

## VENCEDOR — Hostinger KVM 1 (recomendado)

- Preço: **R$ 29,99/mês no contrato de 24 meses** (R$ 719,76 adiantado,
  parcelável em até 12x no cartão) — **renovação R$ 59,99/mês**.
  Em dólar, o mesmo plano é US$ 6,49/mês (24 meses) e renova a US$ 11,99.
- Recursos: 1 vCPU, **4 GB de RAM**, 50 GB NVMe, 4 TB de banda, IP dedicado.
- São Paulo? **Sim — datacenter de VPS em São Paulo.**
- Pagamento: **Pix, boleto e cartão, em reais, sem IOF.** Sem nota fiscal BR.
- Cartão obrigatório? Não — dá para pagar com Pix/boleto.
- Backup: **semanal automático incluído**; snapshot manual (1 por vez, expira em 1 dia).
- Uptime: SLA 99,9%; teste independente de 90 dias mediu 99,95%.
- Suporte: **24/7 em português** (chat), painel hPanel em português, com
  terminal no navegador e gerenciador visual de Docker.
- Dificuldade: fácil — criação em ~5 min, Ubuntu 24.04 ou template Docker.
- Por que vence: único com SP + Pix + suporte em português + 4 GB de RAM
  + backup incluído. É o que o Miguel consegue comprar e operar sozinho.
- Ressalvas honestas: a renovação dobra (R$ 59,99) depois de 24 meses;
  o suporte é bom para cobrança/painel, mas servidor não gerenciado
  (o install.sh deste repo cobre a instalação); VPS fora da garantia de
  30 dias em algumas leituras — confirme no checkout.
- Criar em: https://www.hostinger.com.br/vps-hosting
  (escolher KVM 1, Ubuntu 24.04, localização São Paulo)

## 2º lugar — Vultr São Paulo, High Performance 1 GB

- Preço: **US$ 9/mês em São Paulo** (~R$ 49 + IOF) — o plano normal de
  US$ 6 custa 1,5x em SP. Regular Performance 1 GB em SP: US$ 7,50/mês.
  Cobrança por hora com teto mensal, sem fidelidade e sem salto de renovação.
- Recursos: 1 vCPU, 1 GB de RAM, 25 GB NVMe (High Performance), 2 TB de banda.
- São Paulo? **Sim.**
- Pagamento: cartão, PayPal, cripto — **sem Pix**, em dólar (+IOF).
- Backup: automático +20% do valor (US$ 1,80/mês no plano de US$ 9).
- Uptime: SLA 99,99% (rede/host 100%).
- Suporte: só ticket, em inglês — sem chat em português.
- Por que fica em 2º: SP + 99,99% + preço mensal sem armadilha, mas só
  1 GB de RAM, sem Pix e sem suporte em português.
- Criar em: https://www.vultr.com/pricing/ (região São Paulo)

## 3º lugar — DigitalOcean Droplet Basic 1 GB

- Preço: **US$ 6/mês fixo** (~R$ 33 + IOF), sem salto de renovação,
  cobrança por segundo com teto mensal. Backup: +20% (US$ 1,20/mês).
- Recursos: 1 vCPU, 1 GB de RAM, 25 GB SSD, 1 TB de banda.
- São Paulo? **Não — não há região na América do Sul.** A mais perto é
  Nova York (~110–130 ms de São Paulo).
- Pagamento: cartão (dólar + IOF). Sem Pix.
- Uptime: SLA 99,99%; reputação de estabilidade e documentação excelentes.
- Suporte: ticket 24/7 (resposta em até 24h no plano grátis), em inglês.
- Por que fica em 3º: o mais confiável em infraestrutura e preço fixo,
  mas sem São Paulo e sem Pix — para o bot, a latência extra pesa pouco,
  então continua sendo uma opção sólida se o Miguel preferir pagar em dólar.
- Criar em: https://www.digitalocean.com/pricing/droplets

## Reserva grátis — Oracle Cloud Always Free (só se o orçamento for zero)

- Preço: **US$ 0** — Ampere A1: 2 OCPUs + 12 GB de RAM, 200 GB de disco,
  10 TB de saída/mês. (O limite caiu de 4/24 GB para 2/12 GB em 15/06/2026.)
- São Paulo? Sim, região sa-saopaulo-1 (escolhida na criação, não muda depois).
- Pagamento: cartão só para verificação (não cobra sem upgrade para pago).
- Ressalvas que pesam: **capacidade esgota com frequência** ("out of
  capacity" ao criar a VM); a Oracle pode **recolher a VM se ela ficar
  ociosa 7 dias** (CPU, rede e memória abaixo de 20%) — e o bot é um
  serviço de baixo tráfego; console complexo; **ARM** (o Dockerfile atual
  é node:20-slim, que tem imagem ARM, mas precisa ser testado nessa
  arquitetura); firewall da Oracle bloqueia portas até liberar duas vezes
  (console + iptables). Não é o caminho para "não pode cair".
- Criar em: https://www.oracle.com/br/cloud/free/

## Descartados (e por quê)

- **Hetzner CX22 (~€ 3,79/mês, 2 vCPU / 4 GB / 40 GB NVMe):** o mais
  barato por recurso, mas **sem São Paulo nem América Latina** (só UE e
  EUA), e a verificação de conta (KYC) para quem está fora da UE — caso
  do Brasil — costuma travar/flagar a conta. Risco alto de perder tempo.
- **Contabo Cloud VPS 4 (~€ 5,50/mês, 4 vCPU / 8 GB / 100 GB):** muito
  recurso por pouco dinheiro, mas **sem São Paulo**, suporte lento
  (ticket, 24–48h), rede mais instável em horário de pico e salto de
  preço na renovação. Não serve para um bot que não pode cair.
- **Fly.io (~US$ 3,84/mês) e Render grátis:** já avaliados antes — o
  Render dorme e perde a sessão; o Fly.io é bom, mas é plataforma, não
  servidor próprio, e precisa de cartão após o trial.
- **Railway:** grátis também dorme; o pago (US$ 5/mês) custa mais que o Fly.io.

## O que o Miguel vai precisar para criar o VPS vencedor

- E-mail (o mesmo donodohappymod@gmail.com serve) e senha da conta Hostinger.
- Pagamento: **Pix, boleto ou cartão** — R$ 719,76 adiantado no plano de
  24 meses, ou parcelado em até 12x no cartão.
- Nenhum documento/CPF extra é pedido na criação padrão; a Hostinger pode
  pedir verificação por e-mail/telefone.
- Depois de criar: IP do servidor, usuário root e senha (ou chave SSH) —
  é só isso que o install.sh precisa.
