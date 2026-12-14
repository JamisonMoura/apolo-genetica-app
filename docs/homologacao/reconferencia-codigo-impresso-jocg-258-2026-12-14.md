# Reconferência textual independente do código impresso — JOCG (14/12/2026)

## Fonte e metodologia

PDF privado `JOCG 2(1).pdf`, 258 páginas. A leitura paginada do texto indexado foi realizada nesta execução, cobrindo páginas 1–258 sem lacunas. Para cada página, extraíram-se os pares de alelos imediatamente anteriores aos nomes dos loci, exigindo a sequência exata `Oa2 Oa7 Oa26 Oa35 Un5 Un7 Un10 Un13 Un14 Un15 Un19 Un21 Un30 Un34 Un38` (comparação sem distinção de maiúsculas/minúsculas). Os dois valores de cada par foram concatenados na ordem impressa, preservando os traços; comparou-se a sequência resultante com todas as ocorrências do código numérico delimitado por asteriscos no texto daquela página. Conferiu-se também a contagem de números de amostra distintos. Não se interpretou traço como homozigose ou alelo numérico.

| Indicador | Resultado |
|---|---:|
| Páginas únicas lidas | 258/258 |
| Páginas com 15 loci na ordem esperada | 258/258 |
| Pares verificados | 3870 |
| Páginas com código impresso coincidente | 258/258 |
| Divergências observadas | 0 |
| Números de amostra distintos | 258 |

Esta é uma verificação de consistência interna da representação textual dos certificados, complementar à conciliação anterior com o inventário histórico. O código concatenado não é prova independente de identidade nem resolve ambiguidades de segmentação numérica; a comparação usa os pares delimitados da tabela. Não somar novamente estes 258 perfis aos totais da auditoria.

## Limites e segurança

A tentativa de leitura com imagens retornou imagens indisponíveis; a tentativa de materializar os bytes originais dos PDFs `JOCG 2(1).pdf` e `Jocg2 2.pdf` retornou falta de caminho autorizado. A conferência visual das páginas não foi realizada nesta execução. Não foram alterados certificados, dados históricos nem registros do Supabase. Consulta SQL somente leitura confirmou 13 perfis em `public.dna_profiles`. Nenhuma publicação funcional nova, migração ou importação foi efetuada. A produção segue bloqueada até comprovação de todos os gates.
