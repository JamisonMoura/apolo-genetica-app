# Reconferência dos certificados enviados por Jamison — 14/12/2026

## Fontes reabertas
- 203320_CIG certificado.pdf, páginas 3 (Johanna) e 4 (Aymoré); solicitação 203320, 23/08/2023. Os 15 pares, amostra, anilha e nascimento de Aymoré foram confrontados com o objeto histórico ID 715 de Apolo_DNA_CIG_Cliente.html (reaberto nesta rodada). Coincidência integral; Johanna já contabilizada como ID 716.
- IMG_5967.jpeg / IMG_5968.jpeg (imagens fornecidas pelo usuário, certificados Apache e Maytê): leitura visual da tabela e código impresso. Não constituem autenticação independente pelo laboratório.
- 192137_SG_Ceará.pdf, páginas 1–2, laudo Unigen de 13/10/2022. Usuário confirmou que Ceará passou a se chamar Ômega. Não é o CIG individual T4200.

## Vetores na ordem Oa2, Oa7, Oa26, Oa35, UN5, UN7, UN10, UN13, UN14, UN15, UN19, UN21, UN30, UN34, UN38
| Ave | Anilha na fonte | Amostra | Nascimento | Pares |
|---|---|---|---|---|
| Aymoré | JCG 09/10 008 | NU0602353 | 14/12/2009 | 33/38,68/-,28/-,263/643,20/-,20/25,20/45,25/-,25/30,5/15,45/50,45/50,135/-,60/85,65/435 |
| Johanna | JCG 08/09 106 | NU0602354 | 20/12/2009 | 28/33,58/88,48/-,313/398,25/40,25/30,30/45,25/-,20/25,5/15,35/60,45/-,115/165,80/-,75/130 |
| Apache | JCG 3.0 09/10 009 | AF8356 | 17/02/2009 | 28/53,73/88,63/68,233/313,25/40,25/-,15/20,20/25,15/20,5/15,35/60,45/50,125/145,60/-,90/435 |
| Maytê | JCG 3.0 06/07 020 - F | T4144 | 23/11/2006 | 28/53,68/-,63/68,323/383,25/40,25/30,15/20,25/-,20/25,5/15,45/50,50/-,125/145,70/80,130/420 |
| Beethoven | SORO 243 029 26 2000 4 - M | T4141 | não reportado no laudo | 28/33,58/-,48/-,383/603,40/-,25/-,20/30,25/-,20/25,15/-,30/45,30/45,95/115,70/80,90/120 |
| Ceará (Ômega) | JCG SP 3.0 12/13 108 | NU312056 | não reportado no laudo | 28/53,58/68,68/-,383/-,40/-,25/-,20/15,25/-,20/-,15/5,45/50,30/50,95/125,80/-,120/130 |

## Resultado e decisões
- Apache e Maytê: consulta atual somente leitura a dna_profiles confirma 30/30 pares, amostras e núcleo da anilha. Maytê possui sufixo de sexo F na imagem, ausente no campo de anilha atual. Preservar a grafia da fonte em evidência, não sobrescrever o registro. Ambos updated_at 2026-12-12 04:54:54.235023+00. Nenhuma correção de alelos.
- Beethoven e Ômega: consulta somente leitura anterior nesta conversa confrontou 30/30 pares (ordem de alelos irrelevante). Beethoven tem sufixo M na fonte; Ômega possui outra amostra NU312056 no laudo, enquanto produção registra T4200. Não substituir T4200 nem cadastrar uma segunda ave; o CIG individual T4200 ainda deve ser conferido visualmente, e a relação entre amostras registrada com proveniência.
- Laudo Duo: ICP 10.418,11 e PP 99,99% informados pelo laboratório, com índice de Oa26 calculado considerando mutação. Não transformar divergência isolada em confirmação automática nem aplicar a probabilidade do laudo a outros pares. A ressalva de endogamia e sugestão de Trio permanecem. Usar como caso de regressão documental.
- Aymoré e Johanna: os certificados não autorizam sobrescrever registros nem normalizar anilhas por aproximação; consulta anterior mostrou ausência de ambas no banco online de 13 perfis. Importação ainda bloqueada até validação de identidade, regras de anilhas legadas e ambiente isolado.
- Cobertura histórica acumulada: 716/716 com algum confronto documental, 714 com 15 pares, 2 (JK/Latino) com 14; 10.738 pares efetivamente confrontados. Não equivale à autenticação integral ou resolução das colisões. Onze registros não verificados permanecem bloqueados.

## Ambiente
Os três workflows do commit f2c7303cb93a1220dcc4dda15c923b07afcd4449 retornaram completed/success: Homologacao CIG - testes sem deploy; Preview privado - fluxo real sem mocks; PostgreSQL isolated integrity. Supabase lista apenas Apolo Genética e Cocomaster Climate, sem branches de desenvolvimento no projeto Apolo. Nenhum banco compartilhado isolado confirmado. Nenhuma escrita, importação, alteração de genealogia ou publicação de produção realizada nesta rodada. Persistência isolada compartilhada, autenticação das fontes, colisões e testes físicos continuam pendentes.
