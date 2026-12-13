# Conciliação de inventário — 13/12/2026

Escopo: leitura de uma exportação histórica HTML (objeto JSON incorporado, sem executar o JavaScript), CSV de auditoria e consulta SELECT ao banco atual. O repositório é público; não incluir aqui certificados, dados individuais, identificadores de amostra ou genótipos. Nenhuma alteração no banco, nenhuma importação e nenhuma autorização de publicação decorrem deste relatório.

## Resultado reproduzível
- 716 registros e 716 amostras distintas em ambas as exportações.
- Cruzamento por amostra: 716/716; IDs e anilhas literais coincidem em todos.
- 25 referências de arquivo/página divergem entre exportações (podem ser extrações individuais de lotes); preservar ambas as referências até verificar a fonte.
- HTML contém 15 posições de marcadores e dois campos por posição em todos os registros: 10.740 pares; 6.595 completos numéricos, 4.068 com um alelo numérico e 77 sem alelo numérico. Dois pares têm interrogações, correspondentes aos casos históricos com 14 marcadores documentados. Não converter ausência em homozigose.
- CSV marca todos como conferidos; HTML marca 705 como verificados e 11 como não verificados. A marca histórica não equivale à conferência atual de certificado original.
- Três colisões de anilha literal normalizada já detectadas permanecem em quarentena. A análise por sufixo numérico de seis dígitos identifica seis grupos envolvendo 13 registros; sufixo é apenas uma chave de busca, nunca identidade.
- Consulta atual ao banco: 13 perfis e 13 amostras únicas. Todos os 13 têm correspondência no HTML histórico em anilha (desconsiderando somente sufixo explícito de sexo) e nas 15 posições de alelos (traço histórico comparado com vazio atual). Comparação automatizada por digest da serialização ordenada por amostra; digest igual nos dois conjuntos. Isto não certifica os originais.
- Uma das cinco amostras prioritárias teve o certificado visualmente reaberto em uma cópia alternativa do PDF e os 15 pares, identidade e número de amostra conferidos com a produção: nenhuma alteração necessária. As outras quatro continuam sem acesso visual autorizado aos respectivos originais.
- Duas colisões completas de anilha foram corroboradas por texto extraído de quatro páginas de certificados: amostras, datas de nascimento e perfis distintos. As imagens não estavam disponíveis; não escolher um registro automaticamente.

## Bloqueios
Não há banco Supabase separado disponível na listagem atual. Revisão visual dos demais certificados, conciliação documental das colisões, persistência remota isolada e testes em dispositivos físicos continuam pendentes. Não há autorização técnica para importação ou publicação definitiva. Não usar dados históricos como massa de testes em um ambiente público. Nenhum novo preview funcional foi validado nesta etapa documental.
