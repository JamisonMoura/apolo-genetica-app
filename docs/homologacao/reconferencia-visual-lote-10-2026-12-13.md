# Reconferência visual incremental — 13/12/2026 (horário local)

Escopo: mesmo PDF de 60 páginas e HTML histórico de 716 perfis da reconferência textual anterior. Os SHA-256 foram novamente calculados e coincidem com o relatório `reconferencia-lote-historico-60-2026-12-13.md`.

- Páginas 1, 3, 4, 5, 7, 8, 9, 10, 11 e 12: 10 amostras distintas, adicionais às oito páginas e à página 23 já inspecionadas visualmente no mesmo arquivo.
- Reabertura dos bytes originais, renderização com PyMuPDF, inspeção visual da tabela de STR e dos campos de identidade (anilha, amostra, nome documental, nascimento), confrontados com os registros do JSON incorporado no HTML sem executar scripts.
- 150 pares conferidos visualmente; nenhuma divergência observada. Ausências e traços mantidos como impressos; não inferir homozigose. Não adicionar essas dez amostras ao total de 60 da análise textual anterior.
- Totais neste PDF: 19 páginas inspecionadas visualmente (8 + 1 + 10); 41 ainda sem conferência visual individual. Este total não representa a auditoria integral dos 716 perfis.
- As cinco páginas do outro PDF histórico que correspondem às quatro aves prioritárias e ao registro de identidade conflitante foram requisitadas com imagem; todas retornaram indisponibilidade de bytes autorizados. A cópia alternativa de 60 páginas não contém suas amostras. Não decidir pelo nome ou pelo sufixo da anilha.
- Consulta SELECT à produção: 13 registros na tabela dna_profiles; nenhuma gravação, importação ou alteração de esquema. Listagem de branches Supabase: vazia. Sem banco remoto separado. Nenhum novo preview funcional ou teste físico nesta etapa.

Nenhuma imagem, genótipo, identificador de amostra ou dado individual foi enviado ao repositório público. Manter publicação definitiva bloqueada e não tratar conferência histórica como autorização de escrita.
