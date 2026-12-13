# Reconferência documental — 13/12/2026

Seis páginas dos PDFs originais renderizadas e conferidas visualmente. Fonte de comparação: array JSON de 716 perfis extraído de Apolo_DNA_Anilhas.html. Ordem: Oa2 Oa7 Oa26 Oa35 Un5 Un7 Un10 Un13 Un14 Un15 Un19 Un21 Un30 Un34 Un38.

|ID|Solicitação / página|Amostra|Anilha literal|Nascimento|Pares completos|15 pares literais|
|---|---|---|---|---|---:|---|
|43|197653 / 1|NU0501598|AAA SP 3.0 005385|26/01/2023|9|53/- 68/88 68/- 313/- 25/40 25/- 15/20 25/- 20/30 5/15 50/60 30/50 95/- 60/80 65/420|
|51|200822 / 1|NU0501572|AAA SP 3.0 005393|23/02/2023|7|28/- 68/- 63/- 233/323 25/40 25/30 20/- 25/- 15/25 15/- 50/- 50/- 125/145 60/80 130/435|
|88|208359 / 1|NU0618446|SP 3.0 AAA 005422|26/11/2023|11|38/53 73/88 68/- 313/323 25/40 25/30 20/- 20/25 15/25 5/- 35/60 50/- 125/135 60/70 90/420|
|65|201948 / 1|NU0533253|AAA SP 3.0 005407|28/04/2023|11|28/53 58/68 38/68 233/643 25/40 20/25 20/- 25/- 20/25 5/- 45/- 45/50 95/135 60/80 130/420|
|64|201948 / 2|NU0533254|AAA SP 3.0 005406|20/04/2023|10|28/38 58/73 63/- 643/- 40/- 20/30 20/45 20/25 15/20 5/- 35/45 45/- 125/135 70/80 130/420|
|63|201948 / 3|NU0533255|AAA SP 3.0 005405|20/04/2023|13|28/33 58/73 53/63 323/643 25/40 25/30 20/45 20/25 15/20 5/- 35/45 50/- 125/135 80/85 65/130|

90 pares, 61 completos e 29 incompletos. Comparação programática literal dos 15 pares de cada registro: seis concordantes. Anilhas, amostras e nascimentos também concordantes. Cada amostra e cada sufixo de anilha tem exatamente um registro no HTML histórico. O ID 43 tem nome literal 005385 do Apolo no certificado. Os demais não informam nome, incluindo ID 88, cujo nome APOENA e sexo feminino constam somente no histórico; não presumir comprovação documental desses campos. Os IDs 43, 51, 65, 64 e 63 são inativos no histórico. A solicitação 201948 foi conferida integralmente; das solicitações 197653, 200822 e 208359, apenas a primeira página foi conferida nesta rodada. A auditoria anterior da 208359 cobriu outras páginas (8 e 10).

Consulta SELECT no Supabase rxetfbsvnyzdcyuzhmfi: total 13, zero correspondências potenciais das seis amostras no JSON ou dos seis sufixos na coluna cig. Nenhuma alteração em produção, nenhum perfil importado. Nenhum backup de correção necessário nesta rodada, pois não houve correção. Não promover para produção. Não autorizar identidade nominal sem evidência.

Nova tentativa de renderizar Jocg2 2.pdf p.26, 29, 74 e 173 falhou por falta de caminho autorizado para bytes originais. Supabase continua com dois projetos na organização e nenhuma branch de desenvolvimento do Apolo; não foi criado recurso com cobrança. Workflow do commit d9ade9fc8f5ccbe6f487ac0046056470df1ed766 retornou success (49084238169); não se trata de teste físico. Nenhuma mudança funcional nesta rodada, nem nova validação de abertura do preview. Persistência isolada e testes em aparelhos reais pendentes.
