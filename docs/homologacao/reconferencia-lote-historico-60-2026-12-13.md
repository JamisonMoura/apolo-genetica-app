# Reconferência documental de lote histórico — 13/12/2026

Escopo: cópia de 60 páginas de certificados do laboratório disponível na biblioteca autorizada, comparada ao inventário histórico HTML de 716 registros. Os arquivos originais foram materializados apenas em ambiente de trabalho; não foram enviados ao repositório público. Não há dados individuais neste relatório.

## Resultados
- 60 páginas, 60 amostras distintas, 60 correspondências no inventário por número de amostra.
- 900 pares de marcadores comparados em ordem de loco: 572 com dois alelos numéricos, 324 com um e 4 sem alelos numéricos. Nenhuma diferença de par entre o texto extraído do certificado e a exportação.
- Todas as anilhas coincidem após normalização de separadores e sufixo de sexo M/F explícito; todos os códigos numéricos impressos extraídos coincidem com a concatenação literal dos pares, preservando traços.
- Nome documental e datas de nascimento coincidem; três datas não preenchidas nos certificados também estão vazias no inventário. Sufixos explícitos M/F conferidos sem divergências. Não inferir datas, sexo ou homozigose de campos ausentes.
- Oito páginas (2, 6, 25, 27, 36, 45, 46 e 47) foram adicionalmente renderizadas e inspecionadas visualmente, com conferência de identidade, marcadores e campos de nascimento. As três datas vazias foram confirmadas visualmente. As demais páginas nesta etapa têm conferência textual, não visual.
- Uma página deste lote já havia sido conferida visualmente na rodada de Liza; não somar a contagem de 60 ao total anterior como se fossem amostras todas inéditas.

## Método e rastreabilidade
Extração textual por página do PDF, leitura do JSON incorporado no HTML sem executar scripts, junção exata por amostra, comparação dos 15 pares ordenados, códigos impressos, anilha normalizada e campos de identificação. Renderização local com PyMuPDF para as oito páginas indicadas. Uma tentativa independente com pdftotext -layout não conseguiu extrair todos os campos com o mesmo padrão; a conferência textual aqui reportada usa o extrator da biblioteca, não a tentativa falha.

SHA-256 da cópia PDF: fcfabb2b6b81ad2455a53b386f23062f0531266a3562f02b3da1d631c5c11bb5
SHA-256 do HTML histórico: 13e7139f1966f8b2cb6f65e6e4288d07f1393b7f12c6deb6b625f75971cd87fe

## Limites e decisão
O lote não contém os quatro certificados prioritários ainda pendentes. O arquivo de origem desses quatro continua sem acesso autorizado a bytes/imagens. A listagem do Supabase confirma somente os projetos existentes de produção, sem branch de desenvolvimento; organização no plano gratuito. Consulta somente leitura aos 13 perfis atuais. Nenhuma importação ou alteração no banco, nem nova publicação. Conferência textual não autoriza automaticamente gravação: faltam revisão visual individual, resolução das colisões, banco remoto isolado e testes físicos. Produção permanece bloqueada.
