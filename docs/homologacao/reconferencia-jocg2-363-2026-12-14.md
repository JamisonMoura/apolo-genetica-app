# Conciliação textual — Jocg2 2.pdf — 14/12/2026

Fonte: texto indexado do PDF privado Jocg2 2.pdf (363 páginas) e inventário histórico Apolo_DNA_CIG_Cliente.html (716 registros). Foram realizadas duas passagens completas; a segunda normalizou apenas espaços do código impresso, caixa de "Não informado" e ausência de data na mesma linha. Não se alteraram alelos, identificação documental ou arquivos originais.

| Indicador | Resultado |
|---|---:|
| Páginas lidas | 363/363 |
| Amostras distintas | 363 |
| IDs históricos distintos correspondentes | 363 |
| Pares de alelos conferidos | 5445 |
| Perfis com 15 pares idênticos ao inventário | 363/363 |
| Perfis com código concatenado impresso coincidente | 363/363 |
| Anilha, nome documental, nascimento e amostra coincidentes | 363/363 |

Ordem exigida: Oa2 Oa7 Oa26 Oa35 Un5 Un7 Un10 Un13 Un14 Un15 Un19 Un21 Un30 Un34 Un38. Traço preservado como ausência, não como homozigose. O código impresso concatenado constitui verificação textual de consistência, não prova independente de identidade. Onze páginas apresentavam espaços internos no código (225, 227, 228, 230, 231, 233, 234, 236, 238, 239, 241); após remoção exclusiva de espaços, todos os códigos coincidiram. A página 161 não contém data de nascimento, coerente com o campo vazio do inventário.

## Duplicação documental
Página 44: Querência, T4147, SOM 26 4.0 95 040 - F, nascimento 29/08/1994, coincide em todos os pares e campos com ID histórico 234, cuja fonte registrada é o certificado individual CIG_T4147_Querência.pdf, página 1. Não criar um segundo perfil nem contar este ID duas vezes em totais de lotes.

## Prioridades — comparação textual com o banco atual
Leitura SQL somente leitura recuperou os quatro perfis atuais e confirmou:
- Apache: página 173, AF8356, JCG 3.0 09/10 009. Todos os 15 pares coincidem (UN38 90/435).
- Beethoven: página 26, T4141, SORO 243 029 26 2000 4 - M (sufixo de sexo ausente no banco). Todos os 15 pares coincidem (UN38 90/120).
- Maytê: página 29, T4144, JCG 3.0 06/07 020 - F (sufixo de sexo ausente no banco). Todos os 15 pares coincidem (UN38 130/420).
- Ômega: página 74, T4200, JCG SP 3.0 12/13 108. Todos os 15 pares coincidem (UN38 120/130). O certificado não informa nome; Ômega é a associação do inventário histórico, não um nome comprovado pelo certificado.

No banco, alelos ausentes são strings vazias; equiparados a traço apenas na comparação. Não há evidência textual de divergência atual nesses pares ou amostras. A leitura com imagens das páginas 26, 29 e 173 falhou por ausência de caminho autorizado aos bytes originais. Nenhuma certificação visual nova ou correção em produção foi realizada. Não modificar sufixos de sexo automaticamente. Não importar perfis com base exclusiva nesta conciliação.

## Estado de liberação
Supabase: consulta somente leitura confirmou 13 perfis. Nenhuma migração, alteração ou importação nesta execução. Preview previamente entregue: Vercel READY, commit 9fb6b33cc3b3f5b90c9e116fb7caa47dab8bd7c6, target nulo; não houve nova validação funcional. Persistência isolada, validação visual, colisões, auditoria integral e aparelhos físicos permanecem gates de liberação.
