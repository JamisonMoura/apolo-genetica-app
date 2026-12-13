# Reconferência das cinco prioridades — 2026-12-13

Consulta somente SELECT em public.dna_profiles no projeto rxetfbsvnyzdcyuzhmfi. Total 13 registros; uma ocorrência de cada amostra abaixo. Comparação com os certificados na Biblioteca e com os valores atuais do Supabase. Ordem dos locos: Oa2 Oa7 Oa26 Oa35 UN5 UN7 UN10 UN13 UN14 UN15 UN19 UN21 UN30 UN34 UN38.

|Ave|Fonte|Anilha literal|Amostra|15 pares|Nível de evidência|
|---|---|---|---|---|---|
|Liza|CIG - CRIADOURO APOLO.pdf p.23|JCG 3.0 07/08 043 - F|098552|33/53 68/78 68/83 38/323 25/- 25/30 5/20 25/- 15/20 5/15 45/50 30/- 95/125 60/80 90/435|visual e texto|
|Apache|Jocg2 2.pdf p.173|JCG 3.0 09/10 009|AF8356|28/53 73/88 63/68 233/313 25/40 25/- 15/20 20/25 15/20 5/15 35/60 45/50 125/145 60/- 90/435|texto indexado|
|Beethoven|Jocg2 2.pdf p.26|SORO 243 029 26 2000 4 - M|T4141|28/33 58/- 48/- 383/603 40/- 25/- 20/30 25/- 20/25 15/- 30/45 30/45 95/115 70/80 90/120|texto indexado|
|Maytê|Jocg2 2.pdf p.29|JCG 3.0 06/07 020 - F|T4144|28/53 68/- 63/68 323/383 25/40 25/30 15/20 25/- 20/25 5/15 45/50 50/- 125/145 70/80 130/420|texto indexado|
|Ômega (nome histórico)|Jocg2 2.pdf p.74|JCG SP 3.0 12/13 108|T4200|28/53 58/68 68/- 383/- 40/- 25/- 15/20 25/- 20/- 5/15 45/50 30/50 95/125 80/- 120/130|texto indexado, nome não informado|

Liza: página 23 de CIG - CRIADOURO APOLO.pdf (60 páginas), aberta com imagem efetivamente renderizada; nome, anilha, nascimento 12/02/2008, amostra 098552 e os 15 pares concordantes com o registro atual (anilha do banco sem sufixo de sexo). UN38=90/435. Não há correção a realizar.

Apache, Beethoven, Maytê e Ômega: texto indexado de Jocg2 2.pdf consultado diretamente pelas amostras. A tentativa de abrir as respectivas imagens retornou ausência de caminho autorizado para os bytes originais. Os 60 pares e quatro amostras conferem com o banco, mas a confirmação visual está pendente. Sufixos de sexo de Beethoven/Maytê não estão no campo ring do banco; não tratar como mudança de identidade automaticamente. O certificado T4200 não informa nome; a vinculação a Ômega é histórica e ainda requer prova independente. Não há indicação atual de troca de amostras entre Liza e Ômega, nem divergência de marcadores que justifique nova gravação.

Risco adicional: o histórico contém o registro 376, Fenômeno, amostra T4142, anilha SORO 243 030 26 2000 4 - M, com current BEETHOVEN; manter separado do registro 375, Beethoven T4141, até validação documental. Não consolidar por nome.

Nenhuma alteração ou importação no Supabase; não houve necessidade de backup transacional para correção porque nenhuma correção foi aplicada. Nenhuma mudança em produção.

CI do commit 75b0c5d6c9a668e42cbb2772e479610c88477a8e: workflow 49073879153, seis jobs concluídos com sucesso (build, browser, concurrency, unit, dependencies, dependency-candidate). Deployment anterior dpl_AZ66RVc9myAy5s88DWcj9uQhEfHz confirmado READY, target null, commit de2f959df90922467f3ce3c89a9fba80c3a8f9d7. Nenhum novo teste de abertura autenticada nesta rodada. Ainda sem projeto Supabase separado; sem validação física. Esta alteração documental não altera funcionalidades nem autoriza publicação.
