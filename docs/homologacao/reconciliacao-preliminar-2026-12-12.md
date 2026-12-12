# Conciliação preliminar — 2026-12-12

**Somente leitura.** Fonte histórica: objeto JSON `initial` embutido em Apolo_DNA_Anilhas.html (716 registros, 15 marcadores). Recuperado por leitura integral de texto da Biblioteca; bytes originais não disponibilizados. Não é certificado original. Fonte corrente: SELECT cig,data FROM public.dna_profiles, projeto de produção rxetfbsvnyzdcyuzhmfi. Nenhum UPDATE/INSERT/DELETE executado.

## Resultado de pré-conciliação
- 716 registros históricos, 13 no banco corrente. Os 13 têm correspondência única de amostra (texto, preservando zeros); 703 amostras históricas não constam no banco atual.
- Para as 13 correspondências, os 15 pares transcritos concordam após ignorar ordem dos alelos e representar vazio e hífen como ausência. Ausência NÃO é homozigose. Não equivale a verificação visual do laudo.
- 10 anilhas coincidem literalmente (ignorando caixa/espaço externo); 3 diferem (Liza, Beethoven, Maytê — transcrição histórica inclui sufixo de sexo). Não alterar automaticamente.
- 5 registros correntes sem objeto de revisão (Apache, Beethoven, Liza, Maytê, Ômega); 8 com objeto de revisão (não significa revisão documental comprovada).
- 346 registros históricos não terminam literalmente em seis dígitos. Não preencher com zeros nem cortar/renumerar; o modelo precisa tratar anilhas legadas com identidade documental independente.
- 715 registros históricos têm ao menos um par incompleto (alelo ausente ou hífen), 1 tem 15 pares completos na transcrição. Não completar alelos presumidos.
- 0 amostras vazias; 0 amostras duplicadas por texto normalizado.
- 3 grupos de anilhas completas repetidas (6 registros); 2 grupos de sufixo de seis dígitos repetidos, subconjunto daqueles 3.
- 10 páginas classificadas no HTML como formato não reconhecido ou laudo distinto. Não confundir com 10 perfis nem importar automaticamente.

## Colisões a isolar
| Anilha | ID histórico e amostra | ID histórico e amostra |
|---|---|---|
| SP 3.0 AAA 005409 | 73 / NU0618432 | 74 / NU0501623 |
| SP 3.0 AAA 005421 | 86 / NU0618447 | 87 / NU0501641 |
| JCG SP 3.0 12/13 131 | 457 / AF8404 | 485 / AA3477 |

## Casos prioritários
| Nome | ID histórico | Amostra | UN38 histórico | Fonte informada pelo HTML |
|---|---:|---|---|---|
| Liza | 277 | 098552 | 90/435 | JOCG 2(1).pdf, p.43 |
| Apache | 521 | AF8356 | 90/435 | Jocg2 2.pdf, p.173 |
| Beethoven | 375 | T4141 | 90/120 | Jocg2 2.pdf, p.26 |
| Maytê | 378 | T4144 | 130/420 | Jocg2 2.pdf, p.29 |
| Ômega | 422 | T4200 | 120/130 | Jocg2 2.pdf, p.74 |
| Aymoré | 715 | NU0602353 | 65/435 | CIG_AYMORE.pdf, p.1 |

Os cinco primeiros valores concordam com o banco corrente, inclusive todos os demais marcadores sob normalização acima. Aymoré não consta nas 13 amostras do banco; não importar a partir do HTML. O PDF Jocg2 2.pdf foi localizado no índice, porém a leitura de imagens nas páginas 26,29,74,173 retornou falta de caminho autorizado para os bytes do arquivo de Projeto. Os originais JOCG 2(1).pdf e CIG_AYMORE.pdf não foram retornados pela busca por nome. Nenhuma correção documental nova autorizada por esta pré-conciliação.

## Bloqueios
A importação e publicação permanecem bloqueadas. Exigir acesso visual aos originais, inventário por perfil, resolução/quarentena das colisões, suporte seguro às anilhas legadas, banco isolado persistente, revisão do mecanismo de gravação e testes físicos iPhone/Mac. A verificação textual de 716 registros não comprova 716 certificados.
