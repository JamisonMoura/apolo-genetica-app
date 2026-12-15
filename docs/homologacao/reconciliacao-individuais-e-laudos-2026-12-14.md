# Conciliação dos certificados individuais e fontes especiais — 14/12/2026

Ambiente: somente leitura dos arquivos históricos privados e do Supabase de produção; documentação na branch homologacao/cig-validacao. Inventário: objeto initial.records (716 entradas) de Apolo_DNA_CIG_Cliente.html.

## Deduplicação da cobertura
Reabertura do texto de 258 páginas de JOCG.pdf (cópia com o mesmo conteúdo de referência identificado por amostras) e 363 páginas de Jocg2 2.pdf: 258 e 363 correspondências únicas de amostra, respectivamente. No segundo PDF, o único ID cuja fonte primária é diferente é 234 (Querência, T4147). A contagem da etapa anterior de 621 perfis não deve somar novamente esse ID. A etapa atual fez verificação suplementar do certificado individual 234 e não o contou como novo.

## Verificação de certificados individuais
Consulta à pasta privada App Apolo Genética (348 itens, paginação completa). Reabertura dos certificados por nome de arquivo e página do inventário. Extração dos 15 pares ordenados da linha Alelos, preservando traço; comparação do código concatenado impresso, amostra exata, anilha presente no campo de identidade e data de nascimento (inclusive ausência). Não inferir identidade biológica, sexo ou nome de plantel a partir da concordância de transcrição.

92 entradas verificadas textualmente em três lotes (28, 32, 32); 92/92 coincidem nesses critérios. IDs:
- 1–10, 67, 69–71, 146–154, 156–159, 712;
- 170–201;
- 202–232, 234.

IDs 9 e 10 têm nome de arquivo indicando cópia editada: a concordância textual não comprova autenticidade. Manter exigência de original de laboratório antes de qualquer importação. O ID 712 (Valente, AS4272) não tem data de nascimento no certificado; não preencher por inferência. O ID 234 é corroborado, já contado na etapa anterior. Assim, 91 novos perfis completos e 1.365 novos pares confrontados.

## Laudo de filiação JK/Latino
Fonte: CIG-JK-Latixo-x-JK.pdf, caso 40900, páginas 1–2, datado 23/06/2016. Texto recuperado, imagem não disponível.
- ID 713 JK, amostra P29511, anilha FBCB 84/85 ABCL 11 020: 14/14 loci reportados coincidem.
- ID 714 Latino, amostra AA8279, anilha 13357-07-4-93/94: 14/14 loci reportados coincidem.
- Oa26 não consta na tabela do laudo; ?/? preservado para ambos. Não é possível conferir 15/15 nem inventar esse par. O documento é laudo de filiação e não CIG individual de 15 loci. Nenhuma alteração de dados.

## Johanna e Aymoré
- ID 716 Johanna: imagem privada Captura de Tela 2026-12-07 às 22.24.32.png, reaberta visualmente. Amostra NU0602354, anilha JCG 08/09 106, nascimento 20/12/2009, nome Johanna, 15/15 pares (28/33, 58/88, 48/-, 313/398, 25/40, 25/30, 30/45, 25/-, 20/25, 5/15, 35/60, 45/-, 115/165, 80/-, 75/130) e código impresso coincidem. A ficha genealógica JOHANNA.pdf confirma nome, anilha com prefixo 3.0 e data, mas não é evidência de marcadores. A captura não equivale a PDF original autenticado.
- ID 715 Aymoré: CIG_AYMORE.pdf encontrado, porém sem texto de marcadores; a renderização da página e materialização dos bytes não ficaram disponíveis. Não considerar reconferido.

## Cobertura consolidada (não é autorização de importação)
621 anteriores + 91 novos CIGs textuais + 2 laudos parciais + 1 captura visual = 715/716 perfis com algum confronto de fonte (99,86%). 713 com os 15 pares confrontados, 2 com 14 pares e Oa26 ausente, 1 sem nova conferência. Total 10.723 pares efetivamente confrontados (713 × 15 + 2 × 14). Onze registros históricos já classificados como não verificados continuam bloqueados. Colisões permanecem não resolvidas; cópias editadas e captura exigem autenticação do original. A auditoria de transcrição não implica identidade biológica nem verificação visual de todos os documentos.

Consulta somente leitura nesta rodada: produção com 13 perfis. Os três workflows do commit 114a3a679db280ecdac353f97c4cad85303ba3e8 concluíram com sucesso; Vercel READY para esse commit. Nenhum registro de produção modificado, nenhuma importação, migração ou publicação de produção. Persistência isolada compartilhada, validação visual integral, resolução documental de colisões e testes físicos ainda pendentes. Não há nova versão funcional nesta rodada.
