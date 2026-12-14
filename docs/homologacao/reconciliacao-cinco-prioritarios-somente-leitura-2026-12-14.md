# Reconciliação dos cinco CIGs prioritários — 2026-12-14

Consulta somente leitura ao Supabase de produção (13 registros no total) e confronto automatizado com o texto extraído dos certificados Unigen originais identificados na biblioteca. Nenhuma escrita, importação, migração ou publicação de produção.

| CIG | Certificado / página | Amostra | UN38 | Loci coincidentes | Código impresso |
|---|---|---|---|---|---|
| LIZA | JOCG 2(2).pdf / 43 | 098552 | 90/435 | 15/15 | coincide |
| BEETHOVEN | Jocg2 2.pdf / 26 | T4141 | 90/120 | 15/15 | coincide |
| MAYTE | Jocg2 2.pdf / 29 | T4144 | 130/420 | 15/15 | coincide |
| OMEGA | Jocg2 2.pdf / 74 | T4200 | 120/130 | 15/15 | coincide |
| APACHE | Jocg2 2.pdf / 173 | AF8356 | 90/435 | 15/15 | coincide |

Método: extrair os 15 pares na ordem Oa2, Oa7, Oa26, Oa35, UN5, UN7, UN10, UN13, UN14, UN15, UN19, UN21, UN30, UN34, UN38; representar o hífen documental como segundo alelo vazio sem presumir homozigose; comparar cada par com o JSON da linha correspondente; reconstruir o código impresso preservando o hífen; comparar a anilha completa após normalizar espaços e retirar exclusivamente o sufixo separado de sexo (- F ou - M) para comparação. Os cinco números de amostra, cinco anilhas normalizadas, 75 pares e cinco códigos impressos coincidiram. Todos os registros consultados tinham updated_at 2026-12-12 04:54:54.235023+00.

Limitações: o nome de Ômega não está no certificado (Nome Não informado). A associação nominal não é demonstrada pelo documento sozinho. O rótulo de laboratório do banco não foi tratado como comprovação de identidade. As imagens das páginas não puderam ser visualizadas; a leitura bruta do arquivo Jocg2 2.pdf foi recusada por falta de caminho autorizado. Uma tentativa de localizar originais por e-mail exigiu autorização interativa. Portanto esta é conciliação textual, não aprovação documental visual e não autoriza qualquer correção ou importação. Não se constatou divergência genética atual entre estes cinco registros e as transcrições disponíveis; não regravar dados coincidentes.

O preview anterior (dpl_47FtcwXg4zJAbx5AmiXFvVfy2nKN, commit 7ded08fe28cc074d65564da7d4d87d5449c8600d) permanece READY segundo a Vercel; não há branch de banco isolada no Supabase. Nesta rodada não houve novo teste físico nem novo preview funcional validado. Manter os gates de produção fechados.
